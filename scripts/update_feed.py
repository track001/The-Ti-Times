
import concurrent.futures
import datetime as dt
import email.utils
import html
import json
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

from html.parser import HTMLParser
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data"
DATA.mkdir(parents=True, exist_ok=True)

NOW = dt.datetime.now(dt.timezone.utc)

CONFIG_PATH = ROOT / "public" / "config.json"

try:
    CONFIG = json.loads(
        CONFIG_PATH.read_text(encoding="utf-8")
    )
except Exception:
    CONFIG = {}

WINDOW = int(CONFIG.get("newsWindowDays", 30))
CUTOFF = NOW - dt.timedelta(days=WINDOW)


FEEDS = [
    (
        "The Hacker News",
        "Cyber & Tech",
        "https://feeds.feedburner.com/TheHackersNews"
    ),
    (
        "BleepingComputer",
        "Cyber & Tech",
        "https://www.bleepingcomputer.com/feed/"
    ),
    (
        "Krebs on Security",
        "Cyber & Tech",
        "https://krebsonsecurity.com/feed/"
    ),
    (
        "The Record",
        "Cyber & Tech",
        "https://therecord.media/feed"
    ),
    (
        "NVIDIA",
        "Cyber & Tech",
        "https://blogs.nvidia.com/feed/"
    ),
    (
        "Ars Technica",
        "Cyber & Tech",
        "https://feeds.arstechnica.com/arstechnica/index"
    ),
    (
        "IEEE Spectrum",
        "Cyber & Tech",
        "https://spectrum.ieee.org/feeds/feed.rss"
    ),
    (
        "Microsoft Security",
        "Cyber & Tech",
        "https://www.microsoft.com/en-us/security/blog/feed/"
    ),
    (
        "Google Security",
        "Cyber & Tech",
        "https://security.googleblog.com/feeds/posts/default"
    ),
    (
        "NASA",
        "Space & Aviation",
        "https://www.nasa.gov/news-release/feed/"
    ),
    (
        "SpaceNews",
        "Space & Aviation",
        "https://spacenews.com/feed/"
    ),
    (
        "Space.com",
        "Space & Aviation",
        "https://www.space.com/feeds/all"
    ),
    (
        "Climbing",
        "Climbing",
        "https://www.climbing.com/feed/"
    ),
    (
        "Rock and Ice",
        "Climbing",
        "https://rockandice.com/feed/"
    ),
    (
        "PC Gamer",
        "Gaming",
        "https://www.pcgamer.com/rss/"
    ),
    (
        "PlayStation Blog",
        "Gaming",
        "https://blog.playstation.com/feed/"
    ),
    (
        "Xbox Wire",
        "Gaming",
        "https://news.xbox.com/en-us/feed/"
    )
]


def google_news_feed(query):
    encoded = urllib.parse.quote(query)
    return (
        "https://news.google.com/rss/search?q="
        + encoded
        + "&hl=en-US&gl=US&ceid=US:en"
    )


DISCOVERY_FEEDS = [
    (
        "FAA news discovery",
        "Space & Aviation",
        google_news_feed(
            "FAA safety alert aviation airworthiness "
            "when:30d"
        )
    ),
    (
        "Colorado climbing discovery",
        "Climbing",
        google_news_feed(
            'Colorado climbing competition '
            'registration when:30d'
        )
    ),
    (
        "Front Range climbing discovery",
        "Climbing",
        google_news_feed(
            '(Denver OR Boulder OR "Colorado Springs" '
            'OR "Fort Collins") '
            'bouldering competition when:30d'
        )
    ),
    (
        "ClimbingNoise discovery",
        "Climbing",
        google_news_feed(
            'ClimbingNoise competition Colorado when:30d'
        )
    ),
    (
        "GTA VI discovery",
        "Gaming",
        google_news_feed(
            '"GTA 6" OR "GTA VI" when:30d'
        )
    ),
    (
        "Fortnite discovery",
        "Gaming",
        google_news_feed(
            "Fortnite update event when:30d"
        )
    ),
    (
        "Roblox discovery",
        "Gaming",
        google_news_feed(
            "Roblox platform update when:30d"
        )
    ),
    (
        "Semiconductor industry discovery",
        "Cyber & Tech",
        google_news_feed(
            "NVIDIA AMD Intel TSMC ASML when:30d"
        )
    )
]


class TextExtractor(HTMLParser):

    def __init__(self):
        super().__init__()
        self.parts = []

    def handle_data(self, data):
        self.parts.append(data)


def clean_text(value):
    if not value:
        return ""

    parser = TextExtractor()

    try:
        parser.feed(html.unescape(value))
        result = " ".join(parser.parts)
    except Exception:
        result = re.sub(r"<[^>]+>", " ", value)

    return re.sub(r"\s+", " ", result).strip()


