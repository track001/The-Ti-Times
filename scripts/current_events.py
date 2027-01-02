"""Collect a small, dated, non-speculative world news briefing."""
import concurrent.futures
if __package__:
    from .local_news import collect as collect_local_news
else:
    from local_news import collect as collect_local_news
import datetime as dt
import email.utils
import html
import json
import pathlib
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

DEST = pathlib.Path(__file__).resolve().parent.parent / "public/data/current-events.json"
SOURCES = {"apnews.com": "Associated Press", "reuters.com": "Reuters",
           "bbc.com": "BBC", "bbc.co.uk": "BBC", "news.un.org": "UN News", "wsj.com": "The Wall Street Journal", "cbsnews.com": "CBS News"}
SITES = " OR ".join("site:" + domain for domain in SOURCES)
LANES = {
    "Middle East & Gulf": '(Iran OR Jordan OR "Middle East" OR Gulf OR Yemen OR Lebanon OR Iraq OR Syria OR Gaza OR Israel OR Hormuz)',
    "Europe": '(Ukraine OR Russia OR Europe OR NATO OR Britain OR "United Kingdom" OR UK)',
    "Africa": '(Sudan OR Congo OR Africa OR Somalia OR Ethiopia OR Sahel OR Mozambique)',
    "Asia & Pacific": '(Asia OR Taiwan OR Philippines OR Japan OR Myanmar OR Afghanistan OR Pakistan OR Bangladesh OR Indonesia)',
    "United States": '"United States" OR "U.S." OR Congress OR "White House"',
    "Americas": '(Americas OR Caribbean OR Cuba OR Cuban OR Havana OR Haiti OR Venezuela OR Colombia OR Mexico OR Brazil OR Canada)',
}
EVENTS = '(ceasefire OR "peace talks" OR "aid access" OR "religious communities" OR "places of worship" OR "civilian protection" OR humanitarian OR famine OR hunger OR displacement OR earthquake OR flooding OR evacuation OR disaster OR strike OR strikes OR "military action" OR "military targets" OR "air strikes" OR "regional tensions" OR sanctions OR "security alert" OR nuclear OR sovereignty OR cyberattack OR "data breach" OR diplomats OR "diplomatic ties" OR "export controls")'
US_EVENTS = '(Congress OR Senate OR "House of Representatives" OR "Supreme Court" OR legislation OR budget OR "federal policy" OR "government funding" OR "trade policy" OR election OR tariffs OR "veto override" OR "AI chips" OR semiconductors OR "export controls")'
EXCLUDE = re.compile(r"\b(opinion|editorial|podcast|explainer|quiz|live blog|rumou?r|world war (?:iii|3|three)|ww3|what if|could spark|could trigger|military base|air base|airbase|troop locations?|troop movements?|deployment|coordinates|weapon model|gunman|shooter|shooting|massacre|mass shooting|bombing attack|terror attack)\b", re.I)
SENSITIVE = re.compile(r"\b(?:\d+|dozens?|hundreds?|thousands?)\s+(?:people\s+)?(?:killed|dead|injured|wounded|casualties|victims)\b|\b(?:killed|injured|wounded|slain)\s+(?:at least\s+)?\d+\b", re.I)
CLASSES = [
    ("diplomacy", re.compile(r"\b(ceasefires?|peace talks|truce|negotiations|peace agreement|de.escalation|diplomacy)\b", re.I), "A diplomatic development is being reported; agreements and announced pauses are not guarantees of lasting peace."),
    ("humanitarian", re.compile(r"\b(humanitarian|famine|hunger|aid access|refugees?|displacement|food crisis|aid crisis)\b", re.I), "A civilian or humanitarian concern is being reported. Open the source for the latest information on needs and relief efforts."),
    ("disaster", re.compile(r"\b(earthquake|floods?|flooding|evacuations?|cyclone|typhoon|wildfire|disaster)\b", re.I), "A significant emergency is being reported; local authorities and relief agencies are the appropriate sources for safety guidance."),
    ("security", re.compile(r"\b(strikes?|military (?:action|targets)|conflict|clashes|military tensions|regional tensions|security alert|sanctions|interceptions?|shipping disruptions?)\b", re.I), "A regional security development is being reported. Its implications for any particular person are not established."),
]

