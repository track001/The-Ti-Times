
import concurrent.futures
import datetime as dt
import email.utils
import html
import json
import os
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

from html.parser import HTMLParser
from pathlib import Path
if __package__:
    from .finance_policy import allowed as finance_allowed
else:
    from finance_policy import allowed as finance_allowed
from edition_runs import edition_run_metadata
from story_tools import cluster_articles, expand_stories
from entertainment_tools import select_entertainment
from article_quality import usable_summary, excerpt, recover_missing
from briefing_editorial import choose, LIMITS, SETTING


# ============================================================
# THE TI TIMES
# Automated news, research and financial information collector
# ============================================================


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
DOD_CUTOFF = NOW - dt.timedelta(days=30)
SETTING_CUTOFF = NOW - dt.timedelta(days=180)

def setting_topic(title):
    return bool(SETTING.search(title or ''))


# ============================================================
# PRIMARY NEWS SOURCES
# ============================================================


FEEDS = [
    # Cybersecurity and technology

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

    # Direct specialist sources broaden the evidence pool beyond headlines.
    ("DefenseScoop", "DoD · Space & Cyber", "https://defensescoop.com/feed/"),
    ("MeriTalk", "DoD · Space & Cyber", "https://www.meritalk.com/feed/"),
    ("Federal News Network", "DoD · Space & Cyber", "https://federalnewsnetwork.com/feed/"),
    ("OpenAI", "AI & Emerging Technology", "https://openai.com/news/rss.xml"),
    ("Google DeepMind", "AI & Emerging Technology", "https://deepmind.google/blog/rss.xml"),
    ("Hugging Face", "AI & Emerging Technology", "https://huggingface.co/blog/feed.xml"),
    ("MIT Technology Review", "AI & Emerging Technology", "https://www.technologyreview.com/topic/artificial-intelligence/feed"),
    ("arXiv · AI", "AI & Emerging Technology", "https://rss.arxiv.org/rss/cs.AI"),

    # Space and aviation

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

    # Climbing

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

    # Entertainment: games and major films
    ("The Hollywood Reporter", "Entertainment", "https://www.hollywoodreporter.com/c/movies/movie-news/feed/"),
    ("Variety", "Entertainment", "https://variety.com/v/film/news/feed/"),
    ("Toronto Film Critics Association", "Entertainment", "https://torontofilmcritics.com/feed/"),

    (
        "PC Gamer",
        "Entertainment",
        "https://www.pcgamer.com/rss/"
    ),
    (
        "PlayStation Blog",
        "Entertainment",
        "https://blog.playstation.com/feed/"
    ),
    (
        "Xbox Wire",
        "Entertainment",
        "https://news.xbox.com/en-us/feed/"
    ),

    # Finance and economics
    ("Federal Reserve monetary policy", "Finance", "https://www.federalreserve.gov/feeds/press_monetary.xml"),
    ("Federal Reserve research notes", "Finance", "https://www.federalreserve.gov/feeds/feds_notes.xml"),
    ("Bureau of Labor Statistics", "Finance", "https://www.bls.gov/feed/bls_latest.rss"),
    ("Bureau of Economic Analysis", "Finance", "https://apps.bea.gov/rss/rss.xml"),

    (
        "Federal Reserve",
        "Finance",
        "https://www.federalreserve.gov/feeds/press_all.xml"
    ),
    (
        "SEC press releases",
        "Finance",
        "https://www.sec.gov/news/pressreleases.rss"
    )
]


# ============================================================
# GOOGLE NEWS DISCOVERY
# ============================================================


def google_news_feed(query):
    encoded = urllib.parse.quote(query)

    return (
        "https://news.google.com/rss/search?q="
        + encoded
        + "&hl=en-US&gl=US&ceid=US:en"
    )


