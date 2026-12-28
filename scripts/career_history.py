"""Track discovery of individual vacancies, independently of source refresh dates."""
import datetime
import re
import urllib.parse

LOOKBACK=30

def identity(job):
    try:
        u=urllib.parse.urlsplit(job.get('url',''))
        if u.scheme not in ('http','https') or not u.hostname:return ''
        params=dict(urllib.parse.parse_qsl(u.query))
        company=re.sub(r'[^a-z0-9]+','',str(job.get('company','')).lower())
        if not company:return ''
        gh=re.search(r'/jobs/(\d+)(?:/|$)',u.path)
        gid=params.get('gh_jid') or (gh.group(1) if gh and u.hostname.endswith('greenhouse.io') else '')
        if gid and gid.isdigit():return company+'|greenhouse:'+gid
        path=u.path.rstrip('/') or '/'
        # Workday locale prefixes and tracking-only query strings are not a new requisition.
        if u.hostname.endswith('myworkdayjobs.com'):path=re.sub(r'^/[a-z]{2}-[A-Z]{2}(?=/)','',path)
        query=urllib.parse.urlencode(sorted((k,v) for k,v in urllib.parse.parse_qsl(u.query) if not k.lower().startswith('utm_') and k.lower() not in ('gh_src','lever-source','source','ref','fbclid','gclid','trk')))
        return company+'|'+u.hostname.lower()+path+('?' + query if query else '')
    except (ValueError,TypeError,AttributeError):return ''

def age(stamp,today):
    try:return (today-datetime.date.fromisoformat(str(stamp)[:10])).days
    except (ValueError,TypeError):return 9999

def track_discoveries(rows,old,today):
    """Baseline existing jobs; flag new IDs, preserving a 30-day recently seen ledger."""
    stamp=today.isoformat()
    prior=old.get('discoveryHistory') or {}
    ledger={k:dict(v) for k,v in prior.items() if isinstance(v,dict) and 0<=age(v.get('lastSeen'),today)<=LOOKBACK}
    # On initial rollout, the existing catalogue is not falsely labeled NEW.
    baseline=not bool(prior) and not bool(old.get('jobs'))
    for job in old.get('jobs',[]):
        key=identity(job)
        if not key:continue
        if key not in ledger:
            previous=str(old.get('date') or old.get('updated') or stamp)[:10]
            if 0<=age(previous,today)<=LOOKBACK:
                ledger[key]={'lastSeen':previous,'newSince':job.get('newSince','')}
    result=[]
    for row in rows:
        job=dict(row);key=identity(job)
        job.pop('newSince',None)
        if key:
            saved=ledger.get(key)
            if saved is None:saved={'newSince':'' if baseline else stamp}
            saved=dict(saved,lastSeen=stamp)
            ledger[key]=saved
            if saved.get('newSince') and 0<=age(saved['newSince'],today)<=LOOKBACK:job['newSince']=saved['newSince']
        result.append(job)
    return result,ledger

def employer_rounds(rows):
    """Keep different employers in the candidate pool before repeated employers."""
    counts={}
    ranked=[]
    for i,row in enumerate(rows):
        company=re.sub(r'[^a-z0-9]+','',str(row.get('company','')).lower())
        n=counts.get(company,0);counts[company]=n+1
        ranked.append((n,i,row))
    return [row for _,_,row in sorted(ranked,key=lambda x:x[:2])]