def fetch(url):
    request = urllib.request.Request(
        url,
        headers={
            "User-Agent":
                "TheTiTimes/2.0 personal RSS reader"
        }
    )

    with urllib.request.urlopen(
        request,
        timeout=25
    ) as response:
        return response.read(5_000_000)


def parse_date(value):
    if not value:
        return None

    try:
        date = email.utils.parsedate_to_datetime(value)

        if date.tzinfo is None:
            date = date.replace(tzinfo=dt.timezone.utc)

        return date.astimezone(dt.timezone.utc)

    except Exception:
        pass

    try:
        date = dt.datetime.fromisoformat(
            value.replace("Z", "+00:00")
        )

        if date.tzinfo is None:
            date = date.replace(tzinfo=dt.timezone.utc)

        return date.astimezone(dt.timezone.utc)

    except Exception:
        return None


def priority_for(title, summary, category):
    text = (title + " " + summary).lower()

    # Preliminary editorial labels.
    # These are not official severity determinations.

    if category == "Cyber & Tech":
        if any(term in text for term in [
            "actively exploited",
            "exploited in the wild",
            "known exploited vulnerabilities"
        ]):
            return "critical"

    if any(term in text for term in [
        "registration closes",
        "registration deadline",
        "registration now open",
        "emergency airworthiness directive",
        "ground stop"
    ]):
        return "timeSensitive"

    if any(term in text for term in [
        "investigation",
        "data breach",
        "ransomware",
        "security advisory",
        "zero-day",
        "vulnerability",
        "release date",
        "launch",
        "announces"
    ]):
        return "developing"

    return "informational"


def valid_url(url):
    try:
        parsed = urllib.parse.urlparse(url)
        return parsed.scheme in ("https", "http") and bool(
            parsed.netloc
        )
    except Exception:
        return False


def canonical_url(url):
    parsed = urllib.parse.urlsplit(url)

    params = urllib.parse.parse_qsl(
        parsed.query,
        keep_blank_values=True
    )

    params = [
        (key, value)
        for key, value in params
        if not key.lower().startswith("utm_")
        and key.lower() not in (
            "fbclid", "gclid"
        )
    ]

    return urllib.parse.urlunsplit((
        parsed.scheme,
        parsed.netloc,
        parsed.path,
        urllib.parse.urlencode(params),
        ""
    ))


def collect_feed(feed):
    source, category, url = feed

    try:
        root = ET.fromstring(fetch(url))
        items = []

        atom = {
            "a": "http://www.w3.org/2005/Atom"
        }

        rss_items = root.findall(".//item")

        if rss_items:
            entries = []

            for item in rss_items:
                entries.append({
                    "title": item.findtext("title"),
                    "url": item.findtext("link"),
                    "summary": item.findtext("description"),
                    "published": item.findtext("pubDate"),
                    "source": item.findtext("source")
                })

        else:
            entries = []

            for item in root.findall("a:entry", atom):
                link = ""

                for node in item.findall("a:link", atom):
                    if node.get("rel", "alternate") == "alternate":
                        link = node.get("href", "")
                        break

                entries.append({
                    "title": item.findtext(
                        "a:title", namespaces=atom
                    ),
                    "url": link,
                    "summary": item.findtext(
                        "a:summary", namespaces=atom
                    ),
                    "published": (
                        item.findtext(
                            "a:published", namespaces=atom
                        )
                        or item.findtext(
                            "a:updated", namespaces=atom
                        )
                    ),
                    "source": source
                })

        for entry in entries[:30]:
            title = clean_text(entry.get("title"))
            summary = clean_text(entry.get("summary"))
            link = (entry.get("url") or "").strip()

            if not title or not valid_url(link):
                continue

            published = parse_date(
                entry.get("published")
            )

            # Do not assign today's date to undated news.
            if not published:
                continue

            if published < CUTOFF:
                continue

            if published > NOW + dt.timedelta(days=1):
                continue

            # Use short publisher-provided excerpts,
            # not complete articles.
            if len(summary) > 280:
                summary = (
                    summary[:280].rsplit(" ", 1)[0]
                    + "..."
                )

            items.append({
                "title": title,
                "url": canonical_url(link),
                "summary": summary,
                "source": (
                    clean_text(entry.get("source"))
                    or source
                ),
                "category": category,
                "published": published.isoformat(),
                "priority": priority_for(
                    title, summary, category
                )
            })

        print(f"OK: {source}: {len(items)} articles")

        return True, items

    except Exception as error:
        print(f"FAILED: {source}: {error}")
        return False, []


def read_json(path):
    try:
        return json.loads(
            path.read_text(encoding="utf-8")
        )
    except Exception:
        return {}


def write_json(path, data):
    path.write_text(
        json.dumps(
            data,
            indent=2,
            ensure_ascii=False
        ),
        encoding="utf-8"
    )