DISCOVERY_FEEDS = [
    ('Defense cyber policy and operations', 'DoD · Space & Cyber', google_news_feed('(site:defensescoop.com OR site:defenseone.com OR site:c4isrnet.com OR site:meritalk.com OR site:federalnewsnetwork.com OR site:nextgov.com) (Pentagon OR DOD OR DISA OR "Air Force" OR "Space Force") (cyber OR cybersecurity OR CMMC OR "zero trust" OR RMF) when:30d')),
    ('Official defense cybersecurity', 'DoD · Space & Cyber', google_news_feed('(site:cybercom.mil OR site:disa.mil OR site:dodcio.defense.gov OR site:nsa.gov OR site:defense.gov) (cybersecurity OR "zero trust" OR "mission assurance" OR CMMC OR "national security systems") when:30d')),
    ('Defense cyber compliance', 'DoD · Space & Cyber', google_news_feed('(CMMC OR STIG OR RMF OR "zero trust") (Pentagon OR military OR DoD OR defense) (policy OR assessment OR guidance OR breach OR strategy) when:30d')),
    ('Combat Forces Command public news', 'DoD · Space & Cyber', google_news_feed('site:ussf-cfc.spaceforce.mil when:365d')),
    ('Official space cyber news', 'DoD · Space & Cyber', google_news_feed('(site:spaceforce.mil OR site:spacecom.mil) (cyber OR resilience OR mission assurance) when:365d')),
    ("Peterson and local Space Force", "DoD · Space & Cyber", google_news_feed("(\"Peterson Space Force Base\" OR \"Space Base Delta 1\" OR \"Schriever Space Force Base\") when:365d")),
    ("Space command", "DoD · Space & Cyber", google_news_feed("(\"USSPACECOM\" OR \"U.S. Space Command\" OR \"Combined Forces Command\" OR \"Combined Force Space Component Command\" OR \"Combined Joint Force Space Component Command\") when:365d")),
    ("Defensive space cyber", "DoD · Space & Cyber", google_news_feed("(\"Space Force\" OR \"Space Command\") (cybersecurity OR \"defensive cyber\" OR \"mission assurance\" OR \"mission defense\") when:365d")),
    ("DoD cyber policy", "DoD · Space & Cyber", google_news_feed("(\"Department of Defense\" OR \"DoD\" OR \"DISA\") (\"zero trust\" OR \"cybersecurity\" OR \"RMF\" OR \"STIG\") when:365d")),
    ("Public defense acquisitions", "DoD · Space & Cyber", google_news_feed("(\"Space Force\" OR \"Space Command\") (contract OR acquisition OR award) (cyber OR cybersecurity OR \"mission assurance\") when:365d")),

    (
        "FAA news discovery",
        "Space & Aviation",
        google_news_feed(
            "FAA safety alert aviation airworthiness "
            "when:30d"
        )
    ),
    ("Climbing Business Journal", "Climbing", "https://climbingbusinessjournal.com/feed/"),
    ("Access Fund", "Climbing", google_news_feed("site:accessfund.org (climbing OR access OR conservation OR closure OR stewardship) when:30d")),
    ("Colorado Springs gym news", "Climbing", google_news_feed("(site:climbcityrock.com OR site:gripstonecs.com OR site:pureboulderinggym.com OR site:springsclimbingcenter.com) (competition OR routesetting OR bouldering OR climbing) -jobs -hiring when:30d")),
    ("Seattle gym news", "Climbing", google_news_feed("(site:boulderingproject.com OR site:edgeworksclimbing.com OR site:verticalworld.com) (climbing OR bouldering OR routesetting OR competition) -jobs -hiring when:30d")),
    ("Chicago gym news", "Climbing", google_news_feed("(site:faclimbing.com OR site:movementgyms.com OR site:climbingbusinessjournal.com) (Chicago OR Illinois) (climbing OR bouldering OR competition OR routesetting) -jobs -hiring when:30d")),
    ("Climbing magazine and 8a.nu", "Climbing", google_news_feed("(site:climbing.com OR site:8a.nu) (climbing OR bouldering OR ascent OR routesetting) -jobs when:30d")),
    ("Gripped outdoor climbing", "Climbing", "https://gripped.com/feed/"),
    ("UKClimbing news", "Climbing", google_news_feed("site:ukclimbing.com/news/ when:30d")),
    ("Outdoor climbing discovery", "Climbing", google_news_feed("(site:8a.nu OR site:gripped.com OR site:climbing.com OR site:ukclimbing.com) (V14 OR V15 OR V16 OR V17 OR V18 OR 5.14 OR 5.15 OR trad OR repeat OR send OR ascent) when:30d")),
    ("Elite climbing ascents", "Climbing", google_news_feed("(site:8a.nu OR site:gripped.com OR site:climbing.com OR site:ukclimbing.com) (V18 OR V17 OR V16 OR \"9A\" OR \"8C+\" OR \"9c\" OR \"first ascent\" OR flash) when:30d")),
    ("Competition highlights", "Climbing", google_news_feed("(site:usaclimbing.org OR site:worldclimbing.com OR site:8a.nu OR site:gripped.com) (championship OR \"world cup\" OR finals OR record) when:30d")),
    ("Climbing culture", "Climbing", google_news_feed("(\"Reel Rock\" OR \"Impact Driver\" OR ClimbingNoise OR \"South Platte\" OR \"Front Range\") (climbing OR bouldering) when:30d")),
    ("Routesetting education", "Climbing", google_news_feed('(routesetting OR "route setting" OR routesetter) (education OR workshop OR training OR course OR clinic OR certification OR "USA Climbing" OR "Bold Climbing" OR "Impact Routesetting" OR "Thread Climbing") climbing when:180d')),
    ("Commercial setting clinics", "Climbing", google_news_feed("(routesetting OR \"route setting\" OR routesetter) (clinic OR workshop OR course OR masterclass OR training) (gym OR climbing OR bouldering) -hiring -jobs when:180d")),
    ("Competition setting", "Climbing", google_news_feed("(IFSC OR \"World Climbing\" OR \"World Cup\" OR \"USA Climbing\") (routesetting OR routesetter OR \"route setting\") when:180d")),
    ("Hold innovation", "Climbing", google_news_feed("(\"climbing holds\" OR \"hold shaping\" OR \"climbing macros\" OR \"climbing volumes\") (polyurethane OR fiberglass OR polyester OR recycled OR texture OR \"new shapes\" OR launch OR design) when:180d")),
    ("Hold brands", "Climbing", google_news_feed("(\"Secret Holds\" OR \"Flat Holds\" OR \"Crux Forged\" OR \"Escape Climbing\" OR \"Kilter Grips\" OR \"ArtLine\" OR \"Cheeta Holds\" OR \"Teknik Handholds\" OR \"Flathold\" OR \"Rock Candy Holds\") (holds OR routesetting OR shapes OR macros) when:180d")),
    ("Routesetting news", "Climbing", google_news_feed("(routesetting OR \"route setting\" OR routesetter OR \"hold shaping\" OR \"climbing holds\") (clinic OR technique OR competition OR design OR safety OR interview OR workshop) -hiring -jobs when:90d")),
    ("AI major headlines", "AI & Emerging Technology", google_news_feed('(site:reuters.com OR site:apnews.com OR site:npr.org OR site:nytimes.com OR site:bbc.com OR site:cnbc.com OR site:washingtonpost.com OR site:abcnews.com OR site:cbsnews.com) (AI OR OpenAI OR Anthropic OR DeepMind OR ChatGPT) when:7d')),
    ("AI agent incidents and oversight", "AI & Emerging Technology", google_news_feed('(AI OR OpenAI OR Anthropic OR DeepMind OR "language model") ("goal drift" OR "unexpected behavior" OR "safety incident" OR "security incident" OR misalignment OR "agent behavior" OR containment OR "investigation" OR "shutdown") when:14d')),
    ("AI primary safety disclosures", "AI & Emerging Technology", google_news_feed('(site:openai.com OR site:anthropic.com OR site:deepmind.google OR site:nist.gov OR site:aisi.gov.uk) (agent OR model) (incident OR misalignment OR oversight OR containment OR "safety report" OR "safety case" OR "goal drift") when:14d')),
    ("AI public policy and releases", "AI & Emerging Technology", google_news_feed('(AI OR OpenAI OR Anthropic OR Gemini OR ChatGPT) (regulation OR law OR ruling OR investigation OR "new model" OR "flagship model" OR outage) (site:reuters.com OR site:apnews.com OR site:bbc.com OR site:technologyreview.com OR site:arstechnica.com OR site:theverge.com) when:7d')),
    ("AI Breakthroughs", "AI & Emerging Technology", google_news_feed("(site:openai.com OR site:anthropic.com OR site:deepmind.google OR site:ai.meta.com OR site:mistral.ai OR site:arxiv.org) (AI OR model OR reasoning OR multimodal) (release OR research OR benchmark OR capability) when:30d")),
    ("AI Risks & alerts", "AI & Emerging Technology", google_news_feed("(site:cisa.gov OR site:nist.gov OR site:owasp.org OR site:aisi.gov.uk OR site:anthropic.com) (AI OR LLM) (vulnerability OR prompt injection OR safety OR advisory OR evaluation) when:30d")),
    ("Cyber specialist reporting", "Cyber & Tech", google_news_feed("(site:securityweek.com OR site:darkreading.com OR site:therecord.media) (cybersecurity OR vulnerability OR malware OR breach OR encryption OR NIST OR privacy) when:21d")),
    ("Computer engineering research", "Cyber & Tech", google_news_feed("(site:spectrum.ieee.org OR site:arstechnica.com OR site:theregister.com) (semiconductor OR architecture OR compiler OR network OR cryptography OR quantum OR Linux) when:21d")),
    ("Consumer finance education", "Finance", google_news_feed("(site:investor.gov OR site:consumerfinance.gov OR site:consumer.ftc.gov) (saving OR investing OR credit OR retirement OR fraud OR budgeting) when:30d")),
    ("Economic releases", "Finance", google_news_feed("(site:bls.gov OR site:bea.gov OR site:federalreserve.gov) (inflation OR GDP OR employment OR consumer spending OR rates) when:30d")),
    ("AI Leadership & benchmarks", "AI & Emerging Technology", google_news_feed("(site:artificialanalysis.ai OR site:lmarena.ai OR site:epoch.ai OR site:metr.org) (model OR benchmark OR evaluation OR ranking) when:30d")),
    ("AI Barriers & priorities", "AI & Emerging Technology", google_news_feed("(AI OR LLM) (inference cost OR compute OR hallucination OR energy OR reliability OR regulation OR data center) (site:ieee.org OR site:arxiv.org OR site:epoch.ai OR site:reuters.com) when:30d")),
    (
        "Colorado climbing discovery",
        "Climbing",
        google_news_feed(
            "Colorado climbing competition "
            "registration when:30d"
        )
    ),
    (
        "Front Range climbing discovery",
        "Climbing",
        google_news_feed(
            '(Denver OR Boulder OR "Colorado Springs" '
            'OR "Fort Collins" OR Golden OR "Castle Rock") '
            'bouldering competition when:30d'
        )
    ),
    (
        "ClimbingNoise discovery",
        "Climbing",
        google_news_feed(
            "ClimbingNoise competition Colorado when:30d"
        )
    ),
    (
        "Battle of Brawn discovery",
        "Climbing",
        google_news_feed(
            '"Battle of Brawn" climbing competition when:30d'
        )
    ),
    (
        "GTA VI discovery",
        "Entertainment",
        google_news_feed(
            '("GTA 6" OR "GTA VI") when:30d'
        )
    ),
    (
        "Fortnite discovery",
        "Entertainment",
        google_news_feed(
            "Fortnite update event when:30d"
        )
    ),
    (
        "Roblox discovery",
        "Entertainment",
        google_news_feed(
            "Roblox platform update when:30d"
        )
    ),
    ("You Can See Everything film discovery", "Entertainment", google_news_feed("\"You Can See Everything\" (movie OR film OR trailer) when:30d")),
    ("How to Train Your Dragon film discovery", "Entertainment", google_news_feed("(\"How to Train Your Dragon\" OR HTTYD) (movie OR film OR sequel OR trailer OR release) when:30d")),
    ("Hunger Games film discovery", "Entertainment", google_news_feed("\"Hunger Games\" (movie OR film OR trailer OR casting OR release) when:30d")),
    ("Avengers film discovery", "Entertainment", google_news_feed("(Avengers OR \"Marvel Studios\") (movie OR film OR trailer OR release OR casting) when:30d")),
    ("Film and culture interviews", "Entertainment", google_news_feed('(site:variety.com OR site:hollywoodreporter.com OR site:deadline.com OR site:thewrap.com OR site:people.com OR site:vulture.com OR site:indiewire.com OR site:nytimes.com OR site:theguardian.com) (film OR movie OR Avengers OR Marvel OR "Hunger Games" OR "How to Train Your Dragon") (interview OR director OR criticism OR essay OR debate OR opinion OR "creative choices") when:14d')),
    ("Gaming and cultural analysis", "Entertainment", google_news_feed('(site:pcgamer.com OR site:ign.com OR site:gamespot.com OR site:eurogamer.net OR site:theguardian.com) (gaming OR "video game" OR Fortnite OR Roblox OR GTA) (interview OR creator OR criticism OR essay OR debate OR opinion) when:14d')),
    ("Major movies film discovery", "Entertainment", google_news_feed('(site:variety.com OR site:deadline.com OR site:hollywoodreporter.com OR site:apnews.com) ("release date" OR "official trailer" OR "movie premiere" OR "sequel announced" OR "box office") -Avengers -HTTYD when:14d')),
    ("Gaming official announcements", "Entertainment", google_news_feed('(site:news.xbox.com OR site:blog.playstation.com OR site:nintendo.com) (announcement OR launch OR "new game" OR trailer OR expansion OR "release date") when:14d')),
    ("Gaming developer news", "Entertainment", google_news_feed('(site:rockstargames.com/newswire OR site:fortnite.com/news OR site:about.roblox.com/newsroom) when:14d')),
    ("Gaming releases and expansions", "Entertainment", google_news_feed('(site:pcgamer.com OR site:gamespot.com OR site:eurogamer.net OR site:gematsu.com OR site:ign.com) ("release date" OR launch OR expansion OR DLC OR announcement OR "major update" OR gameplay) -review -guide when:14d')),
    ("Gaming official studio announcements", "Entertainment", google_news_feed('(site:newsroom.2k.com OR site:minecraft.net OR site:ea.com OR site:ubisoft.com OR site:teamcherry.com.au) (release OR announcement OR update OR expansion OR trailer OR reveal) when:14d')),
    ("Film and television premieres", "Entertainment", google_news_feed('(site:variety.com OR site:deadline.com OR site:hollywoodreporter.com OR site:entertainmentweekly.com) ("season premiere" OR "series renewed" OR "official trailer" OR "release date") -Avengers when:14d')),
    (
        "Semiconductor industry discovery",
        "Cyber & Tech",
        google_news_feed(
            "(NVIDIA OR AMD OR Intel OR TSMC OR ASML) "
            "when:30d"
        )
    ),

    # Financial markets

    (
        "Stock market discovery",
        "Finance",
        google_news_feed(
            '("S&P 500" OR Nasdaq OR "stock market") '
            'when:7d'
        )
    ),
    (
        "Federal Reserve discovery",
        "Finance",
        google_news_feed(
            '("Federal Reserve" OR inflation OR CPI) '
            'when:14d'
        )
    ),
    (
        "Technology earnings discovery",
        "Finance",
        google_news_feed(
            "(NVIDIA OR AMD OR Microsoft OR TSMC OR ASML) "
            "(earnings OR revenue OR guidance) when:14d"
        )
    ),
    (
        "Financial literacy discovery",
        "Finance",
        google_news_feed(
            '("financial literacy" OR "index funds" '
            'OR "retirement investing") when:30d'
        )
    ),
    (
        "Economic trends discovery",
        "Finance",
        google_news_feed(
            '("US economy" OR "interest rates" '
            'OR "jobs report") when:14d'
        )
    ),
    (
        "Market volatility discovery",
        "Finance",
        google_news_feed(
            '("market volatility" OR "market outlook") '
            'when:7d'
        )
    )
]


