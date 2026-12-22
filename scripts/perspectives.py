"""Collect recent independent reading for the public edition. No reader data."""
import json
import re
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from html import unescape
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler

DATA = Path(__file__).resolve().parents[1] / "public/data"
FEEDS = {
    "One Useful Thing": "https://www.oneusefulthing.org/feed",
    "Noahpinion": "https://www.noahpinion.blog/feed",
    "Platformer": "https://www.platformer.news/rss/",
    "Simon Willison’s Weblog": "https://simonwillison.net/atom/everything/",
    "Schneier on Security": "https://www.schneier.com/feed/atom/",
    "KrebsOnSecurity": "https://krebsonsecurity.com/feed/",
    "Liberty Street Economics": "https://libertystreeteconomics.newyorkfed.org/feed/",
    "Construction Physics": "https://www.construction-physics.com/feed",
    "Speedcuber’s Digest": "https://www.speedcubersdigest.com/feed",
    "Lichess Blog": "https://lichess.org/@/Lichess/blog.atom",
    "Chess.com Articles": "https://www.chess.com/rss/articles",
    "Game File": "https://www.gamefile.news/feed",
    "Blood in the Machine": "https://www.bloodinthemachine.com/feed",
    "John D. Cook": "https://www.johndcook.com/blog/feed/",
    "Jane Street Tech Blog": "https://blog.janestreet.com/feed.xml",
    "The Algorithmic Bridge": "https://www.thealgorithmicbridge.com/feed",
    "Interconnects": "https://www.interconnects.ai/feed",
    "The Planetary Society": "https://www.planetary.org/rss/articles",
    "Slow Boring": "https://www.slowboring.com/feed",
    "The Climbing Doctor": "https://theclimbingdoctor.com/feed/",
    "BIG": "https://www.thebignewsletter.com/feed",
    "Chipstrat": "https://newsletter.chipstrat.com/feed",
    "Training for Climbing": "https://trainingforclimbing.com/feed/",
    "Techdirt": "https://www.techdirt.com/feed/",
    "App Economy Insights": "https://www.appeconomyinsights.com/feed",
    "Big Technology": "https://www.bigtechnology.com/feed",
}
LIMIT = 4_000_000
WINDOW = timedelta(days=30)


def domain(url):
    parsed = urlsplit(url)
    if parsed.scheme == "https" and parsed.netloc == parsed.hostname:
        return parsed.hostname.removeprefix("www.")
    return None


class LocalRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if domain(newurl) != domain(req.full_url):
            raise ValueError("off-site redirect")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def download(url):
    req = Request(url, headers={"User-Agent": "TimesReading/1.0 (RSS reader)"})
    with build_opener(LocalRedirect()).open(req, timeout=9) as response:
        return response.read(LIMIT + 1)


def plain(value):
    value = re.sub(r"<[^>]*>", " ", unescape(value))
    return " ".join(value.split())


def timestamp(value):
    try:
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        dt = parsedate_to_datetime(value)
    if not dt.tzinfo:
        raise ValueError("missing offset")
    return dt.astimezone(timezone.utc)


def parse(name, raw, now):
    if len(raw) > LIMIT or b"\x00" in raw or re.search(br"<!DOCTYPE|<!ENTITY", raw, re.I):
        raise ValueError("unsupported XML")
    root = ET.fromstring(raw)
    for node in root.iter():
        node.tag = node.tag.split("}")[-1]
    posts = []
    for item in (root.findall("./channel/item") or root.findall("entry"))[:50]:
        try:
            date = timestamp(item.findtext("pubDate") or item.findtext("published") or item.findtext("updated") or "")
            url = next((n.get("href") or n.text or "" for n in item.findall("link")
                        if n.get("rel", "alternate") == "alternate"), "").strip()
            if not timedelta() <= now - date <= WINDOW or domain(url) != domain(FEEDS[name]):
                continue
            if not urlsplit(url).path.strip("/") or re.search(r"[\s\\]", url):
                continue
            title = re.sub(r"^[^\w\"“‘(]+ ", "", plain(item.findtext("title") or ""))
            if not title or re.search(
                r"^(Quoting |Reading List|Latest open artifacts|WCC \d{4} Round|\[AINews\])"
                r"|\s\d+\.\d+(\.\d+|[ab]\d+)?$|round[- ]?up:|top articles of", title, re.I
            ):
                continue
            author = plain(item.findtext("creator") or item.findtext("author/name") or "")
            summary = plain(item.findtext("description") or item.findtext("summary") or "")
            posts.append(dict(source=name, title=title[:240], url=url.split("#")[0],
                              author=author[:80] if "@" not in author else "",
                              published=date.isoformat(), intro=summary[:320],
                              subtitle=summary if 0 < len(summary) <= 175 and summary != title
                              and not re.search(r"https?://|@|subscribe|read more|\.\.\.|…", summary, re.I) else ""))
        except (TypeError, ValueError, OverflowError):
            continue
    return posts


