from playwright.sync_api import sync_playwright, expect
from pathlib import Path

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chrome")
    for width in [320,390,1440]:
        page=browser.new_page(viewport={"width":width,"height":844},has_touch=width<600,is_mobile=width<600)
        page.route("**/*",lambda r:r.fulfill(content_type="text/html",body='<meta name="viewport" content="width=device-width"><div id="root"></div>'))
        def open_page():
            page.goto('https://example.test/')
            page.add_style_tag(content=Path('src/cycle.css').read_text())
            page.add_script_tag(content=Path('preview.js').read_text())
            expect(page.locator(".cy-calendar button")).to_have_count(42)
        def click(name):
            page.get_by_role("button",name=name,exact=True).click()
        open_page()
        click("Medium")
        click("Cramps")
        page.locator('input[type=range]').press("ArrowRight")
        click("Save Day")
        expect(page.locator(".cy h2")).to_have_text("Period day 2")
        click("Add Visit")
        click("Ultrasound")
        click("Save Visit")
        expect(page.locator(".cy-entry").get_by_text("Ultrasound · Scheduled")).to_be_visible()
        open_page()
        expect(page.locator(".cy h2")).to_have_text("Period day 2")
        expect(page.locator(".cy-entry").get_by_text("Ultrasound · Scheduled")).to_be_visible()
        expect(page.locator("input[type=range]")).to_have_value("1")
        expect(page.get_by_role("button",name="Cramps")).to_have_attribute("aria-pressed","true")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        click("Previous month")
        click("Today")
        print("PASS",width)
        page.close()
    browser.close()
