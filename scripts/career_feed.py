import json, re, datetime, urllib.request, urllib.parse, concurrent.futures
from pathlib import Path
from zoneinfo import ZoneInfo
p=Path('public/data/careers.json')
old=json.loads(p.read_text()) if p.exists() else {}
now=datetime.datetime.now(ZoneInfo('America/Denver'))
if old.get('date')==now.date().isoformat(): raise SystemExit(0)
boards=[('andurilindustries','Anduril'),('palantir','Palantir'),('rocketlab','Rocket Lab'),('trueanomaly','True Anomaly'),('redwire','Redwire'),('sierraware','Sierra Space'),('blueorigin','Blue Origin'),('shieldai','Shield AI'),('parsons','Parsons'),('ispace','ispace'),('lunaroutpost','Lunar Outpost')]
def fetch(spec):
    slug,company=spec
    try:
        req=urllib.request.Request('https://boards-api.greenhouse.io/v1/boards/'+slug+'/jobs?content=true',headers={'User-Agent':'TiTimesCareer/1.0'})
        with urllib.request.urlopen(req,timeout=15) as r: rows=json.load(r)['jobs']
        out=[]
        for j in rows:
            title=j.get('title',''); loc=j.get('location',{}).get('name',''); url=j.get('absolute_url','')
            if not url.startswith('https://') or not re.search(r'cyber|security|technical writ|technical document|systems engineer|test engineer|mission analyst|information assurance|configuration management',title,re.I): continue
            if re.search(r'\b(senior|sr\.?|principal|staff|director|manager|lead|chief|III|IV)\b',title,re.I): continue
            state='CO' if re.search(r'Colorado|\bCO\b|Denver|Boulder|Centennial|Littleton|Aurora|Broomfield|Longmont',loc,re.I) else 'WA' if re.search(r'Washington|\bWA\b|Seattle|Bellevue|Redmond|Everett|Kent|Renton|Tacoma|Kitsap|Keyport|Bremerton',loc,re.I) else None
            if not state: continue
            import html
            desc=' '.join(re.sub(r'<[^>]+>',' ',html.unescape(j.get('content',''))).split())
            clearance=re.findall(r'[^.!?]{0,80}(?:TS/SCI|Top Secret|security clearance|Secret clearance)[^.!?]{0,100}',desc,re.I)
            if not clearance: continue
            years=re.findall(r'\b(\d+)\+?\s+years?\b',desc,re.I)
            if years and min(map(int,years))>3: continue
            skills=[s for s in ['RMF','STIG','ACAS','Python','PowerShell','Security+','NIST','technical writing','verification','testing','systems engineering'] if s.lower() in desc.lower()]
            score=35+min(30,len(skills)*5)+(15 if re.search(r'TS/SCI|Top Secret', ' '.join(clearance),re.I) else 0)+(15 if years and min(map(int,years))<=2 else 0)
            out.append(dict(title=title,company=company,state=state,location=loc,url=url,clearance=clearance[:3],experience=years[:5],skills=skills,score=min(score,95)))
        return True,out
    except Exception as e:
        print(company,type(e).__name__);return False,[]
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool: results=list(pool.map(fetch,boards))
jobs={j['url']:j for ok,rows in results for j in rows}
selected=[j for state in ['CO','WA'] for j in sorted((x for x in jobs.values() if x['state']==state),key=lambda x:-x['score'])[:10]]
if not selected and old.get('jobs'):
    print('No fresh matches; retaining dated previous snapshot')
else:
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(json.dumps(dict(date=now.date().isoformat(),updated=now.isoformat(),checked=sum(ok for ok,_ in results),total=len(boards),jobs=selected),indent=2))