# Search by consequential developments, independently of the geographic lanes.
FOCUS_LANES = {
    "Africa": '(Africa OR Mozambique OR Sudan OR Nigeria OR Congo OR Somalia OR Ethiopia) ("religious communities" OR "places of worship" OR "civilian protection" OR "humanitarian emergency")',
    "Asia & Pacific": '(Taiwan OR China OR Singapore OR Japan OR Philippines) (sovereignty OR "one China" OR "export controls" OR "chip smuggling" OR "military tensions")',
    "United States": '(Congress OR Senate OR House OR president) ("AI chips" OR semiconductor OR "export controls" OR "national security" OR legislation)',
    "Middle East & Gulf": '(Iran OR IAEA OR Israel OR Gulf) (nuclear OR uranium OR sanctions OR negotiations)',
    "Americas": '(Cuba OR Caribbean OR Venezuela OR Americas) (strike OR diplomats OR embassy OR "diplomatic ties" OR sanctions)',
    "Europe": '(Britain OR "United Kingdom" OR Europe OR NATO OR telecom OR Vodafone) (cyberattack OR "data breach" OR hackers OR diplomatic OR sanctions)',
}
TOPICS = [
    ("civilian protection", r"\b(?:confirms?|confirmed)\b.*\b(?:attacks?|violence)\b.*\b(?:religious communities|places of worship|civilians)\b|\b(?:attacks?|violence)\b.*\b(?:religious communities|places of worship|civilians)\b.*\bconfirmed\b", "humanitarian"),
    ("diplomatic rupture", r"\b(diplomat\w*|diplomatic ties|diplomatic relations|embassy|embassies)\b.*\b(expel\w*|withdraw\w*|cut\w*|sever\w*|break\w*|recall\w*)\b|\b(expel\w*|withdraw\w*|cut\w*|sever\w*|break\w*|recall\w*)\b.*\b(diplomat\w*|embassy|embassies)\b", "diplomacy"),
    ("sovereignty", r"\b(taiwan|territorial sovereignty|one china|territorial dispute)\b.*\b(china|sovereignty|policy|claims?|territory)\b|\bchina\b.*\btaiwan\b", "diplomacy"),
    ("chip enforcement", r"\b(chip|chips|semiconductor|nvidia|megaspeed)\b.*\b(charg\w*|smuggl\w*|prosecut\w*|investigat\w*)\b|\b(charg\w*|smuggl\w*|prosecut\w*)\b.*\b(chip|chips|nvidia|megaspeed)\b", "policy"),
    ("technology policy", r"\b(ai chips?|chip exports?|export controls?|semiconductors?|chip bill)\b", "policy"),
    ("nuclear policy", r"\b(nuclear (?:program\w*|activit\w*|work|talks|deal|inspect\w*)|uranium|iaea)\b", "security"),
    ("cybersecurity", r"\b(cyberattacks?|cyber attacks?|data breaches?|hackers?|ransomware|cyber incident)\b", "cyber"),
    ("major policy decision", r"\b(congress|senate|house|parliament)\b.*\b(passes|approves|votes|rejects|adopts|blocks)\b", "policy"),
    ("sanctions", r"\b(sanctions|trade embargo|export ban)\b", "policy"),
    ("military escalation", r"\b(military strikes?|air strikes?|airstrikes?|military action|invasion|armed conflict|missile strikes?)\b", "security"),
]
def topic(title):
    return next(((name, kind) for name, pattern, kind in TOPICS if re.search(pattern, title, re.I)), (None, None))

def classify(title, region=None):
    focus, kind = topic(title)
    if focus:
        return kind, ""

    if region == 'United States' and re.search(r'\b(congress|senate|house|supreme court|legislation|budget|funding|federal|tariffs?|election|veto|lawmakers|administration)\b', title, re.I):
        return 'policy', 'A United States policy or government development is being reported. The source distinguishes proposals, votes, and enacted changes.'
    for kind, pattern, summary in CLASSES:
        if pattern.search(title):
            return kind, summary
    return None

def publisher(url):
    host = urllib.parse.urlsplit(url).hostname or ""
    return next((name for domain, name in SOURCES.items() if host == domain or host.endswith("." + domain)), None)

