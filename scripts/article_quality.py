"""Evidence gate for news briefs. A headline is not a summary."""
import concurrent.futures
import html
import re
import urllib.parse
import urllib.request
from html.parser import HTMLParser

STOP = set('the and for with from that this into was were has have are its their about over after before more new news article read source com www'.split())
BOILERPLATE = re.compile(r'cookie (?:policy|consent)|all rights reserved|subscribe to (?:our|the)|sign up for (?:our|the)|enable javascript|access denied|verify (?:that )?you are human|^(?:read|open|visit) the original|^source (?:text|summary) unavailable|^reading context:|^the post .+ appeared first', re.I)

def clean(s):
    return ' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', str(s or ''))).split())

def words(s):
    return set(re.findall(r'[a-z0-9]{3,}', clean(s).lower())) - STOP

def usable_summary(row, value=None):
    s = clean(row.get('summary') if value is None else value)
    return bool(len(s.split()) >= 8 and len(words(s) - words(row.get('title')) - words(row.get('source'))) >= 5 and not BOILERPLATE.search(s))

def excerpt(row, value):
    s = clean(value)
    if not usable_summary(row, s):
        return ''
    tokens = s.split()
    out = ' '.join(tokens[:25]) + ('…' if len(tokens) > 25 else '')
    return out if usable_summary(row, out) else ''

# Explicit public publisher domains. Never resolve arbitrary discovery
# redirects, credentials, ports, or user-supplied destinations in this job.
PUBLISHERS = frozenset('''
thehackernews.com bleepingcomputer.com securityweek.com darkreading.com cisa.gov
nist.gov defensescoop.com meritalk.com federalnewsnetwork.com defenseone.com technologyreview.com defense.gov spaceforce.mil spacecom.mil space.com nasa.gov faa.gov
gripped.com climbing.com climbingbusinessjournal.com ukclimbing.com rockandice.com
pcgamer.com playstation.com xbox.com variety.com deadline.com hollywoodreporter.com
torontofilmcritics.com firstshowing.net nintendo.com ea.com ubisoft.com
newsroom.2k.com fortnite.com minecraft.net arxiv.org federalreserve.gov
openai.com anthropic.com deepmind.google huggingface.co apnews.com reuters.com npr.org nytimes.com washingtonpost.com bbc.com bbc.co.uk cnbc.com abcnews.com cbsnews.com wired.com theverge.com ft.com thewrap.com people.com vulture.com theguardian.com indiewire.com theplaylist.net rogerebert.com ign.com gamespot.com eurogamer.net therecord.media krebsonsecurity.com arstechnica.com spectrum.ieee.org nvidia.com blogs.nvidia.com usaclimbing.org worldclimbing.com accessfund.org spacenews.com bls.gov bea.gov investor.gov consumerfinance.gov sec.gov
'''.split())

def trusted_url(url):
    try:
        u = urllib.parse.urlsplit(url)
        h = u.hostname or ''
        return u.scheme == 'https' and not u.username and not u.password and u.port in (None, 443) and any(h == p or h == 'www.' + p or h in ('blog.playstation.com', 'news.xbox.com', 'www.newsroom.2k.com', 'www.spaceforce.mil') for p in PUBLISHERS)
    except ValueError:
        return False

class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not trusted_url(newurl):
            return None
        return super().redirect_request(req, fp, code, msg, headers, newurl)

class Descriptions(HTMLParser):
    def __init__(self):
        super().__init__()
        self.values = {}
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        key = (a.get('property') or a.get('name') or '').lower()
        if tag == 'meta' and key in ('og:description', 'description', 'twitter:description'):
            self.values[key] = a.get('content') or ''

def metadata_summary(row):
    url = row.get('url', '')
    if not trusted_url(url):
        return ''
    try:
        req = urllib.request.Request(url, headers={'User-Agent':'TiTimes/1.0 (publisher metadata digest)', 'Accept':'text/html'})
        with urllib.request.build_opener(SafeRedirect()).open(req, timeout=5) as response:
            if not trusted_url(response.geturl()) or response.headers.get_content_type() != 'text/html':
                return ''
            parser = Descriptions()
            parser.feed(response.read(262144).decode('utf-8', 'replace'))
        for key in ('og:description', 'description', 'twitter:description'):
            s = excerpt(row, parser.values.get(key))
            if s:
                return s
    except Exception:
        pass
    return ''

def recover_missing(rows, max_requests=24, fetch=metadata_summary):
    """Bounded retry of recent direct sources; preserve publisher attribution."""
    pending = [r for r in rows if not usable_summary(r) and trusted_url(r.get('url', ''))]
    pending.sort(key=lambda r: (r.get('published', ''), r.get('priority') in ('critical','timeSensitive')), reverse=True)
    # Interleave categories so one busy feed cannot use the entire budget.
    buckets = {}
    for row in pending:
        buckets.setdefault(row.get('category'), []).append(row)
    chosen = []
    while buckets and len(chosen) < max_requests:
        for key in list(buckets):
            chosen.append(buckets[key].pop(0))
            if not buckets[key]:
                del buckets[key]
            if len(chosen) >= max_requests:
                break
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        for row, value in zip(chosen, pool.map(fetch, chosen)):
            if usable_summary(row, value):
                row['summary'] = value
    return rows

def digest_candidates(rows):
    """Use substantive coverage, except urgent alerts which must remain visible."""
    return [r for r in rows if usable_summary(r) or r.get('priority') in ('critical','timeSensitive')]
