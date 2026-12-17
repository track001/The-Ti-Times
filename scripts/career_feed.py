import json, re, datetime, urllib.request, urllib.parse, concurrent.futures, html
from pathlib import Path
from zoneinfo import ZoneInfo

p=Path('public/data/careers.json')
old=json.loads(p.read_text()) if p.exists() else {}
now=datetime.datetime.now(ZoneInfo('America/Denver'))
today=now.date().isoformat()
boards=[('andurilindustries','Anduril'),('palantir','Palantir'),('rocketlab','Rocket Lab'),('trueanomaly','True Anomaly'),('redwire','Redwire'),('sierraware','Sierra Space'),('blueorigin','Blue Origin'),('shieldai','Shield AI'),('parsons','Parsons'),('ispace','ispace'),('lunaroutpost','Lunar Outpost')]
workday=[('ngc','wd1','Northrop_Grumman_External_Site','Northrop Grumman'),('motorolasolutions','wd5','Careers','Motorola Solutions'),('leidos','wd5','External','Leidos'),('parsons','wd5','Search','Parsons')]
regions={'CO':r'Colorado Springs|Colorado\b|\bCO\b|Denver|Boulder|Centennial|Littleton|Aurora|Broomfield|Longmont|Schriever|Peterson|Fort Carson','WA':r'\bWA\b|Washington State|Seattle|Bellevue|Redmond|Everett|Kent\b|Renton|Tacoma|Kitsap|Keyport|Bremerton|Silverdale|Bothell|Puget Sound','IL':r'\bIL\b|Illinois|Chicago|Schaumburg|Rolling Meadows|Arlington Heights|Naperville|Downers Grove|Elk Grove|Des Plaines|Lake Forest|Lombard'}
patterns=[('Climbing industry',r'routesett|route sett|climbing coach|climbing gym'),('Technical documentation',r'technical writ|technical document|technical editor|documentation specialist|technical publication'),('Cybersecurity / InfoSec',r'cyber|infosec|information security|information assurance|\bisse\b|\bisso\b|\brmf\b|security analyst|security engineer|incident response|soc analyst|vulnerability'),('Software / Front-end',r'software|front.end|web dev|application dev|programmer|computer scientist|full.stack'),('Systems / Test',r'systems engineer|test engineer|mission analyst|integration engineer|verification|quality assurance|configuration management|systems analyst'),('IT / Infrastructure',r'network engineer|network analyst|system administrator|systems administrator|it specialist|it support|desktop support|infrastructure engineer|help desk')]
def get(url, payload=None):
    req=urllib.request.Request(url, data=json.dumps(payload).encode() if payload is not None else None, headers={'User-Agent':'Mozilla/5.0 TiTimesCareer/2.0','Accept':'application/json','Content-Type':'application/json'})
    with urllib.request.urlopen(req,timeout=12) as r: return json.load(r)
