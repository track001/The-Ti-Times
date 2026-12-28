"""Collect and rank public job postings for the early-career technical desk.

No resume, personal contact information or individual clearance status is stored here.
"""
import json, re, datetime, urllib.request, urllib.parse, concurrent.futures, html, os
from pathlib import Path
from zoneinfo import ZoneInfo
from html.parser import HTMLParser

REGIONS={
 'COS':r'\b(?:Colorado Springs|Manitou Springs|Monument|Fountain|Falcon|Peyton|Black Forest|Woodland Park|Security-Widefield|Fort Carson|Peterson|Schriever|Air Force Academy|USAFA)\b',
 'DEN':r'\b(?:Denver|Boulder|Centennial|Littleton|Aurora|Broomfield|Longmont|Golden|Castle Rock|Englewood|Louisville|Westminster|Lafayette|Brighton|Highlands Ranch|Lakewood|Arvada|Thornton|Parker|Wheat Ridge|Commerce City|Northglenn|Dacono|Erie)\b',
 'WA':r'\b(?:Seattle|Bellevue|Redmond|Everett|Kent|Renton|Tacoma|Kitsap|Keyport|Bremerton|Silverdale|Bothell|Puget Sound|Tukwila|Woodinville|Kirkland|Issaquah|Sammamish|Auburn|Federal Way|Mercer Island|Snohomish)\b',
 'IL':r'\b(?:Chicago|Schaumburg|Rolling Meadows|Arlington Heights|Naperville|Downers Grove|Elk Grove|Des Plaines|Lake Forest|Lombard|Northbrook|Evanston|Skokie|Oak Brook|Aurora|Elgin|Lisle|Rosemont|Bolingbrook|Hoffman Estates|Deerfield|Bannockburn|Buffalo Grove)\b',
}
REGION_STATE={'COS':'CO','DEN':'CO','WA':'WA','IL':'IL'}
TRACKS=[
 ('Climbing industry',r'routesett|route sett|climbing coach|climbing gym|climbing instructor|bouldering coach'),
 ('Technical documentation',r'technical writ|technical document|technical editor|documentation specialist|technical publication|instructional designer|configuration (?:data |and data |& data )?(?:management |control )?analyst|configuration management specialist|technical author|technical illustrator'),
 ('Cybersecurity / InfoSec',r'cyber|infosec|information security|information assurance|\bisse\b|\bisso\b|\brmf\b|security analyst|security engineer|incident response|soc analyst|soc support|vulnerability|security compliance|\bgrc\b|security controls'),
 ('Systems / Test',r'systems? engineer|systems? integration|test engineer|mission analyst|integration engineer|verification|quality assurance|configuration management|systems? analyst|software test|software quality|requirements analyst|test analyst|mission assurance|test and evaluation|integration and test'),
 ('Software / Front-end',r'software|front[ -]?end|web dev|application dev|programmer|computer scientist|full.stack|ui developer'),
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
SENIOR=r'\b(senior|sr\.?|principal|staff|lead|manager|director|chief|vice president|architect|executive|head of)\b'
EARLY=r'\b(entry.level|junior|jr\.?|associate|early career|new grad|level [12]|engineer i|analyst i|specialist i|developer i)\b'
YEAR=r'\b(\d{1,2})(?:\s*(?:[-–—]|to)\s*\d{1,2})?\+?\s*(?:or more\s+)?(?:years?|yrs?)(?:\b|\')'
if __package__:
    from .career_history import track_discoveries, employer_rounds
else:
    from career_history import track_discoveries, employer_rounds

BOARDS=[('andurilindustries','Anduril'),('rocketlab','Rocket Lab'),('trueanomalyinc','True Anomaly'),('ispace','ispace'),('bluestaq','Bluestaq'),('canonical','Canonical'),('elastic','Elastic'),('cloudflare','Cloudflare'),('grafanalabs','Grafana Labs'),('hashicorp','HashiCorp'),('datadog','Datadog'),('huntress','Huntress'),('tenableinc','Tenable'),('lts','LTS'),('fivetran','Fivetran'),('relativity','Relativity'),('carbonblack','Carbon Black'),('sentinelone','SentinelOne'),]
WORKDAY=[('ngc','wd1','Northrop_Grumman_External_Site','Northrop Grumman'),('motorolasolutions','wd5','Careers','Motorola Solutions'),('leidos','wd5','External','Leidos'),('parsons','wd5','Search','Parsons'),('boeing','wd1','EXTERNAL_CAREERS','Boeing'),('blueorigin','wd5','BlueOrigin','Blue Origin'),('caci','wd1','External','CACI'),('gdit','wd5','External_Career_Site','GDIT'),('bentleysystems','wd5','External','Bentley Systems'),('rtx','wd5','RTX','RTX'),('l3harris','wd5','L3Harris','L3Harris')]
LEVER=[('truezerotech','True Zero Technologies'),('reversinglabs','ReversingLabs'),('sophos','Sophos'),('vanta','Vanta'),('cgsfederal','Contact Government Services'),('TrilogyFederal','Trilogy Federal')]
ASHBY=[('openai','OpenAI'),('ramp','Ramp'),('notion','Notion'),('drata','Drata'),('vanta','Vanta'),('chainguard','Chainguard'),('tailscale','Tailscale')]
CITIES=['Colorado Springs','Denver','Seattle','Bellevue','Keyport','Chicago','Schaumburg','Remote']
BOARDS += [('accenturefederalservices','Accenture Federal Services'),('trace3','Trace3'),('grvty','GRVTY'),('alphasense','AlphaSense'),('raft','Raft'),('darkwolfsolutions','Dark Wolf Solutions')]
LEVER += [('cscgeneration-2','CSC Generation')]
WORKDAY += [('kbr','wd5','KBR_Careers','KBR')]

def date_today(): return datetime.datetime.now(ZoneInfo('America/Denver')).date()
def get(url,payload=None,as_json=True,headers=None):
    req=urllib.request.Request(url,data=json.dumps(payload).encode() if payload is not None else None,
          headers={'User-Agent':'Mozilla/5.0 TiTimesCareer/3.0','Accept':'application/json' if as_json else 'text/html','Content-Type':'application/json',**(headers or {})})
    with urllib.request.urlopen(req,timeout=10) as response:
        return json.load(response) if as_json else response.read(1800000).decode('utf-8','replace')
def clean(s):
    s=html.unescape(str(s or ''))
    return ' '.join(re.sub(r'<[^>]+>',' ',s).split())
def lines(s):
    s=html.unescape(str(s or ''))
    s=re.sub(r'<(?:br\s*/?|/p|/div|/li|/h[1-6]|/ul|/ol|/tr)\s*>','\n',s,flags=re.I)
    return [clean(x) for x in re.split(r'\n|[•▪]',s) if clean(x)]
def regions_for(loc,mode=''):
    loc=str(loc or '');mode=str(mode or '');joined=loc+' '+mode
    if re.search(r'\bremote\b|work from home|home.based|telecommut|fully virtual',joined,re.I) and not re.search(r'\bhybrid\b|no remote|not remote|non.remote|on.site|onsite|remote sensing',joined,re.I):
        if re.search(r'\b(?:Canada|UK|United Kingdom|Europe|EMEA|India|Germany|Australia|APAC|Philippines|Brazil|Mexico|France|Poland)\b',loc,re.I) and not re.search(r'United States|\bUSA?\b|North America|Worldwide',loc,re.I):return []
        if re.search(r'\b(?:residence required|must reside|based in Atlanta|Pacific time zone residence required|Colorado excluded|not available in Colorado)\b',loc,re.I):return []
        return ['REMOTE']
    found=set()
    for part in re.split(r';|\s+\|\s+|\s+·\s+|\s+or\s+|\n',loc):
        if re.search(r'Washington\s*,?\s*(?:D\.?\s*C\.?|District of Columbia)|\bDistrict of Columbia\b',part,re.I):continue
        explicit=[k for k,pat in [('CO',r'\bColorado\b|\bCO\b'),('WA',r'\bWashington(?: State)?\b|\bWA\b'),('IL',r'\bIllinois\b|\bIL\b')] if re.search(pat,part,re.I)]
        if not explicit and re.search(r',\s*(?:CA|TX|OR|OH|KY|UT|AZ|VA|GA|NY|MA|FL|AL|MD|NV|MI|IN|WI|NJ|Canada|UK)\b',part,re.I):continue
        for key,pat in REGIONS.items():
            if explicit and REGION_STATE[key] not in explicit:continue
            if not explicit and re.fullmatch(r'\s*Aurora\s*',part,re.I):continue
            if re.search(pat,part,re.I):found.add(key)
    return [k for k in REGIONS if k in found]
def region(loc,mode=''):return next(iter(regions_for(loc,mode)),None)
EXCLUDE_TITLE=r'\b(?:recruiter|recruiting|talent acquisition|sourcer|sales|account executive|business development|security guard|security officer|physical security|internship|intern|co.op|candidate pool|talent community|university talent|mechanical engineer|electrical engineer|civil engineer|RF engineer|embedded|firmware|radar|sensor fusion|(?:target )?tracking|space imaging|battlespace awareness|scientific software|real.time systems|mainframe|commvault|litigation|eDiscovery|discovery (?:IT|business)|autonomy|flight software|rust|quantitative|machine learning|computer vision|perception engineer|data scientist|site reliability|DevOps engineer)\b'
def track(title,description=''):
    t=title or ''
    if re.search(EXCLUDE_TITLE,t,re.I) and not re.search(r'information (?:systems? )?security officer|\bisso\b|cybersecurity',t,re.I):return None
    if re.search(r'\b(?:soc|siem)\b|cyber|infosec|information security|information assurance|\bisse\b|\bisso\b|\brmf\b|\bgrc\b|security controls|vulnerability|incident (?:response|analyst)|security compliance|security analyst|security operations analyst|security engineer',t,re.I):return 'Cybersecurity / InfoSec'
    if re.search(r'network engineer|network analyst|systems? administrator|it specialist|it support|desktop support|infrastructure engineer|help desk|technical support',t,re.I):return 'IT / Infrastructure'
    return next((k for k,v in TRACKS if re.search(v,t,re.I)),None)
SKILLS.update({
 'Mission analysis':r'mission analysis|mission assurance|mission analyst',
 'Configuration management':r'configuration management|configuration control|configuration analyst|baseline management',
 'Vulnerability management':r'vulnerability management|vulnerability scanning|vulnerability assessment',
 'POA&M':r'\bpoa\s*&\s*m\b|plan of action and milestones',
 'Security+':r'security\s*\+|\biat (?:level )?ii\b',
 'DOORS':r'\bdoors\b','Cameo':r'\bcameo\b','Kubernetes':r'\bkubernetes\b|\bk8s\b','CI/CD':r'ci\s*/\s*cd|continuous integration',
 'FrameMaker':r'framemaker','Technical orders':r'technical orders?|\bto 00-5',
 'Java / C#':r'\bjava\b|c#','Splunk':r'\bsplunk\b',
 'MATLAB / STK':r'\bmatlab\b|\bstk\b',
 'Incident response':r'incident response|incident handling|incident responder',
})
PROJECT={'React','TypeScript','JavaScript','HTML/CSS'}
PROFESSIONAL=(ALIGNED-PROJECT)|{'Mission analysis','Configuration management','Vulnerability management','POA&M'}
PATHS={
 'Cybersecurity / InfoSec':('Direct experience','Lead with RMF/STIG compliance, vulnerability assessment, security testing and mission-risk reporting.'),
 'Technical documentation':('Direct experience','Lead with technical documentation, procedural guides, CDRLs, requirements traceability and stakeholder review.'),
 'Systems / Test':('Systems transition','Translate cyber test and mission-analysis work into verification, validation, requirements and integration evidence.'),
 'Software / Front-end':('Development transition','Lead with React/TypeScript web projects, Git and scripting; distinguish projects from professional development tenure.'),
 'IT / Infrastructure':('Adjacent pathway','Lead with Windows/Linux, troubleshooting, security configuration and scripting.'),
}
# National occupational wage percentiles, not an offer, local estimate or clearance premium.
PAY_REFERENCE={
 'Technical documentation':('Technical Writers','$57k–71k/yr','27-3042.00'),
 'Cybersecurity / InfoSec':('Information Security Analysts','$75k–98k/yr','15-1212.00'),
 'Software / Front-end':('Web Developers','$48k–64k/yr','15-1254.00'),
 'IT / Infrastructure':('Computer User Support Specialists','$41k–49k/yr','15-1232.00'),
}
def experience_data(description):
    required=[];preferred=[];mode='required'
    for line in lines(description):
        if re.search(r'\b(?:preferred|desired|nice to have|bonus)\s*(?:qualifications|skills|experience|requirements|:)',line,re.I): mode='preferred'
        if re.search(r'\b(?:basic|required|minimum|mandatory)\s*(?:qualifications|skills|experience|requirements|:)',line,re.I): mode='required'
        parts=re.split(r'(?<=[.;])\s+|\s+[|]\s+',line)
        for part in parts:
            if not re.search(YEAR,part,re.I): continue
            if re.search(r'years (?:ago|of (?:company|history|innovation|excellence|service to)|in business)|for (?:over|more than) \d+ years|graduat.{0,45}(?:within|past|last)',part,re.I):continue
            dest=preferred if mode=='preferred' or re.search(r'\b(preferred|desired|a plus|nice to have)\b',part,re.I) else required
            dest.append(part[:300])
    return list(dict.fromkeys(required))[:12],list(dict.fromkeys(preferred))[:8]
def required_years(requirements):
    estimates=[]
    for s in requirements:
        # For degree alternatives, select the bachelor's clause rather than the master's lower threshold.
        clauses=re.split(r'\s+(?:OR|or)\s+|\s*;\s*',s)
        if re.search(r'bachelor',s,re.I) and re.search(r'without (?:a )?degree',s,re.I):
            clauses=[re.split(r',?\s+or\s+\d+\s*years?\s+without',s,flags=re.I)[0]]
        bs=[c for c in clauses if re.search(r"bachelor|\bB\.?S\.?\b",c,re.I) and re.search(YEAR,c,re.I)]
        if bs: search=bs[0]
        elif len(clauses)>1 and re.search(r'\b(?:master|doctoral|degree|education)\b',s,re.I): search=clauses[0]
        else: search=s
        vals=[int(m.group(1)) for m in re.finditer(YEAR,search,re.I)]
        if vals: estimates.append(max(vals))
    return max(estimates,default=None)
def evaluate(job):
    t=job.get('title','');cat=job.get('track') if job.get('track')=='Climbing industry' else track(t)
    req=job.get('requiredYears')
    if not isinstance(req,int):req=required_years(job.get('experience',[]))
    if req is None: req=required_years([v for v in job.get('requirements',[]) if re.search(r'\b(?:years?|yrs?)\b',v,re.I) and not re.search(r'preferred|desired|nice to have',v,re.I)])
    text=' '.join([t,job.get('about',''),*job.get('requirements',[]),*job.get('experience',[])])
    skills=list(dict.fromkeys([*job.get('skills',[]),*[k for k,v in SKILLS.items() if re.search(v,text,re.I)]]))
    pro=[k for k in skills if k in PROFESSIONAL];project=[k for k in skills if k in PROJECT];growth=[k for k in skills if k not in PROFESSIONAL|PROJECT]
    cl=' '.join(job.get('clearance',[]));early=bool(re.search(EARLY,t,re.I))
    places=regions_for(job.get('location',''),job.get('workplace',''))
    flags=[];checks=[]
    score={'Technical documentation':82,'Cybersecurity / InfoSec':81,'Systems / Test':72,'Software / Front-end':61,'IT / Infrastructure':57}.get(cat,45)
    score+=min(24,len(pro)*3)+min(12,len(project)*3)+(7 if early else 0)+(6 if req is not None and req<=2 else 0)
    if cat=='Systems / Test' and re.search(r'test|verification|requirements|mission analyst',t,re.I):score+=9
    if cat=='Software / Front-end':
        if not early and not project and req is None:flags.append('Specialized development outside the target transition')
        if re.search(r'front[ -]?end|web developer|ui developer|application developer',t,re.I):score+=10
        if not project and not early:score-=10;checks.append('Confirm entry-level development requirements and relevant stack')
        if re.search(r'personal projects|portfolio|coursework',text,re.I) and early:score+=10
        if req==2:checks.append('Two years requested; confirm projects can count toward professional development experience')
    if re.search(r'\b(?:senior|sr\.?|principal|staff|lead|manager|director|chief|architect|engineer iii|engineer iv|level [345])\b',t,re.I) and not early:flags.append('Senior or leadership role')
    if req is not None and (req>=5 or (cat=='Software / Front-end' and req>=3)):flags.append(str(req)+'+ years of required experience')
    elif req is not None and req>=4:flags.append('4+ years of relevant experience')
    elif req==3:checks.append('Confirm three-year minimum and which related experience counts')
    if re.search(r'polygraph',cl,re.I) and not re.search(r'polygraph\s*(?:not required|none)',cl,re.I):flags.append('Verify polygraph requirement')
    if re.search(r'(?:(?:graduat|degree|school).{0,80}(?:within|past|last)|(?:within|past|last).{0,20}(?:12 months|24 months|one year|1 year|two years|2 years).{0,60}(?:graduat|degree))|currently enrolled|currently pursuing',text,re.I):flags.append('Recent-graduate eligibility window or enrollment requirement; confirm before applying')
    if cat=='Software / Front-end' and (re.search(r'\b(?:backend|back.end|platform engineer|distributed systems|data engineer|cloud engineer|sre|devops)\b',t,re.I) and not early):flags.append('Specialized development outside the target transition')
    if cat=='Systems / Test' and re.search(r'\b(?:mechanical|structural|electrical|RF|antenna|hardware design)\b',t,re.I):flags.append('Specialized engineering outside target experience')
    if job.get('fitCaution'):checks.append(job['fitCaution'])
    if cat=='Cybersecurity / InfoSec' and re.search(r'(?i)hands.on (?:SOC|security operations)|direct alert triage',text):
        checks.append('Verify hands-on alert triage and SOC tooling requirements');score-=9
    if cl:checks.append('Confirm clearance, access and eligibility with the employer')
    if req is None:checks.append('Minimum years not extracted; review mandatory qualifications')
    if cat=='Cybersecurity / InfoSec' and re.search(r'cryptography|penetration|offensive|cloud security|application security|infrastructure security',t,re.I):
        score-=13;checks.append('Specialist cybersecurity skills may exceed current experience; verify hands-on requirements')
    if cat in ('Systems / Test','Software / Front-end') and growth:checks.append('Confirm required versus preferred new tools')
    band='stretch' if flags else 'verify' if job.get('leadType') in ('directory','indexed') or re.search(r'\b(?:ts(?:/sci)?|top secret)\b',cl,re.I) or req is None or (cat=='Software / Front-end' and req==2) or req==3 or any('hands-on alert triage' in x for x in checks) or (cat=='Systems / Test' and any(k in growth for k in ('MBSE','DOORS','Cameo','MATLAB / STK'))) or score<76 else 'recommended'
    if cat=='Climbing industry':
        band='watch';score=55+(28 if re.search(r'routesett|route sett',t,re.I) else 20 if re.search(r'coach|instructor|youth|team',t,re.I) else 0)+(5 if job.get('salary') else 0)
        flags=[];checks=[]
    pathway,focus=PATHS.get(cat,('Industry watch',''))
    ref=PAY_REFERENCE.get(cat)
    if cat=='Software / Front-end' and not re.search(r'front[ -]?end|web|ui developer',t,re.I):ref=('Software Developers','$82k–105k/yr','15-1252.00')
    if cat=='IT / Infrastructure' and not re.search(r'support|help desk',t,re.I):ref=None
    pay=dict(occupation=ref[0],range=ref[1],url='https://www.mynextmove.org/profile/wages/'+ref[2],note='U.S. 10th–25th percentile occupational wages, 2025 BLS data; a broad reference, not an employer estimate or location-specific offer.') if ref and not job.get('salary') else None
    return dict(job,track=cat,state=places[0] if places else None,states=places,requiredYears=req,skills=skills,score=min(96,score),profileScore=score,fitBand=band,fitCautions=list(dict.fromkeys(flags+checks)),matchedSkills=pro[:8],professionalMatches=pro[:10],projectMatches=project,growthSkills=growth[:10],pathway=pathway,applicationFocus=focus,payReference=pay)
def make(title,company,loc,url,description,source,mode='',posted='',deadline='',category=None):
    state=region(loc,mode);cat=category or track(title,description)
    if not state or not cat or not title or not company or not str(url).startswith('https://'): return None
    if re.search(r'\b(internship|intern|director|chief|vice president|executive)\b',title,re.I): return None
    desc=clean(description)
    if not desc or re.search(r'this (?:job|position|posting) (?:is no longer active|has been filled|is closed)|no longer accepting applications',desc,re.I):return None
    required,preferred=experience_data(description)
    clear=list(dict.fromkeys(re.findall(r'(?:active\s+(?:final\s+)?(?:U\.S\.\s+)?(?:TS(?:/SCI)?|Top Secret|Secret)|(?:TS/SCI|Top Secret|Secret)\s+(?:clearance|eligibility)|clearance\s*(?:type|required)?\s*:\s*(?:TS/SCI|Top Secret|Secret|None)|security clearance|polygraph)',desc,re.I)))[:5]
    skills=[s for s,p in SKILLS.items() if re.search(p,desc,re.I)]
    salary=re.search(r'\$[\d,]+(?:\.\d{1,2})?\s*(?:[-–—]|to)\s*\$?\s*[\d,]+(?:\.\d{1,2})?(?:\s*(?:per hour|/hr|hourly|annually))?|\$[\d,]+(?:\.\d{1,2})?\s*(?:/hr|per hour|hourly|/hour|per year|annually)',desc,re.I)
    detail_lines=[l[:280] for l in lines(description) if re.search(r'\b(?:required|minimum|bachelor|certification|experience|clearance|qualifications)\b',l,re.I)][:10]
    states=regions_for(loc,mode)
    return evaluate(dict(title=title,company=company,state=state,states=states,location=loc,workplace=mode or ('Remote' if state=='REMOTE' else ''),url=url,track=cat,about=desc[:650],salary=salary.group() if salary else '',clearance=clear,experience=required,preferredExperience=preferred,requirements=detail_lines,skills=skills,source=source,posted=posted,deadline=deadline,checked=date_today().isoformat()))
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
    for row in candidates[:12]:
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
                if isinstance(x,dict) and (x.get('@type')=='JobPosting' or isinstance(x.get('@type'),list) and 'JobPosting' in x['@type']):return x
        except (ValueError,AttributeError,TypeError):pass
    return {}
CLOSED_PATTERN=r'job (?:posting |you are trying to apply for )?(?:is no longer active|is no longer available|has been filled|is closed)|no longer accepting applications|position (?:has been filled|is no longer available|is no longer open)|job you are looking for (?:is no longer available|has expired)|this job has expired'
def visible_html(page):return re.sub(r'<(script|style|noscript|svg)\b[^>]*>.*?</\1\s*>',' ',page,flags=re.I|re.S)
def posting_from_page(company,link,title,page):
    visible=visible_html(page)
    if re.search(CLOSED_PATTERN,clean(visible),re.I):return None
    d=job_schema(page)
    if d:
        loc,mode=schema_location(d)
        return make(d.get('title',title),company,loc,link,d.get('description',''),'Employer careers · structured posting',mode,posted=str(d.get('datePosted',''))[:10],deadline=str(d.get('validThrough',''))[:10])
    # Safe fallback for known static employer detail pages. Never promote directory results.
    host=urllib.parse.urlsplit(link).netloc.lower()
    if host not in ('jobs.l3harris.com','www.caci.jobs','jobs.saic.com','careers.leidos.com','careers-i2xisys.icims.com','nexone.applicantpro.com'):return None
    rows=lines(visible);normal=lambda x:re.sub(r'[^a-z0-9]+',' ',x.lower()).strip()
    wanted=normal(title)
    headings=[i for i,x in enumerate(rows) if wanted and (wanted==normal(x) or wanted in normal(x) and len(x)<len(title)+80)]
    if not headings:return None
    i=headings[0];near=' '.join(rows[max(0,i-5):i+14])
    places=[]
    for key,pattern in REGIONS.items():
        m=re.search(pattern,near,re.I)
        if m and re.search(r'\b(?:'+REGION_STATE[key]+r'|'+{'CO':'Colorado','WA':'Washington','IL':'Illinois'}[REGION_STATE[key]]+r')\b',near,re.I):places.append(m.group()+', '+REGION_STATE[key])
    if not places:return None
    body='\n'.join(rows[i:]);content=clean(body)
    if not re.search(r'qualifications|requirements|what we are looking for',content,re.I) or not re.search(r'apply now|apply for this position|submit application|apply today|apply on|apply online|apply for job',content,re.I):return None
    mode='Hybrid' if re.search(r'hybrid work|hybrid schedule|potential for remote work: hybrid',content,re.I) else 'On-site' if re.search(r'potential for remote work: on-site|on.site',near,re.I) else ''
    return make(title,company,'; '.join(places),link,body,'Employer careers · public job posting',mode)
def employer_page(spec):
    company,url=spec;page=get(url,as_json=False);parser=Links();parser.feed(page);out=[];seen=set()
    for href,title in parser.links:
        link=urllib.parse.urljoin(url,href)
        if not track(title) or link in seen or not re.search(r'/jobs/\d+(?:[./\-/?]|$)|/job/\w|/jobs/[\w-]+-[0-9a-f]{8}-|/[0-9A-Fa-f]{32}/job/',link):continue
        if urllib.parse.urlsplit(link).netloc!=urllib.parse.urlsplit(url).netloc:continue
        if re.search(SENIOR,title,re.I) and not re.search(EARLY,title,re.I):continue
        seen.add(link)
        if len(seen)>18:break
        try:out.append(posting_from_page(company,link,title,get(link,as_json=False)))
        except Exception as e:print(company,'detail',type(e).__name__)
    return out
def refresh_seed(spec):
    company,url,title=spec
    page=get(url,as_json=False)
    if re.search(CLOSED_PATTERN,clean(visible_html(page)),re.I):return [{'url':url,'closed':True}]
    # Only employer pages qualify for a refreshed verification timestamp. Indexed ones expire as dated research.
    item=posting_from_page(company,url,title,page)
    return [item] if item else []
# Public postings only: never log into job boards or infer jobs from generic directories.
# Restricted providers remain reachable through the targeted search links in Career.
GYM_BOARDS=[
 ('Climbing Business Journal','https://climbingbusinessjournal.com/jobs/',''),
 ('CBJ routesetting','https://climbingbusinessjournal.com/jobs/?_job_category=routesetter',''),
 ('Access Fund','https://www.accessfund.org/about/careers',''),
 ('CityROCK','https://climbcityrock.com/about-us','Colorado Springs, CO'),
 ('Gripstone','https://gripstonecs.com/','Colorado Springs, CO'),
 ('Pure Bouldering','https://www.pureboulderinggym.com/contact','Colorado Springs, CO'),
 ('Springs Climbing Center','https://springsclimbingcenter.com/employment','Colorado Springs, CO'),
 ('Seattle Bouldering Project','https://recruiting.paylocity.com/recruiting/jobs/All/a4c8b97e-2408-43e4-afe5-cb6cc33e299d','Seattle, WA'),
 ('Bouldering Project','https://boulderingproject.com/employment/',''),
 ('Vertical World','https://seattle.verticalworld.com/contact-us/work-for-us/','Seattle, WA'),
 ('Edgeworks','https://edgeworksclimbing.com/jobs.html',''),
 ('First Ascent','https://faclimbing.com/careers/',''),
 ('Movement','https://movementgyms.com/','')
]
GYM_ROLE=r'route.?sett|coach|instructor|youth|front desk|gym manager|operations|facilitator|climb|conservation|stewardship'
class PostingFields(HTMLParser):
    """Read semantic headings and known WP Job Manager/ATS metadata, not nav/footer text."""
    def __init__(self):
        super().__init__();self.stack=[];self.fields={};self.invisible=0
    def handle_starttag(self,tag,attrs):
        attr=dict(attrs)
        if tag in ('script','style'):self.invisible+=1
        classes=attr.get('class','').lower().split()
        keys=[]
        if tag=='h1':keys.append('title')
        if ('company' in classes or 'company_name' in classes or 'job-company' in classes or 'company-name' in classes or 'job_listing-company' in classes or attr.get('itemprop')=='hiringOrganization'):keys.append('company')
        if ('location' in classes or 'job-location' in classes or 'job_listing-location' in classes or attr.get('itemprop')=='jobLocation'):keys.append('location')
        if tag not in ('br','img','input','link','meta','hr','source','wbr','area','base','col','embed','param','track'):self.stack.append((tag,keys,[]))
    def handle_data(self,data):
        if self.invisible:return
        for _,keys,buf in self.stack:
            if keys:buf.append(data)
    def handle_endtag(self,tag):
        if tag in ('script','style'):self.invisible=max(0,self.invisible-1)
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i][0]==tag:
                for _,keys,buf in self.stack[i:]:
                    for k in keys:
                        val=clean(' '.join(buf))
                        if val:self.fields.setdefault(k,[]).append(val)
                del self.stack[i:];break
