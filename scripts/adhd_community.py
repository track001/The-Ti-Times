"""Collect a few practical, public r/ADHD discussion titles from its RSS feed.
No comments, usernames, user data or medical instructions are collected.
If Reddit denies access, keep a recent cache or let the UI show its labelled archive.
"""
import datetime as dt
import json
import pathlib
import re
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

OUTPUT = pathlib.Path(__file__).resolve().parents[1] / "public/data/adhd-community.json"
FEED = "https://www.reddit.com/r/ADHD/top/.rss?t=week"
NS = {"a": "http://www.w3.org/2005/Atom"}
TOPICS = [
    ("Impulse spending", r"\b(impulse (buying|spending|shopping)|overspend\w*|shopping urge|spending habit|buying stuff|wishlist|budget\w*)\b"),
    ("Daily routines", r"\b(task initiation|start\w* (a )?task|chores|laundry|cleaning|routine\w*|habit\w*|body doubling)\b"),
    ("Time and focus", r"\b(time management|time blindness|procrastinat\w*|focus\w*|working memory|executive function\w*)\b"),
    ("Communication", r"\b(communication|relationships?|listening|emotional regulation)\b"),
]
PRACTICAL = re.compile(r"\b(tips?|strateg\w*|helps?|helped|how|what works|manage\w*|system\w*|success|ideas?|advice|trick\w*)\b", re.I)
EXCLUDE = re.compile(r"\b(suicid\w*|self.harm|kill myself|abuse|overdose|dose|dosage|medicat\w*|diagnos\w*|adderall|ritalin|vyvanse|elvanse|stimulant\w*|drug\w*|withdrawal|manic|mania|crisis|trauma|hate myself|sex|nsfw|discount|deal|affiliate|promotion)\b", re.I)

def match_topic(title):
    if len(title) < 5 or len(title) > 220 or EXCLUDE.search(title) or not PRACTICAL.search(title):
        return None
    if re.search(r"\bocd\b", title, re.I) and re.search(r"\b(routine\w*|task\w*|perfectionism|planning|organizing|chores|time management|focus\w*|communication)\b", title, re.I):
        return "ADHD & OCD"
    for topic, pattern in TOPICS:
        if re.search(pattern, title, re.I):
            return topic
    return None

def valid_url(url):
    try:
        parsed = urllib.parse.urlsplit(url)
        return parsed.scheme == "https" and parsed.hostname in {"reddit.com", "www.reddit.com", "old.reddit.com"} and not parsed.username and not parsed.password and re.match(r"^/r/adhd/comments/[a-z0-9]+/", parsed.path, re.I) is not None
    except ValueError:
        return False

def fresh_stamp(value, now):
    try:
        posted = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
        if posted.tzinfo is None:
            return False
        return -dt.timedelta(days=1) <= now - posted <= dt.timedelta(days=14)
    except (ValueError, TypeError, AttributeError):
        return False

def parse_atom(body, now):
    root = ET.fromstring(body)
    result = []
    seen = set()
    for entry in root.findall("a:entry", NS):
        title = " ".join((entry.findtext("a:title", "", NS) or "").split())
        topic = match_topic(title)
        if not topic:
            continue
        link = next((x.get("href", "") for x in entry.findall("a:link", NS) if x.get("rel", "alternate") == "alternate"), "")
        published = entry.findtext("a:published", "", NS) or entry.findtext("a:updated", "", NS)
        if not valid_url(link) or not fresh_stamp(published, now):
            continue
        split = urllib.parse.urlsplit(link)
        url = urllib.parse.urlunsplit(("https", "www.reddit.com", split.path, "", ""))
        ident = split.path.lower().split("/")[4]
        if ident in seen:
            continue
        seen.add(ident)
        result.append({"title": title, "url": url, "published": published, "topic": topic, "summary": "Readers share personal experiences and everyday approaches. Consider which ideas fit your own circumstances."})
        if len(result) >= 12:
            break
    return result

def collect(now=None):
    now = now or dt.datetime.now(dt.timezone.utc)
    try:
        request = urllib.request.Request(FEED, headers={"User-Agent": "TiTimes/1.0 (public RSS reader)", "Accept": "application/atom+xml, application/xml"})
        with urllib.request.urlopen(request, timeout=12) as response:
            body = response.read(2_000_001)
            if len(body) > 2_000_000:
                raise ValueError("RSS response too large")
        posts = parse_atom(body, now)
        status = "ok" if posts else "no-matches"
    except (OSError, ValueError, ET.ParseError) as exc:
        print(f"Community feed unavailable: {type(exc).__name__}")
        posts, status = [], "unavailable"
        try:
            prior = json.loads(OUTPUT.read_text(encoding="utf-8"))
            posts = [p for p in prior.get("posts", []) if isinstance(p, dict) and valid_url(p.get("url", "")) and match_topic(p.get("title", "")) and fresh_stamp(p.get("published", ""), now)][:12]
            if posts:
                status = "cached"
        except (OSError, ValueError, TypeError, AttributeError):
            pass
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps({"generatedAt": now.isoformat(), "status": status, "posts": posts}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"ADHD community: {status}; {len(posts)} practical discussions")

if __name__ == "__main__":
    collect()