def parse_feed(raw, region, now, direct_source=None):
    rows = []
    for item in ET.fromstring(raw).findall("./channel/item"):
        name = item.find("source")
        source = direct_source or (publisher(name.attrib.get("url", "")) if name is not None else None)
        if not source:
            continue
        title = html.unescape(item.findtext("title", "")).strip()
        if name is not None and name.text and title.endswith(" - " + name.text):
            title = title[:-(len(name.text) + 3)].strip()
        link = item.findtext("link", "").strip()
        if not title or len(title) > 185 or EXCLUDE.search(title) or SENSITIVE.search(title) or urllib.parse.urlsplit(link).scheme != "https":
            continue
        classification = classify(title, region)
        if not classification:
            continue
        try:
            date = email.utils.parsedate_to_datetime(item.findtext("pubDate", "")).astimezone(dt.timezone.utc)
        except (ValueError, TypeError, OverflowError):
            continue
        if not dt.timedelta(hours=-1) <= now - date <= dt.timedelta(days=4):
            continue
        kind, _ = classification
        civilian_protection = topic(title)[0] == "civilian protection"
        if civilian_protection and re.search(r"\b(?:behead\w*|kidnap\w*|abduct\w*|gunmen|hostages?|slaughter\w*|kill\w*|injur\w*)\b", title, re.I):
            continue
        description = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", item.findtext("description", ""))).split())
        novel = tokens(description) - tokens(title) - tokens(source)
        if len(description.split()) < 8 or len(novel) < 5 or EXCLUDE.search(description) or SENSITIVE.search(description) or re.search(r"subscribe|cookie policy|read more|all rights reserved", description, re.I):
            description = ""
        words = [] if civilian_protection else description.split()
        summary = " ".join(words[:100]) + ("…" if len(words) > 100 else "")
        rows.append({"region": region, "kind": kind, "title": title, "summary": summary,
                     "source": source, "published": date.isoformat(), "url": link})
    return rows

def collect_lane(region, query, now, focus=False):
    q = f"({query}) {'' if focus else US_EVENTS if region == 'United States' else EVENTS} ({SITES}) when:4d"
    u = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": q, "hl": "en-US", "gl": "US", "ceid": "US:en"})
    req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 (compatible; DailyBriefing/1.0)"})
    with urllib.request.urlopen(req, timeout=20) as response:
        return parse_feed(response.read(2_000_000), region, now)

# Direct public feeds give real descriptions instead of discovery snippets.
DIRECT_FEEDS = {
    "Middle East & Gulf": "https://feeds.bbci.co.uk/news/world/middle_east/rss.xml",
    "Europe": "https://feeds.bbci.co.uk/news/world/europe/rss.xml",
    "Africa": "https://feeds.bbci.co.uk/news/world/africa/rss.xml",
    "Asia & Pacific": "https://feeds.bbci.co.uk/news/world/asia/rss.xml",
    "United States": "https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml",
    "Americas": "https://feeds.bbci.co.uk/news/world/latin_america/rss.xml",
}

def collect_direct(region, url, now):
    req = urllib.request.Request(url, headers={"User-Agent": "DailyBriefing/1.0"})
    with urllib.request.urlopen(req, timeout=12) as response:
        return parse_feed(response.read(2_000_000), region, now, direct_source="BBC")

def tokens(title):
    return set(re.findall(r"[a-z]{4,}", title.lower())) - {"says", "with", "from", "after", "over", "that", "this", "amid", "have", "about"}

MAX_STORIES = 8
BREAKING = re.compile(r"\b(strikes?|military (?:action|targets)|ceasefire|earthquake|evacuation|invasion)\b", re.I)

def select(rows):
    if not rows:
        return []
    selected = []
    def stamp(row):
        return dt.datetime.fromisoformat(row["published"].replace("Z", "+00:00"))
    latest = max(map(stamp, rows))
    def focus(row):
        return topic(row["title"])[0]
    def score(row):
        age = latest - stamp(row)
        fresh = age <= dt.timedelta(hours=24)
        significant = focus(row) or (row["kind"] in ("security", "disaster", "diplomacy") and BREAKING.search(row["title"]))
        # Retain verified context for an active story, but newer developments win.
        return (bool(significant and age <= dt.timedelta(hours=48)),
                bool(row.get("editorial") and age <= dt.timedelta(hours=48)), fresh,
                stamp(row), bool(row.get("summary")))
    ranked = sorted(rows, key=score, reverse=True)
    def duplicate(row, old):
        a, b = tokens(row["title"]), tokens(old["title"])
        if row["url"] == old["url"]:
            return True
        if focus(row) and focus(old) and focus(row) != focus(old):
            return False
        return len(a & b) / max(1, len(a | b)) >= .5
    for row in ranked:
        # Allow multiple distinct high-impact developments in the same region,
        # but do not let ordinary local headlines fill the global briefing.
        regional = [old for old in selected if row["region"] == old["region"]]
        if any(duplicate(row, old) for old in selected):
            continue
        if regional and (not focus(row) or len(regional) >= 3):
            continue
        if focus(row) and any(focus(row) == focus(old) and old["region"] == row["region"]
                              and len(set(anchors(row["title"])) & set(anchors(old["title"]))) >= 2 for old in regional):
            continue
        selected.append(row)
        if len(selected) == MAX_STORIES:
            break
    return selected