def schema_location(d):
    locations=d.get('jobLocation',[]);locations=locations if isinstance(locations,list) else [locations]
    loc='; '.join(', '.join(str(a.get(k,'')) for k in ('addressLocality','addressRegion','addressCountry') if a.get(k)) for x in locations if isinstance(x,dict) for a in [x.get('address',{})] if isinstance(a,dict))
    mode='Remote' if d.get('jobLocationType')=='TELECOMMUTE' else ''
    if mode and not loc:
        requirements=str(d.get('applicantLocationRequirements',''))
        if re.search(r'United States|\bUSA?\b',requirements,re.I):loc='United States · remote'
        elif requirements:return '',mode
        else:loc='Remote · location restrictions not stated'
    return loc,mode
def schema_company(d):
    company=d.get('hiringOrganization',{})
    return company.get('name','') if isinstance(company,dict) else str(company or '')
def date_from_text(text):
    for fmt in ('%B %d, %Y','%b %d, %Y','%Y-%m-%d'):
        try:return datetime.datetime.strptime(text.strip(),fmt).date().isoformat()
        except ValueError:pass
    return ''
def gym_detail(page,link,company_hint='',location_hint='',title_hint=''):
    flat=clean(re.sub(r'<(?:script|style)\b[^>]*>.*?</(?:script|style)>',' ',page,flags=re.I|re.S))
    if re.search(r'this (?:job|position|posting|listing) (?:is no longer active|has been filled|is closed|has expired)|no longer accepting applications',flat,re.I):return None
    d=job_schema(page)
    if d:
        loc,mode=schema_location(d)
        return make(d.get('title',title_hint),schema_company(d) or company_hint,loc or location_hint,link,d.get('description',''),'Climbing jobs · '+('Climbing Business Journal' if 'climbingbusinessjournal.com' in link else 'Employer posting'),mode,posted=str(d.get('datePosted',''))[:10],deadline=str(d.get('validThrough',''))[:10],category='Climbing industry')
    parser=PostingFields();parser.feed(page);f=parser.fields
    title=(next(iter(f.get('title',[])),'') if 'climbingbusinessjournal.com' in link else title_hint) or title_hint
    if not title or not re.search(GYM_ROLE,title,re.I):return None
    company=company_hint or next((x for x in f.get('company',[]) if len(x)<100),'')
    loc=next((x for x in f.get('location',[]) if region(x)),location_hint)
    # Require an individual listing with substantive hiring information.
    if not company or not loc or not re.search(r'apply|requirements|qualifications|compensation|job description|responsibilit',flat,re.I):return None
    close=re.search(r'Closes:\s*([A-Za-z]+\s+\d{1,2},\s+\d{4})',flat,re.I)
    # Strip the page chrome by starting at the named job, only use text from this posting.
    at=flat.lower().find(title.lower());desc=flat[max(0,at):max(0,at)+9000]
    return make(title,company,loc,link,desc,'Climbing jobs · '+('Climbing Business Journal' if 'climbingbusinessjournal.com' in link else 'Employer posting'),deadline=date_from_text(close.group(1)) if close else '',category='Climbing industry')
