"""Short in-place reading excerpts for public, directly linked news pages."""
import concurrent.futures
import re
import urllib.parse
import urllib.request
from html.parser import HTMLParser

HOSTS = set("""www.embedded.com embedded.com arxiv.org pcgamer.com thehackernews.com bleepingcomputer.com gripped.com climbing.com
climbingbusinessjournal.com federalnewsnetwork.com federalreserve.gov nasa.gov bea.gov
defensescoop.com spacenews.com space.com securityweek.com therecord.media cisa.gov
npr.org bbc.co.uk bbc.com apnews.com en.chessbase.com chess.com fortnite.com
chessbase.com fide.com quantstart.com greatergood.berkeley.edu huggingface.co
defense.gov spaceforce.mil spacecom.mil faa.gov nist.gov spectrum.ieee.org
theverge.com arstechnica.com worldclimbing.com usaclimbing.org""".split())

def allowed(value):
    try:
        u = urllib.parse.urlsplit(value)
        return (u.scheme == "https" and not u.username and not u.password
                and u.port in (None,443) and (u.hostname or "").removeprefix("www.") in HOSTS
                and u.path not in ("", "/") and "\\" not in value)
    except (ValueError, TypeError):
        return False

class Redirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if allowed(newurl):
            return super().redirect_request(req, fp, code, msg, headers, newurl)
        return None

class Paragraphs(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.buffer = None
        self.tag = None
        self.skip = []
        self.blocked = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta" and (a.get("name") or "").lower() in ("robots","googlebot") and re.search(r"nosnippet|noindex|max-snippet", a.get("content") or "", re.I):
            self.blocked = True
        if tag in ("nav","aside","script","style","footer","noscript","form","template","button","svg") or (tag in ("div","section") and ("hidden" in a or "data-nosnippet" in a or a.get("aria-hidden")=="true")):
            self.skip.append(tag)
        if not self.skip and tag in ("p","h1"):
            self.buffer, self.tag = [], tag

    def handle_data(self, data):
        if self.buffer is not None and not self.skip:
            self.buffer.append(data)

    def handle_endtag(self, tag):
        if self.skip:
            if tag == self.skip[-1]:
                self.skip.pop()
            return
        if tag == self.tag and self.buffer is not None:
            self.parts.append((tag," ".join("".join(self.buffer).split())))
            self.buffer = self.tag = None

def extract(raw,title):
    parser = Paragraphs()
    parser.feed(raw)
    if parser.blocked or re.search(r'"isAccessibleForFree"\s*:\s*"?false|class="[^"]*paywall[^"]*"', raw, re.I):
        return []
    def terms(s):
        return set(re.findall(r"[a-z0-9]{4,}",s.lower()))-{"this","that","with","from","their","what","will","have","your","about"}
    topic = terms(title)
    matched = False
    result = []
    size = 0
    for tag,line in parser.parts:
        if tag == "h1":
            matched = len(topic & terms(line)) >= max(2,len(topic)*0.5)
            continue
        if len(line)<55 or not re.search(r'[.!?]["”’)]?$',line) or line==title:
            continue
        if re.search(r'newsletter|cookie|advertisement|subscribe|sign up|all rights reserved|affiliate|purchase through|enable javascript|privacy policy|click here|log in|sign in|email address|follow us|read more|related stories|free trial|https?://|<[^>]+>',line,re.I):
            continue
        if not result and len(topic & terms(line)) < (1 if matched else 2):
            continue
        if line in result:
            continue
        if size + len(line.split()) > 110:
            if not result:
                continue
            break
        result.append(line)
        size += len(line.split())
        if len(result)==3:
            break
    return result

def fetch(url,title):
    if not allowed(url):
        return []
    try:
        req = urllib.request.Request(url,headers={"User-Agent":"NewspaperReader/1.0 (public news excerpts)","Accept":"text/html"})
        with urllib.request.build_opener(Redirect()).open(req,timeout=4) as res:
            if not allowed(res.geturl()) or res.headers.get_content_type()!="text/html" or res.headers.get("X-Robots-Tag"):
                return []
            raw=res.read(800000).decode("utf-8","replace")
        if url.startswith("https://arxiv.org/abs/"):
            block = re.search(r'<blockquote class="abstract[^"]*">(.*?)</blockquote>', raw, re.S)
            if block:
                from html import unescape
                abstract = " ".join(unescape(re.sub(r"<[^>]+>", " ", block.group(1))).split()).removeprefix("Abstract:").strip()
                if 120 <= len(abstract) <= 8000:
                    return [abstract]
            return []
        return extract(raw,title)
    except Exception:
        return []

def enrich(groups,limit=36):
    work = {}
    groups = [list(g) for g in groups]
    for i in range(max(map(len,groups),default=0)):
        for group in groups:
            if i>=len(group):
                continue
            item=group[i]
            url=item.get("url","")
            if item.get("abstractText") or item.get("readingParagraphs") or item.get("editorial") or not allowed(url) or not item.get("title"):
                continue
            if len(work)<limit:
                work.setdefault(url,item)
        if len(work)>=limit:
            break
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        jobs={pool.submit(fetch,url,item["title"]):item for url,item in work.items()}
        count = 0
        for job in concurrent.futures.as_completed(jobs):
            item=jobs[job]
            lines=job.result()
            if lines and len(" ".join(lines))>len(item.get("summary") or ""):
                if item["url"].startswith("https://arxiv.org/abs/"):
                    item["abstractText"]=lines[0]
                else:
                    item["readingParagraphs"]=lines
                count+=1
    print("Inline article excerpts:",count,"of",len(work),"direct reports")