def update_news():
    results = []
    successes = 0

    with concurrent.futures.ThreadPoolExecutor(
        max_workers=6
    ) as executor:

        for success, items in executor.map(
            collect_feed,
            FEEDS + DISCOVERY_FEEDS
        ):
            successes += int(success)
            results.extend(items)

    path = DATA / "feed.json"

    if not successes or not results:
        print(
            "No usable new articles. "
            "Preserving previous feed."
        )
        return False

    existing = read_json(path).get("items", [])
    combined = {}

    for item in existing + results:
        date = parse_date(item.get("published"))

        if not date or date < CUTOFF:
            continue

        url = item.get("url", "")

        if not valid_url(url):
            continue

        combined[canonical_url(url)] = item

    articles = sorted(
        combined.values(),
        key=lambda item: (
            parse_date(item["published"]) or CUTOFF
        ),
        reverse=True
    )

    # Preserve representation across categories.
    selected = []

    for category in [
        "Cyber & Tech",
        "Space & Aviation",
        "Climbing",
        "Gaming"
    ]:
        category_items = [
            item for item in articles
            if item["category"] == category
        ]

        selected.extend(category_items[:100])

    write_json(path, {
        "generatedAt": NOW.isoformat(),
        "successfulSources": successes,
        "totalSources": len(FEEDS + DISCOVERY_FEEDS),
        "items": selected
    })

    print(f"Published {len(selected)} articles.")
    return True


def research_bullets(abstract):
    sentences = re.split(
        r"(?<=[.!?])\s+",
        abstract
    )

    sentences = [
        sentence.strip()
        for sentence in sentences
        if len(sentence.strip()) > 35
    ]

    # Extractive notes from the author's abstract.
    # Not AI-generated findings or independent conclusions.

    if len(sentences) >= 3:
        chosen = [
            sentences[0],
            sentences[len(sentences) // 2],
            sentences[-1]
        ]
    else:
        chosen = sentences

    return list(dict.fromkeys(chosen))[:3]


def update_research():
    atom = {
        "a": "http://www.w3.org/2005/Atom"
    }

    query = (
        "(cat:cs.CR OR cat:cs.NI OR cat:cs.AI "
        "OR cat:cs.AR OR cat:cs.DC OR cat:cs.SE)"
    )

    url = (
        "https://export.arxiv.org/api/query?"
        + urllib.parse.urlencode({
            "search_query": query,
            "start": 0,
            "max_results": 60,
            "sortBy": "submittedDate",
            "sortOrder": "descending"
        })
    )

    try:
        root = ET.fromstring(fetch(url))
        papers = []

        interests = [
            "cybersecurity",
            "security",
            "cryptography",
            "authentication",
            "vulnerability",
            "malware",
            "network",
            "satellite",
            "distributed",
            "gpu",
            "hardware",
            "semiconductor",
            "privacy",
            "post-quantum",
            "detection",
            "artificial intelligence"
        ]

        for entry in root.findall("a:entry", atom):
            title = clean_text(
                entry.findtext(
                    "a:title",
                    namespaces=atom
                )
            )

            abstract = clean_text(
                entry.findtext(
                    "a:summary",
                    namespaces=atom
                )
            )

            link = entry.findtext(
                "a:id",
                namespaces=atom
            ) or ""

            published = parse_date(
                entry.findtext(
                    "a:published",
                    namespaces=atom
                )
            )

            if not title or not published:
                continue

            if not valid_url(link):
                continue

            if published < CUTOFF:
                continue

            text = (title + " " + abstract).lower()

            relevance = sum(
                1 for term in interests
                if term in text
            )

            if relevance == 0:
                continue

            papers.append({
                "title": title,
                "url": link,
                "source": "arXiv preprint",
                "published": published.isoformat(),
                "bullets": research_bullets(abstract),
                "score": relevance
            })

        papers.sort(
            key=lambda paper: (
                paper["score"],
                paper["published"]
            ),
            reverse=True
        )

        count = int(
            CONFIG.get("researchCount", 5)
        )

        selected = papers[:count]

        if selected:
            write_json(
                DATA / "research.json",
                {
                    "generatedAt": NOW.isoformat(),
                    "selectionMethod":
                        "Keyword relevance and recency",
                    "summaryMethod":
                        "Extracts from author abstracts",
                    "items": selected
                }
            )

            print(
                f"Published {len(selected)} research papers."
            )
        else:
            print("No research matches. Preserving prior data.")

    except Exception as error:
        print(f"Research collection failed: {error}")


def update_competitions():
    # Verified event listings are maintained separately.
    # News discovery must not invent fees, dates,
    # eligibility, or registration URLs.

    path = DATA / "competitions.json"

    if not path.exists():
        write_json(path, {
            "generatedAt": NOW.isoformat(),
            "items": []
        })

    print(
        "Competition discovery is available in the "
        "climbing news feed. Verified listings are preserved."
    )


if __name__ == "__main__":
    success = update_news()
    update_research()
    update_competitions()

    if not success:
        print("News collection did not produce usable updates.")
        raise SystemExit(1)