def gym_board(spec):
    company,url,location=spec;page=get(url,as_json=False);parser=Links();parser.feed(page);out=[];seen=set()
    is_cbj='climbingbusinessjournal.com' in url
    # CityROCK embeds a currently hiring role on its about page; no guess when absent.
    if company=='CityROCK':
        flat=clean(page)
        m=re.search(r'currently hiring for the following position\.?\s+(.{3,70}?)\s+Schedule:\s*(.+?)(?:Click Here To Apply|Hours)',flat,re.I)
        if m:
            out.append(make(m.group(1),company,location,url,m.group(2),'Employer careers · CityROCK',category='Climbing industry'))
    for href,title in parser.links:
        link=urllib.parse.urljoin(url,href)
        host=urllib.parse.urlsplit(link).netloc.lower()
        if not link.startswith('https://') or link in seen or not re.search(GYM_ROLE,title,re.I):continue
        if not re.search(r'/job/[^/]+|/job-listings?/[^/]+|/jobs/details/\d+|/career[s]?/[^/]+|/jobs/\d+|/jobs/[^/]+-[0-9a-f]{8}',link,re.I):continue
        if host!=urllib.parse.urlsplit(url).netloc.lower() and host not in ('recruiting.paylocity.com','boards.greenhouse.io','jobs.lever.co','jobs.ashbyhq.com'):continue
        seen.add(link)
        if len(seen)>25:break
        try:out.append(gym_detail(get(link,as_json=False),link,'' if is_cbj else company,location,title))
        except Exception as e:print(company,'listing',type(e).__name__)
    return out
