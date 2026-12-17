"""Collect and rank public job postings for the early-career technical desk.

No resume, personal contact information or individual clearance status is stored here.
"""
import json, re, datetime, urllib.request, urllib.parse, concurrent.futures, html
from pathlib import Path
from zoneinfo import ZoneInfo
from html.parser import HTMLParser

REGIONS={
 'CO':r'Colorado Springs|Colorado\b|\bCO\b|Denver|Boulder|Centennial|Littleton|Aurora|Broomfield|Longmont|Schriever|Peterson|Fort Carson',
 'WA':r'\bWA\b|Washington State|Seattle|Bellevue|Redmond|Everett|Kent\b|Renton|Tacoma|Kitsap|Keyport|Bremerton|Silverdale|Bothell|Puget Sound|Tukwila',
 'IL':r'\bIL\b|Illinois|Chicago|Schaumburg|Rolling Meadows|Arlington Heights|Naperville|Downers Grove|Elk Grove|Des Plaines|Lake Forest|Lombard'
}
TRACKS=[
 ('Climbing industry',r'routesett|route sett|climbing coach|climbing gym'),
 ('Technical documentation',r'technical writ|technical document|technical editor|documentation specialist|technical publication|instructional designer|configuration (?:data |and data |& data )?(?:management |control )?analyst|configuration management specialist|technical author|technical illustrator'),
 ('Cybersecurity / InfoSec',r'cyber|infosec|information security|information assurance|\bisse\b|\bisso\b|\brmf\b|security analyst|security engineer|incident response|soc analyst|vulnerability|security compliance|\bgrc\b|security controls'),
 ('Systems / Test',r'systems? engineer|test engineer|mission analyst|integration engineer|verification|quality assurance|configuration management|systems? analyst|software test|software quality|requirements analyst|test analyst|mission assurance'),
 ('Software / Front-end',r'software|front.end|web dev|application dev|programmer|computer scientist|full.stack|ui developer'),
 ('IT / Infrastructure',r'network engineer|network analyst|system administrator|systems administrator|it specialist|it support|desktop support|infrastructure engineer|help desk|technical support')
]
SKILLS={
 'RMF':r'\brmf\b|risk management framework','STIG':r'\bstigs?\b','ACAS':r'\bacas\b','SCAP':r'\bscap\b',
 'Security+':r'security\s*\+','NIST':r'\bnist\b','Cyber risk':r'cyber risk|risk assessment|vulnerability assessment',
 'Technical writing':r'technical writ|technical doc|technical publication|technical edit','SOPs':r'\bsops?\b|standard operating procedures',
 'CDRLs':r'\bcdrls?\b','Requirements traceability':r'requirements traceability|requirements management|requirements analysis',
 'Test & evaluation':r'test and evaluation|test procedures|test plans|test and verification|integration and test|validation and verification|\btesting\b',
 'Python':r'\bpython\b','PowerShell':r'\bpowershell\b','SQL':r'\bsql\b','Linux':r'\blinux\b','Windows':r'\bwindows\b',
 'React':r'\breact\b','TypeScript':r'\btypescript\b','JavaScript':r'\bjavascript\b','HTML/CSS':r'\bhtml\b|\bcss\b',
 'Git':r'\bgit\b','DoD':r'\bdod\b|department of defense|space force|defense contract',
 'SIEM':r'\bsiem\b','Cloud':r'\baws\b|\bazure\b|\bgcp\b','C/C++':r'\bc\+\+|\bembedded c\b','MBSE':r'\bmbse\b|\bsysml\b','Polygraph':r'\bpolygraph\b'
}
ALIGNED={'RMF','STIG','ACAS','SCAP','Security+','NIST','Cyber risk','Technical writing','SOPs','CDRLs','Requirements traceability','Test & evaluation','Python','PowerShell','SQL','Linux','Windows','React','TypeScript','JavaScript','HTML/CSS','Git','DoD'}
SENIOR=r'\b(senior|sr\.?|principal|staff|lead|manager|director|chief|vice president|architect|executive)\b'
EARLY=r'\b(entry.level|junior|jr\.?|associate|early career|new grad|level [12]|engineer i|analyst i|specialist i|developer i)\b'
YEAR=r'\b(\d{1,2})(?:\s*[-–—]\s*\d{1,2})?\+?\s*(?:or more\s+)?(?:years?|yrs?)(?:\b|\')'
BOARDS=[('andurilindustries','Anduril'),('palantir','Palantir'),('rocketlab','Rocket Lab'),('trueanomaly','True Anomaly'),('redwire','Redwire'),('sierraware','Sierra Space'),('shieldai','Shield AI'),('ispace','ispace'),('lunaroutpost','Lunar Outpost'),('bluestaq','Bluestaq'),('canonical','Canonical'),('elastic','Elastic'),('cloudflare','Cloudflare'),('grafanalabs','Grafana Labs'),('hashicorp','HashiCorp'),('datadog','Datadog'),('huntress','Huntress'),('tenable','Tenable')]
WORKDAY=[('ngc','wd1','Northrop_Grumman_External_Site','Northrop Grumman'),('motorolasolutions','wd5','Careers','Motorola Solutions'),('leidos','wd5','External','Leidos'),('parsons','wd5','Search','Parsons'),('boeing','wd1','EXTERNAL_CAREERS','Boeing'),('blueorigin','wd5','BlueOrigin','Blue Origin'),('caci','wd1','External','CACI'),('gdit','wd5','External_Career_Site','GDIT'),('bentleysystems','wd5','External','Bentley Systems')]
LEVER=[('truezerotech','True Zero Technologies'),('reversinglabs','ReversingLabs'),('sophos','Sophos'),('vanta','Vanta')]
ASHBY=[('openai','OpenAI'),('ramp','Ramp'),('notion','Notion'),('drata','Drata'),('vanta','Vanta'),('chainguard','Chainguard'),('tailscale','Tailscale')]
CITIES=['Colorado Springs','Denver','Seattle','Keyport','Chicago','Schaumburg','Remote']

