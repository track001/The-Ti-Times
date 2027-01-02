from playwright.sync_api import sync_playwright, expect
from pathlib import Path

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    for width in [320, 390, 1440]:
        page = browser.new_page(viewport={"width":width,"height":844},has_touch=width<600,is_mobile=width<600)
        page.route("**/*",lambda r:r.fulfill(content_type="text/html",body='<meta name="viewport" content="width=device-width"><main class="app" data-topic="Ti’s Café"><div class="page-content" id="reading-start"><div id="root"></div></div></main>'))
        def start():
            page.goto('https://example.test/')
            for file in ['preview.css','src/style.css','src/editorialHeaders.css']:
                page.add_style_tag(content=Path(file).read_text())
            page.add_script_tag(content=Path('preview.js').read_text())
            expect(page.locator(".tc-counter button")).to_have_count(6)
        def tap(name):
            page.get_by_role("button",name=name,exact=True).click()
        def fits():
            assert page.evaluate('document.querySelector(".tc-cafe").scrollWidth<=document.querySelector(".tc-cafe").clientWidth+1')
        start()
        assert page.locator('.tc-menu-card .tc-pixel').evaluate_all('(els)=>new Set(els.map(e=>e.className)).size') == 7
        assert page.locator('.tc-counter .tc-pixel').evaluate_all('(els)=>new Set(els.map(e=>Math.round(e.getBoundingClientRect().bottom))).size') == 1
        for sel in ['.tc-detail h3','.tc-detail h4','.tc-detail li']:
            expect(page.locator(sel).first).to_have_css('color','rgb(255, 243, 223)')
        for name in ['100% Arabica','Half & Half','Torani Vanilla']:
            tap(name)
            expect(page.locator(".tc-hero .tc-tip")).to_be_visible()
            expect(page.locator(".tc-hero .tc-tip strong")).to_be_visible()
            fits()
        assert page.locator('.tc-cream').bounding_box()['height'] < page.locator('.tc-pixel.tc-machine').bounding_box()['height'] * .45
        for item in ['Cuisinart','De’Longhi','BAGAIL','100% Arabica','Half & Half','Torani Vanilla']:
            titles = []
            heading = page.locator('.tc-hero .tc-tip strong')
            for _ in range(4):
                tap(item)
                titles.append(heading.inner_text())
                fits()
            assert len(set(titles)) == 4
            tap('Next Note')
            expect(heading).to_have_text(titles[0])
            page.locator('.tc-note-buttons').get_by_text('Close', exact=True).click()
            expect(heading).to_have_count(0)
        tap('De’Longhi')
        page.locator('.tc-hero .tc-guide > details').last.locator('summary').first.click()
        page.locator('.tc-hero .tc-guide').get_by_text('Portafilter',exact=True).click()
        expect(page.locator('.tc-hero .tc-guide').get_by_text('After Use',exact=True).first).to_be_attached()
        tap('Barista Academy')
        page.locator('.tc-learning summary').first.click()
        page.locator('.tc-learning').get_by_text('Portafilter',exact=True).click()
        expect(page.locator('.tc-learning .tc-note').first.get_by_text('After Use',exact=True)).to_be_visible()
        page.locator('.tc-learning').get_by_text('After Each Drink',exact=False).first.click()
        page.locator('.tc-guide input').first.check()
        tap('Reset Checklist')
        expect(page.locator('.tc-guide input').first).not_to_be_checked()
        for sel in ['.tc-hero h2','.tc-learning h3','.tc-learning details p']:
            expect(page.locator(sel).first).to_have_css('color','rgb(255, 243, 223)')
        fits()
        tap('Menu')
        assert page.locator('.tc-menu-card strong').evaluate_all('(els)=>new Set(els.map(e=>Math.round(e.getBoundingClientRect().left))).size') == 1
        page.locator('.tc-menu-card').filter(has_text='Maple Brown Sugar').click()
        expect(page.locator('.lost-sheep')).to_be_visible()
        tap('Make My Own Version')
        page.get_by_label('Drink Name').fill('Fixture brew')
        fits()
        tap('Save Recipe')
        expect(page.locator('.tc-detail h3')).to_have_text('Fixture brew')
        start()
        tap('My Recipes')
        expect(page.locator('.tc-detail h3')).to_have_text('Fixture brew')
        fits()
        print('PASS',width)
        page.close()
    browser.close()