def remotive(_):
    rows=get('https://remotive.com/api/remote-jobs').get('jobs',[]);out=[]
    for j in rows:
        loc=j.get('candidate_required_location','')
        # No assumptions about US eligibility for globally ambiguous or foreign-only roles.
        if not re.search(r'United States|\bUSA?\b|Worldwide|North America|Anywhere',loc,re.I):continue
        if re.search(r'Canada only|UK only|Europe only|Canada,?\s*only|US excluded|not US',loc,re.I):continue
        item=make(j.get('title',''),j.get('company_name',''),'Remote · '+loc,j.get('url',''),j.get('description',''),'Remotive','Remote',posted=str(j.get('publication_date',''))[:10])
        if item:
            item['salary']=j.get('salary') or item['salary'];item['leadType']='indexed';out.append(evaluate(item))
    return out
def adzuna(spec):
    city,query=spec
    params={'app_id':os.environ['ADZUNA_APP_ID'],'app_key':os.environ['ADZUNA_APP_KEY'],'what':query,'results_per_page':30,'max_days_old':21,'content-type':'application/json'}
    if city!='Remote':params['where']=city
    else:params['what']=query+' remote'
    rows=get('https://api.adzuna.com/v1/api/jobs/us/search/1?'+urllib.parse.urlencode(params)).get('results',[]);out=[]
    for j in rows:
        loc=j.get('location',{}).get('display_name','')
        if city=='Remote' and not re.search(r'\bremote\b',j.get('title','')+' '+loc,re.I):continue
        item=make(j.get('title',''),j.get('company',{}).get('display_name',''),loc,j.get('redirect_url',''),j.get('description',''),'Adzuna · verify original employer',posted=str(j.get('created',''))[:10])
        if item:
            item['leadType']='indexed'
            # Adzuna may provide predicted salary; never present estimates as posted compensation.
            if not j.get('salary_is_predicted') and j.get('salary_min') and j.get('salary_max'):
                item['salary']=f"${j['salary_min']:,.0f} – ${j['salary_max']:,.0f}"
            out.append(evaluate(item))
    return out