# ============================================================
# HTML AND TEXT PROCESSING
# ============================================================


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


def shorten(value, limit=280):
    if len(value) <= limit:
        return value

    return value[:limit].rsplit(" ", 1)[0] + "..."


# ============================================================
# NETWORK REQUESTS
# ============================================================


def fetch(url):
    request = urllib.request.Request(
        url,
        headers={
            "User-Agent":
                "TheTiTimes/3.0 personal RSS reader",
            "Accept":
                "application/rss+xml, application/atom+xml, "
                "application/xml, text/xml, */*"
        }
    )

    with urllib.request.urlopen(
        request,
        timeout=25
    ) as response:
        return response.read(5_000_000)


# ============================================================
# DATE PROCESSING
# ============================================================


def parse_date(value):
    if not value:
        return None

    try:
        date = email.utils.parsedate_to_datetime(value)

        if date.tzinfo is None:
            date = date.replace(
                tzinfo=dt.timezone.utc
            )

        return date.astimezone(dt.timezone.utc)

    except Exception:
        pass

    try:
        date = dt.datetime.fromisoformat(
            value.replace("Z", "+00:00")
        )

        if date.tzinfo is None:
            date = date.replace(
                tzinfo=dt.timezone.utc
            )

        return date.astimezone(dt.timezone.utc)

    except Exception:
        return None


