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

if __package__:
    from .finance_policy import allowed as finance_allowed
else:
    from finance_policy import allowed as finance_allowed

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
    "Troy Hunt": "https://www.troyhunt.com/rss/",
    "Malwarebytes Labs": "https://www.malwarebytes.com/blog/feed/index.xml",
    "Cloudflare Blog": "https://blog.cloudflare.com/rss/",
    "Microsoft Security Blog": "https://www.microsoft.com/en-us/security/blog/feed/",
    "EFF Deeplinks": "https://www.eff.org/rss/updates.xml",
    "Dark Reading": "https://www.darkreading.com/rss.xml",
    "Infosecurity Magazine Opinion": "https://www.infosecurity-magazine.com/rss/opinions/",
    "CSO": "https://www.csoonline.com/feed/",
    "NASASpaceflight": "https://www.nasaspaceflight.com/feed/",
    "Universe Today": "https://www.universetoday.com/rss.xml",
    "SpacePolicyOnline": "https://spacepolicyonline.com/feed/",
    "Ars Technica Space": "https://arstechnica.com/space/feed/",
    "Cranky Flier": "https://crankyflier.com/feed/",
    "One Mile at a Time": "https://onemileatatime.com/feed/",
    "The Air Current": "https://theaircurrent.com/feed/",
    "FLYING": "https://www.flyingmag.com/feed/",
    "Latent Space": "https://latent.space/feed",
    "AI as Normal Technology": "https://www.normaltech.ai/feed",
    "Understanding AI": "https://www.understandingai.org/feed",
    "Dwarkesh Podcast": "https://www.dwarkesh.com/feed",
    "Climbing": "https://www.climbing.com/feed/?scope=anon",
    "Climbing Business Journal": "https://climbingbusinessjournal.com/feed/",
    "ExplorersWeb": "https://explorersweb.com/feed/",
    "Fanatic Climbing": "https://fanatic-climbing.com/feed/",
    "Climbing News": "https://www.climbing.com/news/feed/?scope=anon",
    "Payload": "https://payloadspace.com/feed/",
    "Air Facts Journal": "https://airfactsjournal.com/feed/",
    "Security Boulevard": "https://securityboulevard.com/feed/",
    "404 Media": "https://www.404media.co/rss/",
    "Cisco Talos Blog": "https://blog.talosintelligence.com/rss/",
    "Bouldering Project": "https://boulderingproject.com/feed/",
    "CBJ Routesetting": "https://climbingbusinessjournal.com/category/routesetting/feed/",
    "Alpinist": "https://alpinist.com/feed/",
    "AI Policy Perspectives": "https://www.aipolicyperspectives.com/feed",
    "Exponential View": "https://www.exponentialview.co/feed",
    "NIST Cybersecurity Insights": "https://www.nist.gov/blogs/cybersecurity-insights/rss.xml",
    "Bank Underground": "https://bankunderground.co.uk/feed/",
    "European Central Bank Blog": "https://www.ecb.europa.eu/rss/blog.html",
    "Federal Reserve research": "https://www.federalreserve.gov/feeds/feds_notes.xml",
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
            date = timestamp(item.findtext("pubDate") or item.findtext("published") or item.findtext("date") or item.findtext("updated") or "")
            url = next((n.get("href") or n.text or "" for n in item.findall("link")
                        if n.get("rel", "alternate") == "alternate"), "").strip()
            if not timedelta() <= now - date <= WINDOW or domain(url) != domain(FEEDS[name]):
                continue
            if not urlsplit(url).path.strip("/") or re.search(r"[\s\\]", url):
                continue
            title = re.sub(r"^[^\w\"“‘(]+ ", "", plain(item.findtext("title") or ""))
            if not title or (name == "Security Boulevard" and re.search(r"\b(?:launches|unveils|expands|announces)\b", title, re.I)):
                continue
            if re.search(
                r"^(Quoting |Reading List|Latest open artifacts|Weekly Research Recap|\[AINews\])"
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
    # Defensive security, privacy, and policy
    "Apple security updates": r"(?:apple|ios|iphone|macos).{0,42}(?:zero.day|security update|patches|spyware)",
    "Software supply chains": r"software supply.chain|supply.chain (?:attack|security|compromise)|pymilvus|package registry|malicious (?:npm|pypi) packages?",
    "Identity security": r"passkeys?|multifactor authentication|multi.factor authentication|two.factor authentication|phishing.resistant|2fa",
    "AI and cyber defense": r"ai.powered (?:cyber)?attacks?|ai.enabled cyber|cybersecurity (?:and|with) ai|ai (?:for|in) cybersecurity|gpt.6\.2 cyber|cyber.critical models?",
    "Critical infrastructure": r"critical infrastructure|industrial control systems?|operational technology security",
    "Federal cybersecurity": r"federal cyber(?:security| defense)|national cyber(?:security)? strategy|pentagon.{0,20}cyber|cyber force",
    "Post-quantum migration": r"post.quantum.{0,40}(?:migration|rollout|transition|readiness)|pqc migration|cryptographic agility",
    "USPS breach": r"usps|u\.s\. postal service",
    "Incident response": r"incident response|cyber resilience|breach response",
    "Data privacy": r"data brokers?|location tracking|surveillance advertising",
    "Patch management": r"patch management|patch tuesday|vulnerability management",
    # Spaceflight and aviation
    "International Space Station": r"international space station|iss|crew dragon",
    "Orbital data centers": r"orbital data centers?|data centers in space",
    "Starship": r"starship|super heavy booster",
    "Moon base": r"moon base|lunar base|lunar outpost",
    "Earth observation": r"earth observation|terra satellite|earth.monitoring satellites?",
    "Mars exploration": r"mars (?:lander|mission|rover|helicopter)|skyfall mission",
    "Launch operations": r"launch cadence|launch capacity|launch delays?|launch crunch",
    "Air traffic control": r"air traffic control(?:lers?)?|atc staffing",
    "Flight safety": r"runway incursion\w*|runway safety|near.miss(?:es)?",
    "Pilot training": r"pilot training|flight training|flight instructor\w*",
    "Airline loyalty": r"frequent.flyer|airline (?:miles|loyalty)|award availability",
    "Airline fares": r"airfares?|baggage fees?|basic economy",
    "Electric aviation": r"evtol|electric aircraft|electric aviation",
    # Climbing
    "Ice climbing": r"ice climb\w*",
    "Climbing access": r"climbing access|crag closures?|access fund",
    "Mixed climbing": r"mixed (?:climbs?|climbing|routes?)",
    "Trad climbing": r"trad (?:climb\w*|routes?)|5\.14[a-d] trad|traditional climbing",
    "Elite bouldering grades": r"v(?:17|18|19|20)|9a\+? (?:boulder|bloc)|9a\+ (?:du|à|en)",
    "Yosemite climbing": r"yosemite|el capitan",
    "Climbing gyms": r"(?:bouldering|climbing) gyms?",
    "Climbing coaching": r"climbing coaches|climbing coach|climbingcoaches|climbing coaching",
    "Climbing participation": r"try climbing|new climbers|first.time climbers",
    "Bank payments": r"payment systems?|interbank payments?|payment rails?|liquidity transfers?",
    "Digital money": r"stablecoins?|tokenized (?:deposits|money)|digital euro",
    "Deposit insurance": r"deposit insurance|insured deposits?",
    "Monetary policy transmission": r"monetary (?:policy|shocks?)|policy transmission|fomc",
    # Household finance and economic literacy
    "Fed rate decisions": r"fomc|federal open market committee|fed(?:eral reserve)? (?:rate|cuts|holds|meeting)|overnight interest rates?|monetary policy",
    "Household spending": r"household spending|consumer spending|personal (?:consumption expenditures|income and outlays)",
    "Economic growth": r"gdp|gross domestic product",
    "Savings accounts": r"high.yield savings|savings accounts?|savings rates?",
    "Retirement saving": r"401\(k\)|401k|roth ira|retirement savings?|retirement accounts?",
    "Index investing": r"index funds?|passive investing|index investing",
    "Housing costs": r"mortgage rates?|rent vs.? buy|rent or buy|housing affordability",
    "Credit card debt": r"credit card (?:debt|interest|balances?)",
    "Emergency savings": r"emergency funds?|emergency savings",
    "Student loans": r"student loans?|student debt",
    "Budgeting": r"budgeting|budget apps?|household budget",
    # AI research and applications
    "AI in science": r"biologists.{0,15}ai|ai (?:in|for|and) science|ai (?:in|for) (?:biology|research)|ai.scientists?|ai.{0,15}scientific discovery",
    "AI oversight": r"human oversight|human.in.the.loop|ai governance|ai audits?",
    "AI in medicine": r"ai in (?:healthcare|medicine)|medical ai|clinical ai",
    "Open models": r"open.weight models?|open.source (?:llms?|ai models?)",
    "AI progress": r"ai progress|pace of ai|ai (?:slowdown|plateau)|scaling laws",
    "AI agents": r"ai agents?|agentic (?:ai|systems|workflows)|agent[- ](?:mediated|generated|harness|written)|coding agents?|agent[- ]mode",
    "AI in games": r"fortnite ai|ai (?:in|for) (?:video )?games|ai[- ]generated (?:skins|game assets)",
    "AI coding tools": r"vibe[ -]coding|coding agents?|claude code|codex|ai coding|ai[- ]assisted coding",
    "Model evaluation": r"ai benchmarks?|llm benchmarks?|model evals?|model evaluation|evaluating (?:llms|models)",
    "AI inference": r"inference|vllm",
    "Data centers": r"(?<!orbital )data cent(?:er|re)s?(?! in space)",
    "AI hardware": r"ai chips?|gpus?|ai accelerators?|ai hardware",
    "Memory chips": r"dram|hbm|memory chips?|micron technology",
    "Ransomware": r"ransomware",
    "Lunar exploration": r"artemis(?! accords)|moon landing|lunar (?:mission|lander|exploration|orbit)|moon base",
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
    "Blindfolded cubing": r"[345]bld|multi.?bld|blindfolded (?:solving|world record|national record)|cubes blindfolded|[345][×x][345] blindfolded",
}
ENTITIES = ("OpenAI", "Anthropic", "Nvidia", "Claude", "ChatGPT", "Gemini", "Qwen", "DeepSeek",
                "Starliner", "SpaceX", "Fortnite", "Roblox", "VMware", "Barracuda", "Carlsen",
                "Gukesh", "Sindarov", "Nakamura", "Praggnanandhaa", "Yiheng Wang", "Max Park", "Niemann", "Firouzja", "Abdusattorov",
            "Goryachkina", "Caruana", "Erigaisi", "Keymer", "GothamChess", "Kasparov", "Karpov",
            "Connor Herson", "Jakob Schubert", "Janja Garnbret", "Aidan Roberts", "Adam Ondra",
            "Michaela Kiersch", "Will Bosi", "Alex Megos", "CMMC", "Keycloak", "MobileBackup", "Barracuda ESG", "Mitel", "Drupal",
            "Boeing 737", "Boeing 777X", "Airbus A320", "Airbus A350", "FAA", "NTSB")