def date_today(): return datetime.datetime.now(ZoneInfo('America/Denver')).date()
def get(url,payload=None,as_json=True):
    req=urllib.request.Request(url,data=json.dumps(payload).encode() if payload is not None else None,
          headers={'User-Agent':'Mozilla/5.0 TiTimesCareer/3.0','Accept':'application/json' if as_json else 'text/html','Content-Type':'application/json'})
    with urllib.request.urlopen(req,timeout=10) as response:
        return json.load(response) if as_json else response.read(1800000).decode('utf-8','replace')
def clean(s):
    s=html.unescape(str(s or ''))
    return ' '.join(re.sub(r'<[^>]+>',' ',s).split())
def lines(s):
    s=html.unescape(str(s or ''))
    s=re.sub(r'<(?:br\s*/?|/p|/div|/li|/h[1-6]|/ul|/ol|/tr)\s*>','\n',s,flags=re.I)
    return [clean(x) for x in re.split(r'\n|[•▪]',s) if clean(x)]
def region(loc,mode=''):
    loc=str(loc or '');mode=str(mode or '')
    if re.search(r'\b(?:remote|home.based|work from home|virtual)\b',loc+' '+mode,re.I) and not re.search(r'\b(?:hybrid|no remote|non.remote|not remote|on.site|onsite|remote sensing)\b',loc+' '+mode,re.I):
        # A remote region is restricted to US-compatible listings, and not explicitly foreign.
        if not re.search(r'\b(?:Canada|UK|United Kingdom|Europe|EMEA|India|Germany|Australia|APAC|Philippines|Brazil|Mexico|France|Poland)\b',loc,re.I):
            return 'REMOTE'
    return next((k for k,v in REGIONS.items() if re.search(v,loc,re.I)),None)
def track(title): return next((k for k,v in TRACKS if re.search(v,title,re.I)),None)
def experience_data(description):
    required=[];preferred=[];mode='required'
    for line in lines(description):
        if re.search(r'\b(?:preferred|desired|nice to have|bonus)\s*(?:qualifications|skills|experience|requirements|:)',line,re.I): mode='preferred'
        if re.search(r'\b(?:basic|required|minimum|mandatory)\s*(?:qualifications|skills|experience|requirements|:)',line,re.I): mode='required'
        parts=re.split(r'(?<=[.;])\s+|\s+[|]\s+',line)
        for part in parts:
            if not re.search(YEAR,part,re.I): continue
            dest=preferred if mode=='preferred' or re.search(r'\b(preferred|desired|a plus|nice to have)\b',part,re.I) else required
            dest.append(part[:300])
    return list(dict.fromkeys(required))[:12],list(dict.fromkeys(preferred))[:8]