# ============================================================
# EDITORIAL PRIORITY CLASSIFICATION
# ============================================================


def priority_for(title, summary, category):
    text = (title + " " + summary).lower()

    # These are preliminary editorial classifications.
    # They are not official severity determinations.

    if category in ("Cyber & Tech", "DoD · Space & Cyber", "AI & Emerging Technology"):
        if any(term in text for term in [
            "actively exploited",
            "exploited in the wild",
            "known exploited vulnerabilities",
            "active exploitation"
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

    if category == "Finance":
        if any(term in text for term in [
            "rate decision",
            "rate cut",
            "rate hike",
            "earnings report",
            "earnings results",
            "inflation report",
            "jobs report",
            "market selloff",
            "market sell-off",
            "revenue guidance"
        ]):
            return "developing"

        if any(term in text for term in [
            "financial literacy",
            "investing basics",
            "compound interest",
            "beginner investing",
            "retirement planning"
        ]):
            return "learning"

    if any(term in text for term in [
        "investigation",
        "data breach",
        "ransomware",
        "security advisory",
        "zero-day",
        "vulnerability",
        "release date",
        "launch",
        "announces",
        "takedown",
        "disruption"
    ]):
        return "developing"

    return "informational"


# ============================================================
# URL VALIDATION AND NORMALIZATION
# ============================================================


def valid_url(url):
    try:
        parsed = urllib.parse.urlparse(url)

        return (
            parsed.scheme in ("https", "http")
            and bool(parsed.netloc)
        )

    except Exception:
        return False


def canonical_url(url):
    parsed = urllib.parse.urlsplit(url)

    params = urllib.parse.parse_qsl(
        parsed.query,
        keep_blank_values=True
    )

    tracking_parameters = {
        "fbclid",
        "gclid",
        "mc_cid",
        "mc_eid",
        "igshid",
        "ref_src"
    }

    params = [
        (key, value)
        for key, value in params
        if not key.lower().startswith("utm_")
        and key.lower() not in tracking_parameters
    ]

    params.sort()

    return urllib.parse.urlunsplit((
        parsed.scheme.lower(),
        parsed.netloc.lower(),
        parsed.path,
        urllib.parse.urlencode(params),
        ""
    ))


# ============================================================
# RSS AND ATOM COLLECTION
# ============================================================


import threading
import time
import urllib.error

_search_lock = threading.Lock()
_next_search = 0.0
_search_failures = 0


def feed_xml(url):
    global _next_search, _search_failures
    search = urllib.parse.urlsplit(url).hostname == 'news.google.com'
    for attempt in range(2):
        if search:
            with _search_lock:
                if _search_failures >= 8:
                    raise OSError('Google News paused after repeated outages')
                delay = _next_search - time.monotonic()
                if delay > 0:
                    time.sleep(delay)
                _next_search = time.monotonic() + 1.1
        try:
            raw = fetch(url)
            if raw.startswith(b'\x1f\x8b'):
                import gzip
                import io
                with gzip.GzipFile(fileobj=io.BytesIO(raw)) as stream:
                    raw = stream.read(5_000_000)
            root = ET.fromstring(raw)
            if root.tag.split('}')[-1].lower() not in ('rss', 'feed', 'rdf'):
                raise ValueError('Expected RSS or Atom')
            if search:
                with _search_lock:
                    _search_failures = 0
            return root
        except urllib.error.HTTPError as error:
            if search and error.code in (429, 503):
                with _search_lock:
                    _search_failures += 1
                    if _search_failures in (2, 5):
                        _next_search = max(_next_search, time.monotonic() + 20)

            if attempt or error.code not in (429, 502, 503, 504):
                raise
            delay = (error.headers or {}).get('Retry-After', '10')
            if not delay.isdigit() or int(delay) > 45:
                raise
            time.sleep(max(5, int(delay)))


def collect_feed(feed):
    source, category, url = feed
    # Keep real publisher names on direct reports, including when discovery is limited.
    alternatives = {
        "Climbing Business Journal": ("Climbing Business Journal Podcast", "https://feed.podbean.com/climbingbiz/feed.xml"),
        "Routesetting education": ("Testpiece Climbing Podcast", "https://rss.buzzsprout.com/1933599.rss"),
        "Gripped outdoor climbing": ("Gripped outdoor climbing", google_news_feed("site:gripped.com climbing when:30d")),
        "Google DeepMind": ("Google DeepMind", "https://blog.google/technology/google-deepmind/rss/"),
        "AI agent incidents and oversight": ("AI Incident Database", "https://incidentdatabase.ai/rss.xml"),
        "Roblox discovery": ("Roblox Developer Forum", "https://devforum.roblox.com/c/updates/announcements/36.rss"),
    }
    try:
        try:
            root = feed_xml(url)
        except (ValueError, ET.ParseError, OSError) as error:
            if source not in alternatives:
                raise
            publisher, alternate = alternatives[source]
            print(f"Fallback for {source} ({type(error).__name__}): {publisher}")
            root = feed_xml(alternate)
            source = publisher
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
                    "published": item.findtext("pubDate") or item.findtext("{http://purl.org/dc/elements/1.1/}date"),
                    "source": item.findtext("source"),
                    "publisherUrl": item.find("source").get("url", "") if item.find("source") is not None else ""
                })

        else:
            entries = []

            for item in root.findall("a:entry", atom):
                link = ""

                for node in item.findall("a:link", atom):
                    if node.get(
                        "rel", "alternate"
                    ) == "alternate":
                        link = node.get("href", "")
                        break

                entries.append({
                    "title": item.findtext(
                        "a:title",
                        namespaces=atom
                    ),
                    "url": link,
                    "summary": item.findtext(
                        "a:summary",
                        namespaces=atom
                    ),
                    "published": (
                        item.findtext(
                            "a:published",
                            namespaces=atom
                        )
                        or item.findtext(
                            "a:updated",
                            namespaces=atom
                        )
                    ),
                    "source": source
                })

        for entry in entries[:30]:
            title = clean_text(entry.get("title"))
            summary = clean_text(entry.get("summary"))
            link = (entry.get("url") or "").strip()

            if source == "Testpiece Climbing Podcast" and not re.search(r"route.?sett|setting team|setter", title, re.I):
                continue

            publisher = (
                clean_text(entry.get("source"))
                or source
            )

            if not title or not valid_url(link):
                continue

            published = parse_date(
                entry.get("published")
            )

            # Do not assign artificial publication dates.
            if not published:
                continue

            if published < (DOD_CUTOFF if category == 'DoD · Space & Cyber' else SETTING_CUTOFF if category == 'Climbing' else CUTOFF):
                continue

            if published > NOW + dt.timedelta(days=1):
                continue

            # Google News frequently appends the publisher
            # to the headline. Remove the redundant suffix
            # to improve topic matching.

            suffix = " - " + publisher

            if (
                "news.google.com" in link
                and title.endswith(suffix)
            ):
                title = title[:-len(suffix)].strip()

            # Use short publisher-provided excerpts.
            description = summary
            summary = excerpt({"title": title, "source": publisher}, summary)

            items.append({
                "title": title,
                "url": canonical_url(link),
                "summary": summary,
                **({"readingText": description} if summary and len(description.split()) <= 105 and "news.google.com" not in link else {}),
                "source": publisher,
                **({"feedSource": source} if category in ("Entertainment", "AI & Emerging Technology") else {}),
                **({"publisherUrl": entry["publisherUrl"]} if category in ("AI & Emerging Technology", "Entertainment") and entry.get("publisherUrl") else {}),
                "category": category,
                "published": published.isoformat(),
                "priority": priority_for(
                    title,
                    summary,
                    category
                )
            })

        if not items and source == "Routesetting education":
            print("No eligible routesetting news. Checking direct routesetter interviews.")
            publisher, alternate = alternatives[source]
            return collect_feed((publisher, category, alternate))

        print(
            f"OK: {source}: {len(items)} articles"
        )

        return True, items

    except Exception as error:
        print(f"FAILED: {source}: {error}")
        return False, []