VOICE = re.compile(r"\b(?:foreign ministry|minister|lawmakers?|senators?|secretary|spokes(?:person|man|woman)|officials?|president|governor|congress|administration|white house|government|military|ministry|diplomat|envoy|commission|embassy|beijing|washington|kremlin|UN|NATO)\b",re.I)
SOCIAL = re.compile(r"\b(?:social media|online backlash|viral|trending|hashtag|on TikTok|on Instagram|on Bluesky|on X|online reaction)\b",re.I)
US = re.compile(r"\b(?:US|U\.S\.|American|White House|Pentagon|State Department|Congress|Senate|Washington)\b")
ACTION = re.compile(r"\b(?:say[s]?|said|warn\w*|vow\w*|criticis\w*|criticiz\w*|urge\w*|condemn\w*|defend\w*|demand\w*|call\w*|reject\w*|support\w*|respond\w*|agree\w*|back[s]?|order\w*|approve\w*|oppose\w*|pledge\w*|insist\w*|denie\w*|accuse\w*|threaten\w*|announce\w*)\b",re.I)
COMMON = set("officials after talks before against amid former latest report attacks strikes attack government president minister during news last first plan will more other their they into over under killed congress passes warns could country people from what this dead city told after ahead peace world security".split())
def anchors(title):
    return [w for w in dict.fromkeys(re.findall(r"[a-z]{4,}", title.lower())) if w not in COMMON]

def responses(story, now, candidates):
    topic = anchors(story['title'])
    if len(topic)<2:return []
    matches=[]
    def add(title,link,source,published):
        common=set(anchors(title)).intersection(topic)
        if len(common)<2 or link==story['url'] or title==story['title'] or not link.startswith('https://'):return
        if SENSITIVE.search(title) or EXCLUDE.search(title) or len(title)>170:return
        if SOCIAL.search(title): tag='Online discussion'
        elif VOICE.search(title) and ACTION.search(title):tag='U.S. response' if US.search(title) and re.search(r'^(?:US |U\.S\. |White House|Pentagon|State Department|Congress|Senate|Washington)',title) else 'Reported position'
        else:return
        matches.append((len(common),dict(label=tag,title=title,url=link,source=source,published=published)))
    for row in candidates:add(row['title'],row['url'],row['source'],row['published'])
    for angle in ['(minister OR president OR Senator OR "White House" OR officials)', '("social media" OR viral OR "online backlash" OR TikTok)']:
        q=' '.join(topic[:3])+f' {angle} ({SITES}) when:4d'
        url='https://news.google.com/rss/search?'+urllib.parse.urlencode(dict(q=q,hl='en-US',gl='US',ceid='US:en'))
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (DailyBriefing)'}),timeout=6) as resp:
                entries=ET.fromstring(resp.read(1000000)).findall('./channel/item')
            for entry in entries:
                publisher_tag=entry.find('source')
                if publisher_tag is None:continue
                source=publisher(publisher_tag.get('url',''))
                if not source:continue
                published=email.utils.parsedate_to_datetime(entry.findtext('pubDate')).astimezone(dt.timezone.utc)
                if not -dt.timedelta(hours=1)<=now-published<=dt.timedelta(days=4):continue
                title=html.unescape(entry.findtext('title','')).removesuffix(' - '+(publisher_tag.text or '')).strip()
                add(title,entry.findtext('link',''),source,published.isoformat())
        except Exception:continue
    out=[]
    for _,m in sorted(matches,key=lambda x:x[0],reverse=True):
        if not any(m['label']==old['label'] or m['url']==old['url'] for old in out):out.append(m)
    return out[:3]

def story_history(rows, now):
    """Keep previous verified reports for ongoing threads, not private user history."""
    by_url = {}
    for row in rows:
        try:
            when = dt.datetime.fromisoformat(row["published"].replace("Z", "+00:00"))
            if not -dt.timedelta(hours=1) <= now-when <= dt.timedelta(days=14):
                continue
            if not row["url"].startswith("https://") or not row.get("title") or not row.get("source"):
                continue
            if EXCLUDE.search(row["title"]) or SENSITIVE.search(row["title"]):
                continue
            item = {k: row.get(k,"") for k in ("region","kind","title","summary","source","published","url")}
            if item["url"] not in by_url or item["summary"] and not by_url[item["url"]]["summary"]:
                by_url[item["url"]] = item
        except (KeyError, TypeError, ValueError):
            continue
    return sorted(by_url.values(), key=lambda r:r["published"], reverse=True)[:120]