def required_years(requirements):
    estimates=[]
    for s in requirements:
        # For degree alternatives, select the bachelor's clause rather than the master's lower threshold.
        clauses=re.split(r'\s+(?:OR|or)\s+|\s*;\s*',s)
        bs=[c for c in clauses if re.search(r"bachelor|\bB\.?S\.?\b",c,re.I) and re.search(YEAR,c,re.I)]
        if bs: search=bs[0]
        elif len(clauses)>1 and re.search(r'\b(?:master|doctoral|degree|education)\b',s,re.I): search=clauses[0]
        else: search=s
        vals=[int(m.group(1)) for m in re.finditer(YEAR,search,re.I)]
        if vals: estimates.append(max(vals))
    return max(estimates,default=None)
def evaluate(job):
    t=job.get('title',''); cat=job.get('track') or track(t)
    req=job.get('requiredYears')
    if not isinstance(req,int): req=required_years(job.get('experience',[]))
    skills=job.get('skills',[]); matches=[s for s in skills if s in ALIGNED]
    cl=' '.join(job.get('clearance',[]))
    early=bool(re.search(EARLY,t,re.I)); senior=bool(re.search(SENIOR,t,re.I)) and not early
    score={'Cybersecurity / InfoSec':72,'Technical documentation':73,'Systems / Test':65,'Software / Front-end':59,'IT / Infrastructure':53}.get(cat,45)
    score+=min(16,len(matches)*3)+(8 if early else 0)+(6 if req is not None and req<=2 else 0)
    if re.search(r'front.end|web developer|ui developer',t,re.I): score+=7
    if job.get('state')=='CO' and re.search(r'Colorado Springs|Peterson|Schriever',job.get('location',''),re.I): score+=3
    if re.search(r'\b(secret|ts/sci|top secret)\b',cl,re.I): score+=4
    flags=[]
    if senior: flags.append('Senior or leadership role')
    if req is not None and req>=5: flags.append('Experience requirement '+str(req)+'+ years')
    elif req is not None and req>=3 and cat=='Software / Front-end': flags.append('3+ years of professional development experience')
    elif req is not None and req>=4: flags.append('4+ years of relevant experience')
    if 'polygraph' in cl.lower() and not re.search(r'polygraph\s*(?:not required|none)',cl,re.I): flags.append('Verify polygraph requirement')
    if job.get('fitCaution'): flags.append(job['fitCaution'])
    if flags: band='stretch';score=min(score,64)
    elif job.get('leadType') in ('directory','indexed') or (req is None and not early): band='verify';score=min(score,75)
    elif score>=73: band='recommended';score=min(score,96)
    else: band='verify';score=min(score,74)
    if cat=='Software / Front-end' and not early and req is None: band='verify';score=min(score,65)
    if cat=='Climbing industry': band='watch'
    return dict(job,track=cat,requiredYears=req,score=score,fitBand=band,fitCautions=flags,matchedSkills=matches[:8])
def make(title,company,loc,url,description,source,mode='',posted='',deadline=''):
    state=region(loc,mode);cat=track(title)
    if not state or not cat or not str(url).startswith('https://'): return None
    if re.search(r'\b(internship|intern|director|chief|vice president|executive)\b',title,re.I): return None
    desc=clean(description)
    if not desc or re.search(r'this (?:job|position|posting) (?:is no longer active|has been filled|is closed)|no longer accepting applications',desc,re.I):return None
    required,preferred=experience_data(description)
    clear=list(dict.fromkeys(re.findall(r'(?:active\s+(?:final\s+)?(?:U\.S\.\s+)?(?:TS(?:/SCI)?|Top Secret|Secret)|(?:TS/SCI|Top Secret|Secret)\s+(?:clearance|eligibility)|clearance\s*(?:type|required)?\s*:\s*(?:TS/SCI|Top Secret|Secret|None)|security clearance|polygraph)',desc,re.I)))[:5]
    skills=[s for s,p in SKILLS.items() if re.search(p,desc,re.I)]
    salary=re.search(r'\$[\d,]+(?:\.\d{2})?\s*(?:[-–—]|to)\s*\$[\d,]+(?:\.\d{2})?(?:\s*(?:per hour|/hr|hourly|annually))?',desc,re.I)
    detail_lines=[l[:280] for l in lines(description) if re.search(r'\b(?:required|minimum|bachelor|certification|experience|clearance|qualifications)\b',l,re.I)][:10]
    return evaluate(dict(title=title,company=company,state=state,location=loc,workplace=mode or ('Remote' if state=='REMOTE' else ''),url=url,track=cat,about=desc[:650],salary=salary.group() if salary else '',clearance=clear,experience=required,preferredExperience=preferred,requirements=detail_lines,skills=skills,source=source,posted=posted,deadline=deadline,checked=date_today().isoformat()))
