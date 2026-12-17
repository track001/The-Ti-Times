import json, re, datetime, urllib.request, urllib.parse, concurrent.futures
from pathlib import Path
from zoneinfo import ZoneInfo
p=Path('public/data/careers.json')
old=json.loads(p.read_text()) if p.exists() else {}
now=datetime.datetime.now(ZoneInfo('America/Denver'))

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
            if re.search(r'\b(director|chief|vice president)\b',title,re.I): continue
            state='CO' if re.search(r'Colorado|\bCO\b|Denver|Boulder|Centennial|Littleton|Aurora|Broomfield|Longmont',loc,re.I) else 'WA' if re.search(r'Washington|\bWA\b|Seattle|Bellevue|Redmond|Everett|Kent|Renton|Tacoma|Kitsap|Keyport|Bremerton',loc,re.I) else None
            if not state: continue
            import html
            desc=' '.join(re.sub(r'<[^>]+>',' ',html.unescape(j.get('content',''))).split())
            clearance=re.findall(r'[^.!?]{0,80}(?:TS/SCI|Top Secret|security clearance|Secret clearance)[^.!?]{0,100}',desc,re.I)
            
            years=re.findall(r'\b(\d+)\+?\s+years?\b',desc,re.I)
            
            skills=[s for s in ['RMF','STIG','ACAS','Python','PowerShell','Security+','NIST','technical writing','verification','testing','systems engineering'] if s.lower() in desc.lower()]
            score=35+min(30,len(skills)*5)+(15 if re.search(r'TS/SCI|Top Secret', ' '.join(clearance),re.I) else 0)+(15 if years and min(map(int,years))<=2 else 0)
            salary=re.findall(r'\$[\d,]+(?:\.\d{2})?\s*(?:[-–—]|to)\s*\$[\d,]+(?:\.\d{2})?',desc)
            score-=15 if years and min(map(int,years))>4 else 0
            out.append(dict(salary=salary[0] if salary else '',about=desc[:550],title=title,company=company,state=state,location=loc,url=url,clearance=clearance[:3],experience=years[:5],skills=skills,score=min(score,95)))
        return True,out
    except Exception as e:
        print(company,type(e).__name__);return False,[]
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool: results=list(pool.map(fetch,boards))
jobs={j['url']:j for ok,rows in results for j in rows}
# Preserve dated researched leads separately from live employer results.
leads=Path('public/data/career-leads.json')
if leads.exists():
    for j in json.loads(leads.read_text()).get('jobs',[]):
        if (now.date()-datetime.date.fromisoformat(j['verified'])).days<=14: jobs.setdefault(j['url'],j)
selected=[j for state in ['CO','WA'] for j in sorted((x for x in jobs.values() if x['state']==state),key=lambda x:-x['score'])[:10]]
if not selected and old.get('jobs'):
    print('No fresh matches; retaining dated previous snapshot')
else:
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(json.dumps(dict(date=now.date().isoformat(),updated=now.isoformat(),checked=sum(ok for ok,_ in results),total=len(boards),jobs=selected),indent=2))
