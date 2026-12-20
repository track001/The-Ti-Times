"""Public research metadata only; no user data, credentials, or diagnosis."""
import datetime as dt
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

PATH = Path(__file__).resolve().parents[1] / "public/data/neurodiversity-research.json"
ENDPOINT = "https://www.ebi.ac.uk/europepmc/webservices/rest/search"
LANES = [
    ("Women & autism/ADHD", '(TITLE_ABS:autism OR TITLE_ABS:ADHD) AND (TITLE_ABS:women OR TITLE_ABS:female) AND (TITLE_ABS:adult OR TITLE_ABS:diagnosis)'),
    ("ADHD & autism", 'TITLE_ABS:ADHD AND TITLE_ABS:autism AND (TITLE_ABS:adult OR TITLE_ABS:co-occurring OR TITLE_ABS:comorbidity)'),
    ("Masking & everyday life", '(TITLE_ABS:ADHD OR TITLE_ABS:autism) AND (TITLE_ABS:masking OR TITLE_ABS:camouflaging OR TITLE_ABS:sensory OR TITLE_ABS:emotion) AND TITLE_ABS:adult'),
]
def fetch_lane(query, day):
    lower = day - dt.timedelta(days=365)
    query = f'SRC:MED AND ({query}) AND FIRST_PDATE:[{lower.isoformat()} TO {day.isoformat()}]'
    params = urllib.parse.urlencode({"query":query, "format":"json", "resultType":"core", "pageSize":12, "sort":"FIRST_PDATE_D desc"})
    request = urllib.request.Request(ENDPOINT+"?"+params, headers={"User-Agent":"TiTimesResearch/1.0"})
    with urllib.request.urlopen(request, timeout=12) as response:
        return json.load(response).get("resultList", {}).get("result", [])

def curate(lanes, prior, day):
    previous = {x["id"]:x for x in prior if isinstance(x,dict) and "id" in x}
    selected = {}
    for topic, results in lanes:
        count = 0
        for row in results:
            ident = str(row.get("pmid") or row.get("id",""))
            title = re.sub(r"<[^>]*>", "", row.get("title") or "").strip()
            date = row.get("firstPublicationDate") or ""
            journal = row.get("journalTitle") or (row.get("journalInfo") or {}).get("journal",{}).get("title") or ""
            if not ident.isdigit() or not title or not journal or not re.fullmatch(r"\d{4}-\d{2}-\d{2}",date) or date>day.isoformat() or ident in selected:
                continue
            types = (row.get("pubTypeList") or {}).get("pubType") or []
            article = {"id":ident,"title":title,"date":date,"journal":journal,"type":", ".join(types[:3]) if isinstance(types,list) else str(types),"topic":topic}
            if previous.get(ident,{}).get("note"):
                article["note"] = previous[ident]["note"]
            selected[ident] = article
            count += 1
            if count>=4:
                break
    # Retain previously verified papers until aged out, while preferring the current selections.
    cutoff=(day-dt.timedelta(days=365)).isoformat()
    for ident, row in previous.items():
        if ident.isdigit() and cutoff <= row.get("date","") <= day.isoformat() and ident not in selected:
            selected[ident]=row
    return sorted(selected.values(),key=lambda x:x["date"],reverse=True)[:12]

def main():
    day=dt.datetime.now(dt.timezone.utc).date()
    try: prior=json.loads(PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError): prior={}
    lanes=[]
    for topic, query in LANES:
        try: lanes.append((topic,fetch_lane(query,day)))
        except Exception as exc: print("Research source unavailable:",type(exc).__name__)
    if len(lanes)==len(LANES) and any(rows for _,rows in lanes):
        items=curate(lanes,prior.get("items",[]),day)
        if not items: return
        data={"checkedAt":day.isoformat(),"status":"verified","items":items}
    elif prior.get("items"):
        data={**prior,"status":"retained"}
    else:
        return
    PATH.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
if __name__=="__main__":
    main()