def greenhouse(spec):
    slug,company=spec; rows=get('https://boards-api.greenhouse.io/v1/boards/'+slug+'/jobs?content=true')['jobs']
    return [make(j.get('title',''),company,j.get('location',{}).get('name',''),j.get('absolute_url',''),j.get('content',''),'Employer careers · Greenhouse',posted=j.get('updated_at','')[:10]) for j in rows]
def lever(spec):
    slug,company=spec;rows=get('https://api.lever.co/v0/postings/'+slug+'?mode=json')
    out=[]
    for j in rows:
        loc=j.get('categories',{}).get('location','');mode=j.get('workplaceType','')
        if not region(loc,mode) or not track(j.get('text','')):continue
        description=j.get('description','')+''.join('<h3>'+x.get('text','')+'</h3>'+x.get('content','') for x in j.get('lists',[]))
        out.append(make(j.get('text',''),company,loc,j.get('hostedUrl',''),description,'Employer careers · Lever',mode))
    return out
def ashby(spec):
    slug,company=spec;rows=get('https://api.ashbyhq.com/posting-api/job-board/'+slug+'?includeCompensation=true')['jobs'];out=[]
    for j in rows:
        if j.get('isListed') is False:continue
        loc=j.get('location','');mode=j.get('workplaceType') or ('Remote' if j.get('isRemote') else '')
        if not region(loc,mode) or not track(j.get('title','')):continue
        item=make(j.get('title',''),company,loc,j.get('jobUrl',''),j.get('descriptionHtml','') or j.get('descriptionPlain',''),'Employer careers · Ashby',mode,posted=(j.get('publishedAt') or '')[:10])
        if item:
            item['salary']=j.get('compensation',{}).get('compensationTierSummary') or item['salary'];out.append(item)
    return out
def workday(spec):
    tenant,host,site,company,city=spec
    origin='https://'+tenant+'.'+host+'.myworkdayjobs.com';api=origin+'/wday/cxs/'+tenant+'/'+site
    rows=get(api+'/jobs',{'appliedFacets':{},'limit':20,'offset':0,'searchText':city}).get('jobPostings',[]);out=[]
    candidates=[r for r in rows if track(r.get('title','')) and not re.search(r'\b(intern|director|chief|principal|senior|manager)\b',r.get('title',''),re.I)]
    for row in candidates[:10]:
        path=row.get('externalPath','')
        if not path.startswith('/job/'):continue
        try:
            jd=get(api+path).get('jobPostingInfo',{})
            if jd.get('canApply') is False:continue
            loc='; '.join(dict.fromkeys([str(x) for x in [jd.get('location',''),row.get('locationsText',''),*(jd.get('additionalLocations') or [])] if isinstance(x,str) and x]))
            mode=jd.get('remoteType') or ''
            out.append(make(row.get('title',''),company,loc,origin+'/en-US/'+site+path,jd.get('jobDescription',''),'Employer careers · Workday',mode,deadline=str(jd.get('endDate') or '')[:10]))
        except Exception as e: print(company,'detail',type(e).__name__)
    return out
class Links(HTMLParser):
    def __init__(self):super().__init__();self.links=[];self.active=None
    def handle_starttag(self,tag,attrs):
        if tag=='a':self.active=(dict(attrs).get('href',''),[])
    def handle_data(self,data):
        if self.active:self.active[1].append(data)
    def handle_endtag(self,tag):
        if tag=='a' and self.active:self.links.append((self.active[0],clean(' '.join(self.active[1]))));self.active=None
def job_schema(page):
    for raw in re.findall(r'<script[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>',page,re.I|re.S):
        try:
            d=json.loads(raw)
            for x in (d if isinstance(d,list) else [d]+d.get('@graph',[])):
                if x.get('@type')=='JobPosting':return x
        except (ValueError,AttributeError,TypeError):pass
    return {}