def usajobs(spec):
    city,query=spec
    params={'Keyword':query,'ResultsPerPage':50,'DatePosted':30}
    if city=='Remote':params['RemoteIndicator']='True'
    else:params['LocationName']=city
    result=get('https://data.usajobs.gov/api/Search?'+urllib.parse.urlencode(params),headers={'Host':'data.usajobs.gov','User-Agent':os.environ['USAJOBS_EMAIL'],'Authorization-Key':os.environ['USAJOBS_API_KEY']})
    out=[]
    for row in result.get('SearchResult',{}).get('SearchResultItems',[]):
        j=row.get('MatchedObjectDescriptor',{});d=j.get('UserArea',{}).get('Details',{})
        loc=j.get('PositionLocationDisplay','');mode='Remote' if d.get('RemoteIndicator') is True else ''
        if city=='Remote' and mode!='Remote':continue
        desc=' '.join(str(x or '') for x in [d.get('JobSummary'),j.get('QualificationSummary'),d.get('Requirements')])
        item=make(j.get('PositionTitle',''),j.get('OrganizationName',''),loc,j.get('PositionURI',''),desc,'USAJOBS · federal posting',mode,posted=str(j.get('PublicationStartDate',''))[:10],deadline=str(j.get('ApplicationCloseDate',''))[:10])
        if item:
            salaries=j.get('PositionRemuneration',[])
            if salaries:
                pay=salaries[0]
                if pay.get('MinimumRange') and pay.get('MaximumRange'):item['salary']=str(pay['MinimumRange'])+' – '+str(pay['MaximumRange'])+' '+str(pay.get('RateIntervalCode',''))
            out.append(item)
    return out