# Source-checked additions expire on the same schedule as collected stories.
def reviewed_reports(now):
    path = pathlib.Path(__file__).with_name("current_events_reviewed.json")
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {"stories": [], "history": []}
    def recent(rows, days):
        out = []
        for row in rows:
            try:
                published = dt.datetime.fromisoformat(row["published"])
                if -dt.timedelta(hours=1) <= now - published <= dt.timedelta(days=days) and publisher(row["url"]) and row.get("title") and row.get("summary"):
                    out.append(row)
            except (KeyError, TypeError, ValueError):
                continue
        return out
    return {"stories": recent(data.get("stories", []), 4), "history": recent(data.get("history", []), 14)}


def main():
    now = dt.datetime.now(dt.timezone.utc)
    candidates = []
    try:
        previous = json.loads(DEST.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        previous = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
        jobs = {pool.submit(collect_lane, region, query, now): region for region, query in LANES.items()}
        jobs.update({pool.submit(collect_lane, region, query, now, True): region for region, query in FOCUS_LANES.items()})
        jobs.update({pool.submit(collect_direct, region, url, now): region for region, url in DIRECT_FEEDS.items()})
        for job in concurrent.futures.as_completed(jobs):
            try:
                candidates.extend(job.result())
            except Exception as exc:
                print(f"{jobs[job]}: collection unavailable ({type(exc).__name__})")
    # Keep recent previously collected items if a source query is temporarily unavailable.
    if candidates:
        recent = []
        for row in previous.get("stories", []):
            try:
                if dt.timedelta(hours=-1) <= now - dt.datetime.fromisoformat(row["published"].replace("Z", "+00:00")) <= dt.timedelta(days=4):
                    # Strip the old editorial placeholder, which was never a source summary.
                    previous_class = classify(row.get("title", ""), row.get("region"))
                    if previous_class and previous_class[1] and row.get("summary") == previous_class[1]:
                        row = dict(row, summary="")
                    recent.append(row)
            except (KeyError, ValueError, TypeError):
                continue
        # Freshly retrieved copies of the same article come first; no duplicates.
        # Match the same publisher and headline before ranking discards the direct RSS copy.
        rows = candidates + recent
        def identity(row):
            return (row["source"], re.sub(r"\W+", " ", row["title"].casefold()).strip())
        descriptions = {}
        for row in rows:
            if row.get("summary") and not row.get("editorial"):
                key = identity(row)
                if len(row["summary"]) > len(descriptions.get(key, "")):
                    descriptions[key] = row["summary"]
        for row in rows:
            if not row.get("summary") and identity(row) in descriptions:
                row["summary"] = descriptions[identity(row)]
        stories = select(rows)
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as workers:
            for row, replies in zip(stories,workers.map(lambda row:responses(row,now,candidates),stories)):
                row["responses"]=list({x["url"]: x for x in (row.get("responses", []) + replies)}.values())[:3]
        result = {"status": "collected", "updated": now.isoformat(), "stories": stories}
    else:
        result = {"status": "retained", "updated": previous.get("updated"), "stories": previous.get("stories", [])[:MAX_STORIES]}
    review = reviewed_reports(now)
    if review["stories"]:
        result["stories"] = select(review["stories"] + result["stories"])
    result["history"] = story_history(result["stories"] + previous.get("stories", []) + previous.get("history", []) + review["history"], now)
    try:
        result["localStories"], result["localStatus"] = collect_local_news(now, previous.get("localStories", []))
        result["localCheckedAt"] = now.isoformat()
    except Exception as exc:
        print("Local news unavailable:", type(exc).__name__)
        result["localStories"] = previous.get("localStories", [])
        result["localStatus"] = "retained"
    if __package__:
        from .inline_reading import enrich
    else:
        from inline_reading import enrich
    if candidates:
        enrich([result["stories"], result.get("localStories") or []], limit=12)
    result["attemptedAt"] = now.isoformat()
    DEST.parent.mkdir(parents=True, exist_ok=True)
    temp = DEST.with_suffix(".tmp")
    temp.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temp.replace(DEST)
    print(f"Current Events: {len(result['stories'])} stories ({result['status']})")

if __name__ == "__main__":
    main()


