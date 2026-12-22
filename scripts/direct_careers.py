"""Public employer listings for Job Watch. No account data or search terms."""
import concurrent.futures
import datetime
import html
import json
import re
import time
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit, urljoin
from urllib.request import Request, urlopen

WORKDAY_SITES = [
    ('crowdstrike', 'wd5', 'crowdstrikecareers', 'CrowdStrike'),
    ('sierraspace', 'wd1', 'Sierra_Space_External_Career_Site', 'Sierra Space'),
]
PAGES = {
    'Palantir': 'https://jobs.lever.co/palantir/',
    'Shield AI': 'https://jobs.ashbyhq.com/shield',
    'Lunar Outpost': 'https://lunaroutpost.bamboohr.com/careers',
    'Redwire': 'https://careers.rdw.com/jobs/search',
}
for tenant, host, site, name in WORKDAY_SITES:
    PAGES[name] = f'https://{tenant}.{host}.myworkdayjobs.com/{site}'


def fetch(url, body=None, raw=False):
    request = Request(url, json.dumps(body).encode() if body is not None else None,
                      headers={'User-Agent': 'Mozilla/5.0 NewspaperCareers/1.0',
                               'Accept': 'text/html' if raw else 'application/json',
                               'Content-Type': 'application/json', 'Accept-Language': 'en-US'})
    with urlopen(request, timeout=12) as response:
        return response.read(3000000).decode('utf8', 'replace') if raw else json.load(response)


def plain(value):
    return ' '.join(html.unescape(re.sub('<[^>]*>', ' ', value or '')).split())


def redwire(page):
    links = list(re.finditer(r"""<a\b[^>]*?\bhref=["']((?:https://careers\.rdw\.com)?/jobs/[^"'?#]+)[^"']*["'][^>]*>(.*?)</a>""", page, re.I | re.S))
    for i, link in enumerate(links):
        title = plain(link[2])
        if not title or title.lower() in ('read more', 'view job') or urlsplit(link[1]).path.startswith('/jobs/search/') or link[1].endswith('/search'):
            continue
        section = page[link.end():links[i+1].start() if i+1 < len(links) else link.end()+4000]
        places = [plain(x) for x in re.findall(r'<li\b[^>]*>(.*?)</li>', section, re.I | re.S)]
        location = ' / '.join(x for x in places if ',' in x or x == 'Remote')
        yield title, location, urljoin(PAGES['Redwire'], link[1]), ''


def collect(name):
    page = PAGES[name]
    jobs = {}
    expected = None
    deadline = time.monotonic() + 165

    def add(title, location, url, posted=''):
        parsed = urlsplit(url)
        if not title or parsed.scheme != 'https' or parsed.netloc != urlsplit(page).netloc:
            return
        location = re.sub(r'\b(CO|WA|IL)\b', lambda m: m[0]+' ('+dict(CO='Colorado', WA='Washington', IL='Illinois')[m[0]]+')', location or '')
        jobs[url] = dict(company=name, title=plain(title), location=location, url=url,
                         source='Employer careers', posted=(posted or '')[:10])

    try:
        if name == 'Palantir':
            data = fetch('https://api.lever.co/v0/postings/palantir?mode=json')
            expected = len(data)
            for row in data:
                cat = row['categories']
                add(row['text'], ' / '.join(cat.get('allLocations') or [cat.get('location') or '']), row['hostedUrl'])
        elif name == 'Shield AI':
            data = [x for x in fetch('https://api.ashbyhq.com/posting-api/job-board/shield')['jobs'] if x.get('isListed', True)]
            expected = len(data)
            for row in data:
                locations = [row.get('location')] + [x.get('location') for x in row.get('secondaryLocations') or []]
                add(row['title'], ' / '.join(filter(None, locations)), row['jobUrl'], row.get('publishedAt'))
        elif name == 'Lunar Outpost':
            data = fetch(page+'/list')
            expected = data['meta']['totalCount']
            for row in data['result']:
                loc = row.get('location') or {}
                add(row['jobOpeningName'], ', '.join(filter(None, [loc.get('city'), loc.get('state')])), page+'/'+str(row['id']))
        elif name == 'Redwire':
            # Redwire may serve overlapping pages during a listing change.
            # Follow the displayed range even if an entire page is repeated.
            pending = []
            for number in range(1, 51):
                if time.monotonic() > deadline:
                    break
                if number > 1:
                    time.sleep(11)
                body = fetch(page+'?page='+str(number), raw=True)
                items = list(redwire(body))
                for item in items:
                    add(*item)
                count = re.search(r'Displaying\s+([\d,]+)\s*[-–]\s*([\d,]+)\s+of\s+([\d,]+)', plain(body), re.I)
                if count:
                    start, end, expected = (int(v.replace(',', '')) for v in count.groups())
                    if len(items) < end-start+1 or (number > 1 and start == 1):
                        pending.append(number)
                    if end >= expected or (number > 1 and start == 1):
                        break
                else:
                    pending.append(number)
                    if expected is None or number >= (expected+9)//10:
                        break
            if expected is not None and len(jobs)<expected and not pending:
                # Recheck overlapping ranges when pagination shifted.
                pending = list(range(1,number+1))
            for number in pending:
                if time.monotonic()+6 > deadline:
                    break
                time.sleep(6)
                for item in redwire(fetch(page+'?page='+str(number), raw=True)):
                    add(*item)
                if len(jobs)==expected:
                    break
        else:
            origin, site = page.rsplit('/', 1)
            api = origin+'/wday/cxs/'+urlsplit(origin).hostname.split('.')[0]+'/'+site+'/jobs'
            for offset in range(0, 2000, 20):
                before = len(jobs)
                payload = dict(limit=20, offset=offset, appliedFacets={}, searchText='')
                if offset:
                    time.sleep(1.6)
                try:
                    data = fetch(api, payload)
                except HTTPError as err:
                    if err.code != 429:
                        raise
                    delay = err.headers.get('Retry-After') or '15'
                    if not delay.isdecimal() or time.monotonic()+int(delay) > deadline:
                        raise
                    time.sleep(max(1, int(delay)))
                    data = fetch(api, payload)
                if not data.get('jobPostings') and offset and time.monotonic()+20 < deadline:
                    time.sleep(20)
                    data = fetch(api, payload)
                if offset == 0:
                    expected = data['total']
                for row in data['jobPostings']:
                    path = row.get('externalPath') or ''
                    if path.startswith('/job/'):
                        add(row.get('title'), row.get('locationsText'), origin+'/en-US/'+site+path)
                if offset+20 >= expected or not data['jobPostings'] or time.monotonic() > deadline:
                    break
        status = 'collected' if jobs and len(jobs) == expected else 'partial' if jobs else 'empty' if expected == 0 else 'unavailable'
    except Exception as exc:
        status = 'partial' if jobs else 'unavailable'
        print('Employer check', name, type(exc).__name__, getattr(exc, 'code', ''))
    print('Direct careers', name, len(jobs), '/', expected, status, flush=True)
    return dict(name=name, url=page, status=status, count=len(jobs)), list(jobs.values())


if __name__ == '__main__':
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(collect, PAGES))
    snapshot = dict(updated=datetime.datetime.now(datetime.timezone.utc).isoformat(),
                    sources=[s for s, _ in results], jobs=[j for _, rows in results for j in rows])
    dest = Path('dist/data/direct-careers.json')
    dest.parent.mkdir(exist_ok=True, parents=True)
    dest.write_text(json.dumps(snapshot))
