from pathlib import Path
from playwright.sync_api import sync_playwright, expect

html = '<meta name="viewport" content="width=device-width"><main class="app" data-topic="Feed"><div class="page-content" id="reading-start"><section class="daily-brief"><details open class="feed-compact-more"><summary>Sample</summary><div id="root"></div></details></section></div></main>'
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    for width in [320,390,1440]:
        page=browser.new_page(viewport={'width':width,'height':844},is_mobile=width<600,has_touch=width<600)
        page.route('**/*',lambda route:route.fulfill(body=html,content_type='text/html'))
        def visit(path):
            page.goto('https://example.test/'+path)
            for name in ['src/style.css','src/editorialHeaders.css']:
                page.add_style_tag(content=Path(name).read_text())
            page.add_script_tag(content=Path('preview.js').read_text())
            if path in ['?guest','?limited']:
                expect(page.locator('.curated-row')).to_be_visible()
                expect(page.locator('.reading-filter,.reading-actions')).to_have_count(0)
            else:
                expect(page.locator('.reading-filter')).to_be_visible()
        visit('')
        row=page.locator('.curated-row')
        expect(row).to_be_visible()
        assert row.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        assert row.evaluate("e=>e.querySelector('summary').getBoundingClientRect().top-e.querySelector('.article-meta').getBoundingClientRect().bottom<12")
        page.locator('.reading-done').click()
        expect(row).to_have_count(0)
        page.wait_for_function("localStorage.getItem('sample')!==null")
        visit('?guest')
        visit('?limited')
        visit('?edit')
        expect(row).to_have_count(0)
        page.locator('.reading-filter button').click()
        page.get_by_text('Restore to feed',exact=True).click()
        expect(page.locator('.reading-done')).to_be_visible()
        page.close()
    browser.close()