LEVER.append(('palantir','Palantir'))
ASHBY.append(('shield','Shield AI'))
WORKDAY += [('crowdstrike','wd5','crowdstrikecareers','CrowdStrike'),
            ('sierraspace','wd1','Sierra_Space_External_Career_Site','Sierra Space')]

def employer_directory(spec):
    if __package__:
        from .direct_careers import collect
    else:
        from direct_careers import collect
    company=spec[0]
    status,rows=collect(company)
    if status['status']=='unavailable':raise ValueError(company)
    for row in rows:
        title,loc,url=row['title'],row['location'],row['url']
        if not region(loc) or not track(title):continue
        try:
            if company=='Lunar Outpost':
                description=get(url+'/detail').get('description','')
            else:
                description=job_schema(get(url,as_json=False)).get('description','')
            yield make(title,company,loc,url,description,'Employer careers')
        except (ValueError,AttributeError,OSError):continue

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
def job_order(j,today=None):
    today=today or date_today()
    order={'recommended':0,'verify':1,'stretch':2,'watch':3}
    try: urgency=max(0,8-(datetime.date.fromisoformat(j.get('deadline','')[:10])-today).days)
    except (ValueError,TypeError):urgency=0
    return (order.get(j.get('fitBand'),3),-j.get('profileScore',j['score'])+4*(j.get('leadType')=='indexed')-.5*urgency,j['title'].lower())
