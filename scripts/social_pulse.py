"""Small, source-labelled pulse of public conversation; never claims a social ranking."""
import concurrent.futures
import datetime as dt
import email.utils
import html
import json
import pathlib
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

ROOT=pathlib.Path(__file__).resolve().parent.parent
DEST=ROOT/'public/data/social-pulse.json'
REVIEWED=ROOT/'scripts/social_pulse_reviewed.json'
PUBLISHERS={
 'reuters.com':'Reuters','apnews.com':'Associated Press','bbc.com':'BBC','bbc.co.uk':'BBC',
 'npr.org':'NPR','theguardian.com':'The Guardian','nytimes.com':'The New York Times',
 'theverge.com':'The Verge','arstechnica.com':'Ars Technica','wired.com':'Wired',
 'techcrunch.com':'TechCrunch','variety.com':'Variety','hollywoodreporter.com':'The Hollywood Reporter',
 'thewrap.com':'TheWrap','people.com':'People','vulture.com':'Vulture','ign.com':'IGN',
 'polygon.com':'Polygon','eurogamer.net':'Eurogamer','gamespot.com':'GameSpot',
 'usatoday.com':'USA Today','mysanantonio.com':'MySA','nbcnews.com':'NBC News',
 'cnbc.com':'CNBC','pbs.org':'PBS','washingtonpost.com':'The Washington Post'
}
LANES={
 'Culture & entertainment':'(film OR movie OR Marvel OR gaming OR music OR fandom OR television)',
 'Technology & AI':'(AI OR technology OR cybersecurity OR privacy OR internet OR platforms)',
 'Everyday life':'(travel OR holiday OR food OR language OR fashion OR consumer OR lifestyle)',
 'Public conversation':'(policy OR society OR education OR workplace OR public OR community)'
}
SIGNAL=re.compile(r'\b(viral|trending|social media|online (?:reaction|backlash|debate|discussion|discourse)|internet (?:reacts|reaction|debate)|fans? (?:react|debate|slam)|TikTok|Instagram|Bluesky|Reddit|tweets?|on X|online controversy|fan backlash)\b',re.I)
NOISE=re.compile(r'\b(rumou?rs?|leaks?|giveaways?|affiliate|coupon|discount code|shop now|explicit|porn|mass shooting|massacre|gunman|shooter|terror attack|school shooting|casualties|suicide|self.harm|killed|injured|wounded|weapon model|ammunition|attack sequence)\b',re.I)
COMMON=set('this that with from after about over their they what when where why have says said online internet viral trending social media reaction reactions fans debate backlash discussion report reports new more amid into reacts'.split())
def safe_title(t):
    return isinstance(t,str) and 3<=len(t)<=185 and not NOISE.search(t)
def host(u):
    try:
        p=urllib.parse.urlsplit(u)
        return (p.hostname or '').removeprefix('www.') if p.scheme=='https' and not p.username and not p.password and p.port in (None,443) else ''
    except (ValueError,TypeError):return ''
def publisher(u):
    h=host(u)
    return next((v for k,v in PUBLISHERS.items() if h==k or h.endswith('.'+k)),None)
def date(s):
    try:return dt.datetime.fromisoformat(s.replace('Z','+00:00')).astimezone(dt.timezone.utc)
    except (AttributeError,ValueError,TypeError,OverflowError):return None
def recent(r,now,days=4):
    p=date(r.get('published',''))
    return p is not None and -dt.timedelta(hours=1)<=now-p<=dt.timedelta(days=days)
def rssdate(s):
    try:return email.utils.parsedate_to_datetime(s).astimezone(dt.timezone.utc).isoformat()
    except (ValueError,TypeError,OverflowError,AttributeError):return ''
def clean(t):
    return ' '.join(html.unescape(t or '').split())
def read(url):
    req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (compatible; TiTimesBriefing/1.0)'})
    with urllib.request.urlopen(req,timeout=15) as resp:return resp.read(2000000)
def terms(t):
    return set(re.findall(r"[a-z0-9]{3,}",t.lower()))-COMMON
def duplicate(a,b):
    if a.get('url')==b.get('url'):return True
    x,y=terms(a['title']),terms(b['title']);shared=len(x&y)
    return shared>=3 and (shared/max(1,len(x|y))>=.42 or shared/max(1,min(len(x),len(y)))>=.7)
def parse_news(raw,lane,now):
    out=[]
    for n in ET.fromstring(raw).findall('./channel/item'):
        src=n.find('source')
        if src is None:continue
        pub=publisher(src.attrib.get('url',''))
        title=clean(n.findtext('title')).removesuffix(' - '+clean(src.text))
        url=clean(n.findtext('link'))
        row={'title':title,'url':url,'source':pub,'lane':lane,'published':rssdate(n.findtext('pubDate')),'evidence':'Reported online discussion'}
        if pub and host(url)=='news.google.com' and safe_title(title) and SIGNAL.search(title) and recent(row,now):out.append(row)
    return out
