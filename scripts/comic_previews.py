"""Collect publisher-supplied public preview URLs. No comic images are stored."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo
import json

class Metadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.fields = {}

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'meta':
            self.fields[a.get('property') or a.get('name')] = a.get('content') or ''

def preview(url):
    try:
        with urlopen(Request(url, headers={'User-Agent':'TiTimes/1.0 (public link previews)'}), timeout=5) as page:
            if page.geturl().rstrip('/') != url:
                return None
            parser = Metadata()
            parser.feed(page.read(1100000).decode('utf-8',errors='replace'))
        fields = parser.fields
        img = urljoin(url, fields.get('og:image') or fields.get('twitter:image') or '')
        u = urlsplit(img)
        allowed = ('gocomics.com','gocomics-assets.com','amuniversal.com','comicskingdom.com','kingfeatures.com','wp.com')
        if u.scheme=='https' and img!=url and u.hostname and any(u.hostname==h or u.hostname.endswith('.'+h) for h in allowed) and not any(x in img.lower() for x in ('logo','default','placeholder','avatar')):
            return url,img
    except Exception:
        return None

def links(day):
    for name in ('peanuts','calvinandhobbes','garfield'):
        yield 'https://www.gocomics.com/'+name+day.strftime('/%Y/%m/%d')
    i = ((day-datetime(2026,12,23).date()).days*37)%170
    odd = day if day.weekday() in (0,4) else datetime(2026,12,21).date()-timedelta(days=7*(i//2)+3*(i%2))
    yield 'https://comicskingdom.com/oddly-enough/'+odd.isoformat()

if __name__=='__main__':
    day = datetime.now(ZoneInfo('America/Denver')).date()
    output=Path('dist/data/comic-previews.json')
    output.parent.mkdir(exist_ok=True, parents=True)
    with ThreadPoolExecutor(max_workers=4) as pool:
        rows=dict(filter(None,pool.map(preview,[url for n in (0,-1,1) for url in links(day+timedelta(days=n))])))
    print('Publisher previews available:',len(rows))
    output.write_text(json.dumps(rows))