def select(jobs):
    unique={};urls=set()
    for row in jobs:
        if row.get('leadType')=='directory':continue
        j=evaluate(row);k=j['company'].lower(),re.sub(r'[^a-z0-9]+',' ',j['title'].lower()).strip(),j['state']
        if not j['track'] or not j['state']:continue
        if j['track']!='Climbing industry':
            req=j.get('requiredYears')
            # Hard mismatches do not consume one of ten slots: senior leadership,
            # a new-grad cohort window, or substantial required professional tenure.
            if any('Senior or leadership' in f or 'Recent-graduate eligibility' in f or 'outside target experience' in f or 'outside the target transition' in f for f in j.get('fitCautions',[])):continue
            if isinstance(req,int) and (req>=5 or (j['track']=='Software / Front-end' and req>=3)):continue
        if k not in unique or job_order(j)<job_order(unique[k]):unique[k]=j
    result=[]
    # Keep enough candidates for both regional top-ten and specialty top-ten displays.
    for state in [*REGIONS,'REMOTE']:
        for cat,_ in TRACKS:
            subset=sorted((j for j in unique.values() if (j['state']==state or state in j.get('states',[])) and j['track']==cat),key=job_order)
            for j in employer_rounds(subset)[:12]:
                if j['url'] not in urls:result.append(j);urls.add(j['url'])
    return result