for subject in ENTITIES:
    TOPICS[subject] = re.escape(subject) + (r"\d*" if subject == "Qwen" else "")
HEADLINE_ONLY = set(ENTITIES) | {"Climbing gyms", "Yosemite climbing", "Trad climbing", "Elite bouldering grades",
                                 "Economic growth", "Data centers"}
RULES = {key: re.compile(r"\b(?:" + pattern + r")\b", re.I) for key, pattern in TOPICS.items()}


def features(title, intro):
    return {key: 2 if rule.search(title) else 1 for key, rule in RULES.items()
            if rule.search(title) or rule.search(intro)}


def key(value):
    return " ".join(re.findall(r"\w+", value.casefold()))


def match(story, posts, usage=None):
    usage = usage or {}
    title = story.get("title") or ""
    topics = features(title, (story.get("summary") or story.get("description") or "")[:320])
    originals = [story] + [s for s in story.get("sources") or [] if isinstance(s, dict)]
    publishers = {domain(s.get("url") or "") for s in originals}
    titles = {key(s.get("title") or "") for s in originals} - {""}
    candidates = []
    for post in posts:
        if not topics.keys() & post["topics"].keys():
            continue
        if story.get("category") == "Finance" and not finance_allowed(post):
            continue
        if domain(post["url"]) in publishers or key(post["source"]) == key(story.get("source") or ""):
            continue
        if any(t in key(post["title"]) or key(post["title"]) in t for t in titles):
            continue
        shared = [k for k in topics if k in post["topics"] and topics[k]+post["topics"][k] >= 3
                  and (k not in HEADLINE_ONLY or topics[k] == post["topics"][k] == 2)]
        # Avoid adjacent products, PR announcements, and company-only matches.
        if shared == ["SpaceX"] and ("International Space Station" in topics or "Starship" in topics):
            continue
        if len(shared) == 1 and shared[0] in {"OpenAI", "Anthropic", "FAA", "NTSB"}:
            continue
        if shared == ["AI agents"] and post["source"] in {
            "Dark Reading", "Security Boulevard", "CSO", "Microsoft Security Blog"
        } and not re.search(r"security|cyber|defen[cs]e", title, re.I):
            continue
        if shared:
            shared.sort(key=lambda k: topics[k]+post["topics"][k], reverse=True)
            score = sum(topics[k]+post["topics"][k] for k in shared)
            candidates.append((score, post["published"], shared[0], post))
    picks = []
    # Spread equally strong matches across different writers in the same edition.
    ranked = sorted(candidates, key=lambda c: (c[0], -usage.get(c[3]["url"], 0), c[1]), reverse=True)
    for _, _, subject, post in ranked:
        if any(domain(p["url"]) == domain(post["url"]) or key(p["title"]) == key(post["title"]) for p in picks):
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
                post["topics"] = features(post["title"], post["intro"])
                posts.append(post)

    results, usage = {}, {}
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
                if url in results:
                    continue
                picks = match(story, posts, usage)
                for old in previous.get(url, []):
                    if (len(picks) < 2 and old["source"] in failed
                            and (story.get("category") != "Finance" or finance_allowed(old))
                            and timedelta() <= now - timestamp(old["published"]) <= WINDOW
                            and domain(old["url"]) == domain(FEEDS[old["source"]])
                            and not any(domain(p["url"]) == domain(old["url"]) for p in picks)):
                        picks.append(old)
                if picks:
                    results[url] = picks
                    for pick in picks:
                        usage[pick["url"]] = usage.get(pick["url"], 0) + 1
    print(f"{len(posts)} recent posts, {len(failed)} unavailable feeds, {len(results)} matched articles")
    output.write_text(json.dumps({"byUrl": results}, ensure_ascii=False, indent=2, sort_keys=True) + "\n")


if __name__ == "__main__":
    collect()