def clean(s): return ' '.join(re.sub(r'<[^>]+>',' ',html.unescape(str(s or ''))).split())
def region(loc): return next((k for k,v in regions.items() if re.search(v,loc,re.I)),None)
def track(title): return next((k for k,v in patterns if re.search(v,title,re.I)),None)
def make(title,company,loc,url,desc):
    state=region(loc); category=track(title)
    if not state or not category or not url.startswith('https://') or re.search(r'\b(director|chief|vice president|executive)\b',title,re.I): return None
    desc=clean(desc)
    clearance=re.findall(r'(?:active\s+(?:final\s+)?(?:U\.S\.\s+)?(?:TS(?:/SCI)?|Top Secret|Secret)|(?:TS/SCI|Top Secret|Secret)\s+(?:clearance|eligibility)|clearance\s+type\s*:\s*(?:TS/SCI|Top Secret|Secret)|security clearance|polygraph)',desc,re.I)
    experience=list(dict.fromkeys(re.findall(r'\b\d{1,2}(?:\s*[-–]\s*\d{1,2})?\+?\s+years?\b',desc,re.I)))[:6]
    years=[int(re.search(r'\d+',x).group()) for x in experience]
    skillwords=['RMF','STIG','ACAS','Python','PowerShell','Security+','NIST','technical writing','verification','testing','systems engineering','JavaScript','React','HTML','CSS','C++','SIEM','vulnerability management','DoD','Linux','Windows']
    skills=[s for s in skillwords if s.lower() in desc.lower()]
    score=47+min(25,len(skills)*4)+(12 if category in ('Cybersecurity / InfoSec','Technical documentation','Software / Front-end') else 7)
    if re.search(r'entry.level|junior|associate|early career|\bengineer i\b|\banalyst i\b',title,re.I): score+=12
    if years and min(years)<=3: score+=8
    if years and min(years)>=5: score-=20
    if re.search(r'\b(senior|sr\.?|principal|staff|lead|manager)\b',title,re.I): score-=25
    if re.search(r'active.{0,25}(?:TS(?:/SCI)?|Top Secret)|polygraph', ' '.join(clearance),re.I): score-=25
    if re.search(r'active.{0,20}secret|secret clearance',' '.join(clearance),re.I) and not re.search(r'TS/SCI|top secret', ' '.join(clearance),re.I): score+=6
    if not desc: score=min(score,65)
    salary=re.search(r'\$[\d,]+(?:\.\d{2})?\s*(?:[-–—]|to)\s*\$[\d,]+(?:\.\d{2})?(?:\s*(?:per hour|/hr|hourly|annually))?',desc,re.I)
    return dict(title=title,company=company,state=state,location=loc,url=url,track=category,about=desc[:420],salary=salary.group() if salary else '',clearance=list(dict.fromkeys(clearance))[:4],experience=experience,skills=skills,score=max(0,min(score,95)),checked=today)
def greenhouse(spec):
    slug,company=spec
    try:
        rows=get('https://boards-api.greenhouse.io/v1/boards/'+slug+'/jobs?content=true')['jobs']
        jobs=[make(j.get('title',''),company,j.get('location',{}).get('name',''),j.get('absolute_url',''),j.get('content','')) for j in rows]
        return True,[j for j in jobs if j]
    except Exception as e: print(company,type(e).__name__);return False,[]
def wd(spec):
    tenant,host,site,company,city=spec
    origin='https://'+tenant+'.'+host+'.myworkdayjobs.com';api=origin+'/wday/cxs/'+tenant+'/'+site
    try:
        rows=get(api+'/jobs',{'appliedFacets':{},'limit':20,'offset':0,'searchText':city}).get('jobPostings',[])
        out=[]
        for row in [r for r in rows if track(r.get('title',''))][:10]:
            path=row.get('externalPath','')
            if not path.startswith('/job/'): continue
            try:
                jd=get(api+path).get('jobPostingInfo',{})
                loc='; '.join(dict.fromkeys([str(x) for x in [jd.get('location',''),row.get('locationsText',''),*(jd.get('additionalLocations') or [])] if isinstance(x,str) and x]))
                if not region(loc): continue
                job=make(row.get('title',''),company,loc,origin+'/en-US/'+site+path,jd.get('jobDescription',''))
                if job: out.append(job)
            except Exception as e: print(company,'detail',type(e).__name__)
        return True,out
    except Exception as e: print(company,city,type(e).__name__);return False,[]
specs=[(*w,city) for w in workday for city in ['Colorado Springs','Denver','Seattle','Keyport','Chicago','Schaumburg','Rolling Meadows']]
with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
    gh=list(pool.map(greenhouse,boards))
    wdrows=list(pool.map(wd,specs))
results=gh+wdrows
jobs={j['url']:j for ok,rows in results for j in rows}
leads=Path('public/data/career-leads.json')
if leads.exists():
    for j in json.loads(leads.read_text()).get('jobs',[]):
        try:
            if 0<=(now.date()-datetime.date.fromisoformat(j['verified'])).days<=14: jobs.setdefault(j['url'],j)
        except (ValueError,KeyError): continue
selected=[j for state in regions for j in sorted((x for x in jobs.values() if x['state']==state and x.get('track')!='Climbing industry'),key=lambda x:-x['score'])[:12]]
selected.extend(j for j in jobs.values() if j.get('track')=='Climbing industry')
if not selected and old.get('jobs'):
    print('No fresh matches; retaining previous dated snapshot')
else:
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(json.dumps(dict(date=today,updated=now.isoformat(),checked=sum(ok for ok,_ in results),total=len(results),jobs=selected),indent=2))