def employer_page(spec):
    company,url=spec;page=get(url,as_json=False);parser=Links();parser.feed(page);out=[];seen=set()
    for href,title in parser.links:
        link=urllib.parse.urljoin(url,href)
        if not track(title) or link in seen or not re.search(r'/jobs/\d+[\-/]|/job/\w|/jobs/[\w-]+-[0-9a-f]{8}-',link): continue
        if urllib.parse.urlsplit(link).netloc!=urllib.parse.urlsplit(url).netloc:continue
        if re.search(SENIOR,title,re.I) and not re.search(EARLY,title,re.I):continue
        seen.add(link)
        if len(seen)>12:break
        try:
            page=get(link,as_json=False)
            if re.search(r'this job posting is no longer active|no longer accepting applications|this position has been filled',clean(page),re.I):continue
            d=job_schema(page)
            if not d:continue
            locations=d.get('jobLocation',[]);locations=locations if isinstance(locations,list) else [locations]
            loc='; '.join(', '.join(str(a.get(k,'')) for k in ('addressLocality','addressRegion','addressCountry') if a.get(k)) for x in locations if isinstance(x,dict) for a in [x.get('address',{})] if isinstance(a,dict))
            mode='Remote' if d.get('jobLocationType')=='TELECOMMUTE' else ''
            if mode and not loc:
                loc='United States · remote' if 'United States' in str(d.get('applicantLocationRequirements','')) or 'US' in str(d.get('applicantLocationRequirements','')) else 'Remote · location restrictions not stated'
            out.append(make(d.get('title',title),company,loc,link,d.get('description',''),'Employer careers · structured posting',mode,posted=str(d.get('datePosted',''))[:10],deadline=str(d.get('validThrough',''))[:10]))
        except Exception as e:print(company,'detail',type(e).__name__)
    return out
def collect_task(task):
    fn,spec=task
    try:return True,[j for j in fn(spec) if j]
    except Exception as e: print(spec[:2],type(e).__name__);return False,[]
def live_enough(job,today):
    try:
        if job.get('deadline') and datetime.date.fromisoformat(job['deadline'][:10])<today:return False
        stamp=job.get('verified') or job.get('checked')
        return stamp and 0<=(today-datetime.date.fromisoformat(stamp[:10])).days<=14
    except (ValueError,TypeError):return False
def select(jobs):
    unique={}
    for row in jobs:
        j=evaluate(row);k=j['company'].lower(),j['title'].lower(),j['state']
        if k not in unique or j['score']>unique[k]['score']:unique[k]=j
    order={'recommended':0,'verify':1,'stretch':2,'watch':3}
    result=[]
    for state in [*REGIONS,'REMOTE']:
        subset=[j for j in unique.values() if j['state']==state and j['track']!='Climbing industry']
        subset.sort(key=lambda j:(order.get(j.get('fitBand'),3),-j['score'],j['title']))
        result.extend(subset[:20])
    result.extend(j for j in unique.values() if j['track']=='Climbing industry')
    return result
def main():
    now=datetime.datetime.now(ZoneInfo('America/Denver'));today=now.date()
    dest=Path('public/data/careers.json');seed=Path('public/data/career-leads.json')
    old=json.loads(dest.read_text()) if dest.exists() else {}
    pages=[('SAIC','https://jobs.saic.com/search/jobs/in/'+city) for city in ('colorado-springs','seattle','chicago')]
    pages += [('Leidos','https://careers.leidos.com/search/cfm15/'+city+'/jobs') for city in ('colorado-springs','seattle','keyport','chicago')]
    tasks=[(greenhouse,b) for b in BOARDS]+[(lever,b) for b in LEVER]+[(ashby,b) for b in ASHBY]+[(workday,(*b,c)) for b in WORKDAY for c in CITIES]+[(employer_page,b) for b in pages]
    with concurrent.futures.ThreadPoolExecutor(max_workers=20) as pool:results=list(pool.map(collect_task,tasks))
    jobs={j['url']:j for ok,rows in results for j in rows if live_enough(j,today)}
    if seed.exists():
        for j in json.loads(seed.read_text()).get('jobs',[]):
            if live_enough(j,today):jobs.setdefault(j['url'],j)
    # Only keep previous dated results when collection offers nothing, never silently relabel them as checked today.
    selected=select(jobs.values())
    if not selected:
        selected=select(j for j in old.get('jobs',[]) if live_enough(j,today))
    dest.parent.mkdir(parents=True,exist_ok=True)
    dest.write_text(json.dumps(dict(date=today.isoformat(),updated=now.isoformat(),checked=sum(ok for ok,_ in results),total=len(results),jobs=selected),indent=2)+'\n')
if __name__=='__main__':main()
