import os
import pathlib
import threading
import time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

url = 'https://track001.github.io/The-Ti-Times/'
if os.environ.get('GITHUB_EVENT_NAME') == 'pull_request':
    root = pathlib.Path(os.environ['RUNNER_TEMP']) / 'preview'
    root.mkdir(exist_ok=True)
    (root / 'The-Ti-Times').symlink_to(pathlib.Path('dist').resolve(), target_is_directory=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), lambda *a: SimpleHTTPRequestHandler(*a, directory=str(root)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/The-Ti-Times/'

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    errors = []
    for width in (390, 1440):
        page = browser.new_page(viewport={'width':width,'height':844}, is_mobile=width==390, has_touch=width==390)
        page.on('pageerror', lambda _: errors.append('Application error'))
        cdp = page.context.new_cdp_session(page)
        cdp.send('Network.enable')
        cdp.send('Network.emulateNetworkConditions', dict(offline=False, latency=180, downloadThroughput=400000, uploadThroughput=125000))
        start = time.monotonic()
        response = page.goto(url, wait_until='commit', timeout=60000)
        assert response.ok and page.url.startswith(url)
        page.locator('main[data-topic]').first.wait_for(timeout=90000)
        page.get_by_text('Feed', exact=True).first.wait_for(state='attached', timeout=30000)
        print(width, 'px, seconds to navigation', round(time.monotonic()-start, 2))
        assert page.locator('html[lang]').count() and page.title()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 2'), 'Horizontal overflow'
        assert not page.locator('main img:not([alt]):visible').count(), 'Missing image alt'
        page.keyboard.press('Tab')
        assert page.evaluate('document.activeElement !== document.body'), 'No keyboard focus'
        page.reload(wait_until='commit', timeout=60000)
        page.locator('main[data-topic]').first.wait_for(timeout=90000)
        page.context.close()
    browser.close()
    assert not errors, f'{len(errors)} browser errors'