# ============================================================
# JSON STORAGE
# ============================================================


def read_json(path):
    try:
        return json.loads(
            path.read_text(encoding="utf-8")
        )
    except Exception:
        return {}


def write_json(path, data):
    temporary = path.with_suffix(
        path.suffix + ".tmp"
    )

    temporary.write_text(
        json.dumps(
            data,
            indent=2,
            ensure_ascii=False
        ),
        encoding="utf-8"
    )

    temporary.replace(path)


# ============================================================
# NEWS COLLECTION AND TOPIC CLUSTERING
# ============================================================



def update_news():
    results = []
    successes = 0
    failed_sources = []

    # No aggregator redirects, market-tipping searches, or commercial finance feeds.
    all_feeds = FEEDS + [f for f in DISCOVERY_FEEDS if f[1] != "Finance"] + [
        ("NY Fed economics blog", "Finance", "https://libertystreeteconomics.newyorkfed.org/feed/"),
        ("Bank Underground", "Finance", "https://bankunderground.co.uk/feed/"),
        ("NIST Cybersecurity Insights", "Finance", "https://www.nist.gov/blogs/cybersecurity-insights/rss.xml"),
    ]

    print(
        f"Collecting from {len(all_feeds)} news sources."
    )

    with concurrent.futures.ThreadPoolExecutor(
        max_workers=6
    ) as executor:

        outcomes = executor.map(
            collect_feed,
            all_feeds
        )

        for feed, outcome in zip(
            all_feeds,
            outcomes
        ):
            success, items = outcome

            successes += int(success)
            results.extend(items)

            if not success:
                failed_sources.append(feed[0])

    results.extend(read_json(ROOT / "scripts" / "reviewed_briefs.json") or [])

    path = DATA / "feed.json"

    if not successes or not results:
        print(
            "No usable new articles. "
            "Preserving previous feed."
        )

        return False

    # Expand previously grouped stories so that their
    # individual source articles can be matched again.

    previous_feed = read_json(path) or {}
    existing = expand_stories(previous_feed.get("items", []))

    combined = {}

    # First pass: remove duplicate article URLs.

    for item in existing + results:
        date = parse_date(
            item.get("published")
        )

        if not date or date < (DOD_CUTOFF if item.get('category') == 'DoD · Space & Cyber' else SETTING_CUTOFF if item.get('category') == 'Climbing' and setting_topic(item.get('title')) else CUTOFF):
            continue

        if date > NOW + dt.timedelta(days=1):
            continue

        url = item.get("url", "")

        if not valid_url(url):
            continue

        normalized_url = canonical_url(url)

        item = {
            **item,
            "category": "Entertainment" if item.get("category") == "Gaming" else item.get("category"),
            "url": normalized_url
        }

        if item.get("category") == "Finance" and not finance_allowed(item):
            continue

        prior = combined.get(normalized_url)
        if prior and usable_summary(prior) and not usable_summary(item):
            item["summary"] = prior["summary"]
        combined[normalized_url] = item

    raw_articles = list(combined.values())

    def climbing_job(item):
        title = item.get("title", "")
        url = item.get("url", "")
        return bool(re.search(r"\b(climbing jobs weekly|job board|job posting|job listing|now hiring|we are hiring|is hiring|hiring alert|help wanted|apply now|career opportunity|employment opportunity)\b|/jobs?/|/job-listings?/|/classifieds/", title+" "+url, re.I))

    raw_articles = [a for a in raw_articles if a.get("category") != "Climbing" or not climbing_job(a)]

    # Second pass: consolidate different articles
    # reporting the same event.

    recover_missing(raw_articles, max_requests=48)
    articles = cluster_articles([a for a in raw_articles if a.get("category") != "Finance" or finance_allowed(a)])
    for article in articles:
        if not usable_summary(article):
            article["summary"] = ""

    articles.sort(
        key=lambda item: (
            parse_date(item["published"])
            or CUTOFF
        ),
        reverse=True
    )

    # Preserve representation across categories.

    selected = []

    categories = [
        "AI & Emerging Technology",
        "Cyber & Tech",
        "DoD · Space & Cyber",
        "Space & Aviation",
        "Climbing",
        "Entertainment",
        "Finance"
    ]

    category_counts = {}
    lane_counts = {}

    for category in categories:
        category_items = [
            item for item in articles
            if item["category"] == category
        ]

        limited = choose(category_items, category, NOW, limit=LIMITS[category])

        selected.extend(limited)

        category_counts[category] = len(limited)
        lane_counts[category] = dict(__import__("collections").Counter(item.get("editorialLane", item.get("entertainmentLane", "General")) for item in limited))

    selected.sort(
        key=lambda item: (
            parse_date(item["published"])
            or CUTOFF
        ),
        reverse=True
    )

    grouped_count = sum(
        1 for item in selected
        if item.get("sourceCount", 1) > 1
    )

    if __package__:
        from .inline_reading import enrich
    else:
        from inline_reading import enrich
    by_topic = {}
    prior = {a["url"]:a["readingParagraphs"] for a in previous_feed.get("items",[]) if a.get("url") and a.get("readingParagraphs")}
    for row in selected:
        if row["url"] in prior:
            row["readingParagraphs"] = prior[row["url"]]
        by_topic.setdefault(row.get("category"), []).append(row)
    enrich(by_topic.values(), limit=60)
    finished = dt.datetime.now(dt.timezone.utc)
    write_json(path, {
        **edition_run_metadata(previous_feed, NOW, finished, os.environ.get("GITHUB_EVENT_NAME", "unknown")),
        "generatedAt": finished.isoformat(),

        "collectionStartedAt": NOW.isoformat(),

        "latestArticleAt": (
            selected[0]["published"]
            if selected else None
        ),

        "successfulSources": successes,

        "totalSources": len(all_feeds),

        "failedSources": failed_sources,

        "rawArticleCount": len(raw_articles),

        "clusteredStoryCount": len(articles),

        "storyCount": len(selected),

        "groupedStories": grouped_count,

        "duplicatesConsolidated": (
            len(raw_articles) - len(articles)
        ),

        "categoryCounts": category_counts,
        "editorialLaneCounts": lane_counts,
        "editorialBudget": LIMITS,

        "retentionDays": WINDOW,

        "items": selected
    })

    print("")
    print("NEWS COLLECTION SUMMARY")
    print("-----------------------")

    print(
        f"Successful sources: "
        f"{successes}/{len(all_feeds)}"
    )

    print(
        f"Raw unique articles: {len(raw_articles)}"
    )

    print(
        f"Consolidated stories: {len(articles)}"
    )

    print(
        f"Duplicates consolidated: "
        f"{len(raw_articles) - len(articles)}"
    )

    print(
        f"Published stories: {len(selected)}"
    )

    print(
        f"Published multi-source stories: {grouped_count}"
    )

    for category, count in category_counts.items():
        print(f"{category}: {count}")

    if failed_sources:
        print(
            "Unavailable sources: "
            + ", ".join(failed_sources)
        )

    return True