# A specific shared subject must be explicit in both headlines or opening text.
TOPICS = {
    "AI agents": r"ai agents?|agentic|agent[- ](?:mediated|generated|harness|written)|coding agents?|agent[- ]mode",
    "AI in games": r"fortnite ai|ai (?:in|for) (?:video )?games|ai[- ]generated (?:skins|game assets)",
    "AI coding tools": r"vibe[ -]coding|coding agents?|claude code|codex|ai coding|ai[- ]assisted coding",
    "Model evaluation": r"benchmarks?|model evals?|model evaluation|evaluating (?:llms|models)",
    "AI inference": r"inference|vllm",
    "Data centers": r"data cent(?:er|re)s?",
    "AI hardware": r"ai chips?|gpus?|ai accelerators?|ai hardware",
    "Memory chips": r"dram|hbm|memory chips?|micron technology",
    "Ransomware": r"ransomware",
    "Lunar exploration": r"artemis|moon landing|lunar",
    "NASA funding": r"nasa.{0,24}(?:budget|funding|cuts)|budget.{0,24}nasa",
    "Consumer prices": r"cpi|consumer price[s]?|core inflation|price inflation",
    "Interest rates": r"interest rates?|rate cuts?|rate hikes?|federal funds rate",
    "Route setting": r"route[ -]?sett(?:ing|ers?)",
    "Climbing injuries": r"finger injur(?:y|ies)|pulley injuries|climbing injuries",
    "Finger training": r"finger (?:training|strength)|hangboard(?:ing)?",
    "Olympic climbing": r"climbing.{0,50}(?:olympic|la28)|(?:la28|olympic).{0,50}climbing",
    "Chess ratings": r"(?:chess|fide|elo).{0,30}rating|rating.{0,30}(?:chess|fide|elo)",
    "Chess endgames": r"endgames?",
    "World Chess Championship": r"world chess championship|world championship match",
    "Blindfolded cubing": r"3bld|multibld|blindfolded solving",
}
ENTITIES = ("OpenAI", "Anthropic", "Nvidia", "Claude", "ChatGPT", "Gemini", "Qwen", "DeepSeek",
                "Starliner", "SpaceX", "Fortnite", "Roblox", "VMware", "Barracuda", "Carlsen",
                "Gukesh", "Sindarov", "Nakamura", "Praggnanandhaa", "Yiheng Wang", "Max Park")
for subject in ENTITIES:
    TOPICS[subject] = re.escape(subject) + (r"\d*" if subject == "Qwen" else "")
RULES = {key: re.compile(r"\b(?:" + pattern + r")\b", re.I) for key, pattern in TOPICS.items()}


def features(title, intro):
    return {key: 2 if rule.search(title) else 1 for key, rule in RULES.items()
            if rule.search(title) or rule.search(intro)}


def key(value):
    return " ".join(re.findall(r"\w+", value.casefold()))


def match(story, posts):
    title = story.get("title") or ""
    topics = features(title, (story.get("summary") or story.get("description") or "")[:320])
    url = story.get("url", "")
    candidates = []
    for post in posts:
        if not topics.keys() & post["topics"].keys():
            continue
        if domain(url) == domain(post["url"]) or key(post["source"]) == key(story.get("source") or ""):
            continue
        if key(title) in key(post["title"]) or key(post["title"]) in key(title):
            continue
        shared = [k for k in topics if k in post["topics"] and topics[k]+post["topics"][k] >= 3
                  and (k not in ENTITIES or topics[k] == post["topics"][k] == 2)]
        if shared:
            shared.sort(key=lambda k: topics[k]+post["topics"][k], reverse=True)
            score = sum(topics[k]+post["topics"][k] for k in shared)
            candidates.append((score, post["published"], shared[0], post))
    picks = []
    for _, _, subject, post in sorted(candidates, key=lambda c: c[:2], reverse=True):
        if any(p["source"] == post["source"] or key(p["title"]) == key(post["title"]) for p in picks):
            continue
        picks.append(dict(subject=subject, **{k: post[k] for k in ("title","url","author","source","published","subtitle")}))
        if len(picks) == 2:
            break
    return picks


def collect(data=DATA, fetch=download):
    now = datetime.now(timezone.utc)
    output = data / "perspectives.json"
    previous = json.loads(output.read_text()).get("byUrl", {}) if output.exists() else {}

    def read(name):
        try:
            return parse(name, fetch(FEEDS[name]), now)
        except Exception as error:
            print(name, type(error).__name__)
            return None

    posts, failed = [], set()
    with ThreadPoolExecutor(max_workers=6) as pool:
        for name, batch in zip(FEEDS, pool.map(read, FEEDS)):
            if batch is None:
                failed.add(name)
                continue
            for post in batch:
                post["topics"] = features(post["title"], post.pop("intro"))
                posts.append(post)

    results = {}
    for filename in ("feed", "edition", "current-events", "research", "gaming"):
        path = data / (filename + ".json")
        if not path.exists():
            continue
        doc = json.loads(path.read_text())
        if not isinstance(doc, dict):
            continue
        groups = [doc.get("items"), doc.get("stories")]
        if isinstance(doc.get("sections"), dict):
            groups.extend(v for k, v in doc["sections"].items() if "career" not in k.lower())
        for group in groups:
            if not isinstance(group, list):
                continue
            for story in group:
                if not isinstance(story, dict) or not story.get("url") or not story.get("title"):
                    continue
                url = story["url"]
                picks = match(story, posts)
                for old in previous.get(url, []):
                    if (len(picks) < 2 and old["source"] in failed
                            and timedelta() <= now - timestamp(old["published"]) <= WINDOW
                            and domain(old["url"]) == domain(FEEDS[old["source"]])):
                        picks.append(old)
                if picks:
                    results[url] = picks
    print(f"{len(posts)} recent posts, {len(failed)} unavailable feeds, {len(results)} matched articles")
    output.write_text(json.dumps({"byUrl": results}, ensure_ascii=False, indent=2, sort_keys=True) + "\n")


if __name__ == "__main__":
    collect()