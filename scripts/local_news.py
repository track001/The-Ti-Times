"""Collect significant Colorado reports, independently of the global news budget."""
import concurrent.futures
import datetime as dt
import email.utils
import html
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

SOURCES = {
    "denver7.com": "Denver7", "9news.com": "9NEWS", "cpr.org": "Colorado Public Radio",
    "coloradosun.com": "The Colorado Sun", "gazette.com": "The Gazette",
    "krdo.com": "KRDO", "kktv.com": "KKTV", "koaa.com": "KOAA",
    "denverpost.com": "The Denver Post", "cbsnews.com": "CBS News"
}
LOCATION = re.compile(r"\b(?:Colorado|Denver|Colorado Springs|Pueblo|Wheat Ridge|Aurora|Boulder|Fort Collins|Lakewood|Jefferson County|El Paso County|Douglas County|Castle Rock|Longmont|Littleton|Front Range|I-25|I-70|Rocky Mountain National Park)\b", re.I)
EXCLUDE = re.compile(r"\b(?:preview|opinion|editorial|letter to the editor|sports|Broncos|Nuggets|Avalanche win|giveaway|restaurant review|things to do|horoscope|lottery|viral|rumor|rumour|advertorial|sponsored)\b",re.I)
LEVELS = [
    (4, "Public safety", r"\b(?:evacuation (?:order|notice)|mandatory evacuation|wildfire (?:spreads|forces|threatens)|flash flood warning|tornado warning|state of emergency|boil water (?:order|advisory)|shelter.in.place|hazardous (?:spill|leak)|emergency declaration)\b"),
    (3, "Major incident", r"\b(?:crash(?:es|ed)? (?:into|through) (?:a |the )?(?:store|building|school|business|restaurant|Hobby Lobby)|(?:multiple|\d+|three|four|five|six|several) (?:people |persons |bystanders )?(?:injured|hospitalized|killed)|(?:crash|fire|collision|explosion)\b.{0,65}\b(?:hospitalized|multiple injuries|fatalities|several injured)|(?:massive|major|widespread) (?:fire|outage|power outage|flood|crash)|building collapse|derailment)\b"),
    (3, "Roads & infrastructure", r"\b(?:(?:I-25|I-70|interstate|highway|airport)\b.{0,55}\b(?:closed|shutdown|shut down|closure|major disruption)|(?:major|widespread) (?:water|power|transit|internet) (?:outage|disruption)|bridge collapse)\b"),
    (2, "State & community", r"\b(?:governor signs|state legislature (?:passes|approves)|Colorado (?:lawmakers|legislature) (?:pass|approve)|new state law|major infrastructure (?:project|funding)|school district \b.{0,40}\b(?:closes schools|emergency closure))\b"),
]
def significance(title, description=""):
    combined = title + " " + description
    if not LOCATION.search(combined) or EXCLUDE.search(title):
        return None
    for rank, label, pattern in LEVELS:
        if re.search(pattern, title, re.I):
            return rank, label
    return None

def parse(raw, now, direct_source=None):
    rows = []
    for item in ET.fromstring(raw).findall("./channel/item"):
        tag = item.find("source")
        host = urllib.parse.urlsplit(tag.get("url", "")).hostname if tag is not None else ""
        source = direct_source or next((name for domain,name in SOURCES.items() if host and (host == domain or host.endswith("."+domain))),None)
        if not source:
            continue
        title = html.unescape(item.findtext("title","")).strip()
        if tag is not None: title = title.removesuffix(" - "+(tag.text or "")).strip()
        description = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", item.findtext("description",""))).split())
        link = item.findtext("link","").strip()
        if not title or len(title)>200 or urllib.parse.urlsplit(link).scheme!="https":
            continue
        marker = significance(title, description)
        try:
            stamp = email.utils.parsedate_to_datetime(item.findtext("pubDate","")).astimezone(dt.timezone.utc)
        except (ValueError,TypeError,OverflowError,AttributeError):
            continue
        if not marker or not -dt.timedelta(hours=1)<=now-stamp<=dt.timedelta(days=3):
            continue
        rank,label=marker
        # Google News descriptions usually repeat the headline. Don't invent a summary.
        rows.append(dict(title=title,source=source,published=stamp.isoformat(),url=link,rank=rank,kind=label,summary=(" ".join(description.split()[:25]) if direct_source and len(words(description)-words(title))>=5 else "")))
    return rows

def fetch(query, now):
    sites = " OR ".join("site:"+domain for domain in SOURCES)
    q=f"({query}) ({sites}) when:3d"
    url="https://news.google.com/rss/search?"+urllib.parse.urlencode(dict(q=q,hl="en-US",gl="US",ceid="US:en"))
    req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 (DailyBriefing)"})
    with urllib.request.urlopen(req,timeout=12) as response:
        return parse(response.read(1_500_000),now)

def direct(now):
    req=urllib.request.Request("https://www.denver7.com/news/local-news.rss",headers={"User-Agent":"DailyBriefing/1.0"})
    with urllib.request.urlopen(req,timeout=12) as response:
        return parse(response.read(1_500_000),now,"Denver7")

def words(title):
    return set(re.findall(r"[a-z0-9]{4,}",title.lower()))-{"colorado","denver","after","from","with","says","news","people","report","reports"}
def same(a,b):
    if a["url"]==b["url"]: return True
    # Don't show a second card for the reviewed crash.
    if all(re.search(r"\b(?:hobby lobby|wheat ridge.*store|store.*wheat ridge)\b",r["title"],re.I) for r in (a,b)) and all(re.search(r"\b(?:crash|crashes|crashed|driver)\b",r["title"],re.I) for r in (a,b)): return True
    x,y=words(a["title"]),words(b["title"])
    return len(x&y)>=3 and len(x&y)/max(1,min(len(x),len(y)))>=.65

def select(rows, now, limit=3):
    good=[]
    for r in rows:
        try:
            stamp=dt.datetime.fromisoformat(r["published"].replace("Z","+00:00"))
            if -dt.timedelta(hours=1)<=now-stamp<=dt.timedelta(days=3) and r["rank"]>=2 and r["url"].startswith("https://"): good.append(r)
        except (KeyError,TypeError,ValueError): continue
    out=[]
    for r in sorted(good,key=lambda r:(r["rank"],r["published"]),reverse=True):
        if not any(same(r,x) for x in out):out.append(r)
    return out[:limit]

def collect(now, previous):
    queries=[
        '("Colorado Springs" OR "El Paso County" OR Pueblo) (crash OR evacuation OR closure OR wildfire OR emergency OR outage)',
        '(Denver OR "Wheat Ridge" OR Aurora OR Boulder OR "Front Range") (crash OR evacuation OR closure OR wildfire OR emergency OR outage)',
        'Colorado (wildfire OR evacuation OR "state law" OR "governor signs" OR "major outage" OR "highway closed")']
    rows=[]; successes=0
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        for f in [pool.submit(fetch,q,now) for q in queries]+[pool.submit(direct,now)]:
            try: rows.extend(f.result());successes+=1
            except Exception as exc:print("Colorado local news source unavailable:",type(exc).__name__)
    return select(rows+previous,now), "collected" if successes else "retained"