def main():
    now=datetime.datetime.now(ZoneInfo('America/Denver'));today=now.date()
    dest=Path('public/data/careers.json');seed=Path('public/data/career-leads.json')
    old=json.loads(dest.read_text()) if dest.exists() else {}
    pages=[('SAIC','https://jobs.saic.com/search/jobs/in/'+city) for city in ('colorado-springs','denver','seattle','chicago')]
    pages += [('Leidos','https://careers.leidos.com/search/cfm15/'+city+'/jobs') for city in ('colorado-springs','denver','seattle','keyport','chicago')]
    pages += [('I2X Technologies','https://careers-i2xisys.icims.com/jobs/search'),('NexOne','https://nexone.applicantpro.com/jobs/'),('CACI','https://www.caci.jobs/locations/colorado/jobs/'),('L3Harris','https://jobs.l3harris.com/search/?q=Colorado+Springs'),('Peraton','https://careers-peraton.icims.com/jobs/search'),('BAE Systems','https://jobs.baesystems.com/global/en/search-results')]
    tasks=[(employer_directory,(company,)) for company in ('Redwire','Lunar Outpost')]+[(greenhouse,b) for b in BOARDS]+[(lever,b) for b in LEVER]+[(ashby,b) for b in ASHBY]+[(workday,(*b,c)) for b in WORKDAY for c in (CITIES+['Louisville','Centennial'] if b[0]=='sierraspace' else CITIES)]+[(employer_page,b) for b in pages]+[(gym_board,b) for b in GYM_BOARDS]+[(remotive,('Remotive',))]
    queries=['cyber security analyst','RMF ISSO','technical writer','configuration analyst','systems test engineer','junior frontend developer','junior application developer','IT support']
    areas=['Colorado Springs, CO','Denver, CO','Seattle, WA','Chicago, IL','Remote']
    if os.getenv('ADZUNA_APP_ID') and os.getenv('ADZUNA_APP_KEY'):
        tasks += [(adzuna,(area,q)) for area in areas for q in queries]
    if os.getenv('USAJOBS_EMAIL') and os.getenv('USAJOBS_API_KEY'):
        tasks += [(usajobs,(area,q)) for area in areas for q in queries]
    seed_rows=json.loads(seed.read_text()).get('jobs',[]) if seed.exists() else []
    tasks += [(refresh_seed,(j['company'],j['url'],j['title'])) for j in seed_rows if j.get('leadType')!='indexed' and j.get('track')!='Climbing industry' and urllib.parse.urlsplit(j['url']).netloc in ('jobs.saic.com','careers-i2xisys.icims.com','nexone.applicantpro.com','jobs.l3harris.com','www.caci.jobs','careers.leidos.com')]
    with concurrent.futures.ThreadPoolExecutor(max_workers=20) as pool:results=list(pool.map(collect_task,tasks))
    closed={j['url'] for _,rows in results for j in rows if j.get('closed')}
    jobs={j['url']:j for ok,rows in results for j in rows if not j.get('closed') and live_enough(j,today)}
    if seed.exists():
        for j in json.loads(seed.read_text()).get('jobs',[]):
            if j['url'] not in closed and live_enough(j,today):jobs.setdefault(j['url'],j)
    # On incomplete collections retain recently checked rows only, with their original dates.
    if not all(ok for ok,_ in results):
        for j in old.get('jobs',[]):
            if j['url'] not in closed and live_enough(j,today):jobs.setdefault(j['url'],j)
    selected,history=track_discoveries(select(jobs.values()),old,today)
    dest.parent.mkdir(parents=True,exist_ok=True)
    dest.write_text(json.dumps(dict(date=today.isoformat(),updated=now.isoformat(),checked=sum(ok for ok,_ in results),total=len(results),collectionNote='Public employer postings, climbing industry boards and remote listings. Additional job-board searches are available separately. Unfilled top-ten slots mean no suitable individual posting was collected.',jobs=selected,discoveryHistory=history),indent=2)+'\n')
if __name__=='__main__':main()