# ============================================================
# RESEARCH ABSTRACT PROCESSING
# ============================================================


def research_bullets(abstract):
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", abstract) if len(s.strip()) > 35]
    if len(sentences) < 3:
        return []
    method = next((s for s in sentences if re.search(r"\b(propose|introduce|develop|method|approach|algorithm|framework)\b", s, re.I)), None)
    result = next((s for s in reversed(sentences) if s != method and re.search(r"\b(results|show|demonstrate|achieve|improve|reduce|outperform)\b", s, re.I)), None)
    context = next((s for s in sentences if s not in (method, result)), None)
    if not all((context, method, result)):
        return []
    return [label + ": " + shorten(s, 240) for label, s in [("Problem / context", context), ("Method", method), ("Author-reported result", result)]]


# ============================================================
# RESEARCH COLLECTION
# ============================================================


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
        seen = set()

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
            "artificial intelligence",
            "reverse engineering",
            "public key infrastructure"
        ]

        configured_interests = CONFIG.get(
            "interests", []
        )

        interests = list(dict.fromkeys(
            interests + [
                str(term).lower()
                for term in configured_interests
            ]
        ))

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

            if published > NOW + dt.timedelta(days=1):
                continue

            # Remove version suffixes for duplicate matching.

            paper_id = re.sub(
                r"v\d+$",
                "",
                urllib.parse.urlsplit(link).path
            )

            if paper_id in seen:
                continue

            seen.add(paper_id)

            title_lower = title.lower()
            abstract_lower = abstract.lower()

            # Give title matches additional weight.

            relevance = sum(
                3 if term in title_lower
                else 1 if term in abstract_lower
                else 0
                for term in interests
            )

            if relevance == 0:
                continue

            authors = [
                clean_text(
                    author.findtext(
                        "a:name",
                        namespaces=atom
                    )
                )
                for author in entry.findall(
                    "a:author",
                    atom
                )
            ]

            bullets = research_bullets(abstract)
            if len(bullets) != 3:
                continue

            papers.append({
                "title": title,
                "url": link,
                "source": "arXiv preprint",
                "published": published.isoformat(),
                "authors": authors,
                "bullets": bullets,
                "summary": shorten(abstract, 360),
                "abstractText": abstract,
                "summaryType": "Extractive abstract highlights",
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

        selected = papers[:min(count, 3)]

        if selected:
            write_json(
                DATA / "research.json",
                {
                    "generatedAt": dt.datetime.now(
                        dt.timezone.utc
                    ).isoformat(),

                    "selectionMethod":
                        "Weighted keyword relevance and recency",

                    "summaryMethod":
                        "Short extracts from author abstracts",

                    "peerReviewStatus":
                        "Preprints; peer review not verified",

                    "items": selected
                }
            )

            print(
                f"Published {len(selected)} research papers."
            )

        else:
            print(
                "No research matches. "
                "Preserving prior data."
            )

    except Exception as error:
        print(
            f"Research collection failed: {error}"
        )


# ============================================================
# CLIMBING COMPETITION RECORDS
# ============================================================


def update_competitions():
    # Verified competition listings are maintained separately.
    #
    # Discovery articles are collected automatically through
    # the climbing news feeds.
    #
    # Registration fees, dates, eligibility and registration
    # URLs must be verified before becoming structured records.

    path = DATA / "competitions.json"

    if not path.exists():
        write_json(path, {
            "generatedAt": dt.datetime.now(
                dt.timezone.utc
            ).isoformat(),

            "region": CONFIG.get(
                "climbingRegion",
                ["Colorado Front Range"]
            ),

            "items": []
        })

    existing = read_json(path)
    count = len(existing.get("items", []))

    print(
        f"Preserved {count} verified competition records."
    )

    print(
        "Additional competition discovery is available "
        "in the climbing news feed."
    )


# ============================================================
# MAIN EXECUTION
# ============================================================


def update_art_collection():
    """Append public-domain museum records, preserving existing exhibit order."""
    path = DATA / "art-collection.json"
    items = read_json(path).get("items", [])
    if not isinstance(items, list):
        items = []
    if len(items) >= 150:
        return
    artists = [
        ("Claude Monet", "Impressionism", "Look for the shifting light, broken brushwork, and atmospheric color typical of Monet’s work."),
        ("Vincent van Gogh", "Post-Impressionism", "Look for expressive color, directional brushwork, and the emotional character of the composition."),
        ("Henri de Toulouse-Lautrec", "Editorial illustration", "Look for simplified silhouettes, cropping, and the graphic vocabulary of fin-de-siècle Paris.")
    ]
    known = {a.get("id") for a in items}
    new = []
    fields = "id,title,artist_title,date_display,medium_display,short_description,image_id,is_public_domain"
    for artist, movement, note in artists:
        try:
            url = "https://api.artic.edu/api/v1/artworks/search?" + urllib.parse.urlencode({"q": artist, "fields": fields, "limit": 100})
            request = urllib.request.Request(url, headers={"User-Agent": "The Ti Times public-domain educational art gallery"})
            with urllib.request.urlopen(request, timeout=15) as response:
                records = json.load(response).get("data", [])
            for record in sorted(records, key=lambda row: row.get("id", 0)):
                title = record.get("title") or ""
                if (record.get("artist_title") != artist or not title or "the bedroom" in title.lower()
                    or not record.get("is_public_domain") or not record.get("image_id")):
                    continue
                key = "aic-" + str(record["id"])
                if key in known:
                    continue
                description = html.unescape(re.sub(r"<[^>]*>", "", record.get("short_description") or "")).strip()
                if len(description) > 450:
                    description = description[:450].rsplit(" ", 1)[0] + "…"
                new.append({"id": key, "title": title, "artist": artist, "date": record.get("date_display") or "Date not supplied",
                    "medium": record.get("medium_display") or "Medium not supplied", "movement": movement,
                    "note": description or note, "url": "https://www.artic.edu/iiif/2/" + record["image_id"] + "/full/843,/0/default.jpg",
                    "source": "https://www.artic.edu/artworks/" + str(record["id"])})
                known.add(key)
        except Exception as exc:
            print("Art collection source unavailable for", artist, str(exc)[:100])
    if new:
        # Round-robin by artist so subsequent daily features remain varied.
        lanes = [[record for record in new if record["artist"] == artist] for artist, _, _ in artists]
        for n in range(max(map(len, lanes), default=0)):
            for lane in lanes:
                if n < len(lane):
                    items.append(lane[n])
        write_json(path, {"items": items[:180]})
        print("Art collection contains", len(items[:180]), "museum records.")
    else:
        print("Preserving current art collection.")

def main():
    print("")
    print("========================================")
    print("THE TI TIMES | AUTOMATED COLLECTION")
    print("========================================")
    print(f"Started: {NOW.isoformat()}")
    print(f"Retention window: {WINDOW} days")
    print("")

    success = update_news()

    print("")
    print("Collecting research selections...")
    update_research()

    print("")
    print("Checking competition records...")
    update_competitions()
    update_art_collection()

    print("")
    print("========================================")

    if not success:
        print(
            "News collection did not produce usable updates."
        )

        print(
            "Previous published news data has been preserved."
        )

        raise SystemExit(1)

    print("Collection completed successfully.")

    print(
        "Finished: "
        + dt.datetime.now(
            dt.timezone.utc
        ).isoformat()
    )

    print("========================================")


if __name__ == "__main__":
    main()