def news(lane,query,now):
    # Queries are confined to curated publishers and use discovery RSS, not social scraping.
    domains=' OR '.join('site:'+x for x in PUBLISHERS)
    q=query+' ("viral" OR "online debate" OR "social media" OR "fan backlash" OR "internet reacts" OR "trending" OR TikTok OR "on X") ('+domains+') when:4d'
    u='https://news.google.com/rss/search?'+urllib.parse.urlencode({'q':q,'hl':'en-US','gl':'US','ceid':'US:en'})
    return parse_news(read(u),lane,now)
def field(node,name):
    return clean(next((c.text for c in node if c.tag.rsplit('}',1)[-1]==name),''))
def parse_searches(raw,now):
    out=[]
    for n in ET.fromstring(raw).findall('./channel/item'):
        title=clean(n.findtext('title'));published=rssdate(n.findtext('pubDate'))
        traffic=field(n,'approx_traffic')
        if not safe_title(title) or not recent({'published':published},now,2):continue
        related=[]
        for c in n:
            if c.tag.rsplit('}',1)[-1]!='news_item':continue
            t,u=field(c,'news_item_title'),field(c,'news_item_url')
            pub=publisher(u)
            if pub and safe_title(t):related.append({'title':t,'url':u,'source':pub})
        if not related:continue # search terms alone are not factual news
        if any(x['title'].lower()==title.lower() for x in out):continue
        row={'title':title,'published':published,'source':'Google Trends (US)','url':'https://trends.google.com/trending?geo=US','related':related[:2]}
        if re.fullmatch(r'[\d,]+[KMBkmb]?\+',traffic):row['traffic']=traffic
        out.append(row)
    return out[:4]
def searches(now):
    return parse_searches(read('https://trends.google.com/trending/rss?geo=US'),now)
def load(path):
    try:return json.loads(path.read_text(encoding='utf-8'))
    except (OSError,ValueError):return {}
def select(rows,now):
    # Preserve a reviewed example within its original date, not as fabricated live activity.
    eligible=[r for r in rows if recent(r,now) and safe_title(r.get('title')) and host(r.get('url')) and r.get('source') in PUBLISHERS.values() and r.get('lane') in LANES]
    ranked=sorted(eligible,key=lambda r:(bool(r.get('summary')),date(r['published'])),reverse=True)
    groups=[]
    for r in ranked:
        old=next((g for g in groups if duplicate(r,g)),None)
        if old:
            if old['source']!=r['source'] and not any(x['source']==r['source'] for x in old.get('related',[])):
                old.setdefault('related',[]).append({k:r[k] for k in ('title','url','source')})
            continue
        groups.append({**r,'related':list(r.get('related',[]))[:2]})
    selected=[]
    for lane in LANES:
        pick=next((r for r in groups if r['lane']==lane),None)
        if pick:selected.append(pick)
    for r in groups:
        if len(selected)>=6:break
        if r not in selected and sum(x['lane']==r['lane'] for x in selected)<2:selected.append(r)
    return sorted(selected,key=lambda r:date(r['published']),reverse=True)[:6]
def main():
    now=dt.datetime.now(dt.timezone.utc);prev=load(DEST);reviewed=load(REVIEWED)
    rows=list(reviewed.get('discussions',[]))+list(prev.get('discussions',[]));ok=0;trends=None
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        tasks={pool.submit(news,lane,q,now):lane for lane,q in LANES.items()}
        tasks[pool.submit(searches,now)]='Google Trends'
        for f in concurrent.futures.as_completed(tasks):
            try:
                result=f.result()
                if tasks[f]=='Google Trends':trends=result
                else:rows.extend(result);ok+=1
            except Exception as exc:print(tasks[f],type(exc).__name__)
    result={'discussions':select(rows,now),'searches':trends if trends is not None else [x for x in prev.get('searches',[]) if recent(x,now,2)][:4],
        'discussionUpdated':now.isoformat() if ok else prev.get('discussionUpdated'),
        'searchUpdated':now.isoformat() if trends is not None else prev.get('searchUpdated'),
        'discussionStatus':'collected' if ok else 'retained','searchStatus':'collected' if trends is not None else 'retained',
        'attemptedAt':now.isoformat()}
    DEST.parent.mkdir(parents=True,exist_ok=True)
    temp=DEST.with_suffix('.tmp');temp.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');temp.replace(DEST)
    print(f"Social Pulse: {len(result['discussions'])} discussions; {len(result['searches'])} search trends")
if __name__=='__main__':main()
