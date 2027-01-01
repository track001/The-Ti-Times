"""Run with fictional data only. No external authentication requests leave the browser."""
import base64, json, os, re, time
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

repo = os.environ["GITHUB_REPOSITORY"].split("/")[-1]
site = "ti" if repo == "The-Ti-Times" else "solafliy"
url = "https://track001.github.io/" + repo + "/"
token = "fixture."+base64.urlsafe_b64encode(json.dumps({"exp":int(time.time())+3600}).encode()).decode().rstrip("=")+".test"

def check(browser, width):
    ctx = browser.new_context(viewport={"width":width,"height":844}, is_mobile=width<600, has_touch=width<600, service_workers="block")
    messages = []
    def route(r):
        req = r.request
        path = urlsplit(req.url).path
        if req.url.startswith(url) and req.method=="GET":
            return r.continue_()
        if not urlsplit(req.url).hostname.endswith(".supabase.co"):
            return r.abort()
        if path == "/auth/v1/authorize":
            return r.fulfill(status=302, headers={"Location":url+"?code=fixture"})
        value = []
        if path.endswith("/token"):
            value = dict(access_token=token, refresh_token="fixture")
        elif path.endswith("/user"):
            value = dict(id="fixture-reader",email="test@example.invalid")
        elif path.endswith("/newspaper_account_access"):
            value = True
        elif path.endswith("/newspaper_record_signin_section") and req.method=="POST":
            messages.append(req.post_data_json)
        return r.fulfill(json=value, headers={"Access-Control-Allow-Origin":"*"})
    ctx.route("**/*",route)
    p = ctx.new_page()
    p.goto(url,wait_until="domcontentloaded")
    main = p.locator("main[data-topic]").first
    main.wait_for()
    if width>600:
        btn = p.get_by_role("button", name="Learning", exact=True)
        if btn.count() and btn.first.is_visible():
            btn.first.click()
            expect(main).to_have_attribute("data-topic","Learning")
    section = main.get_attribute("data-topic")
    with p.expect_request(lambda req: req.method=="POST" and req.url.endswith("/newspaper_record_signin_section"),timeout=30000):
        p.get_by_role("button",name=re.compile("sign in with google",re.I)).first.click()
    p.wait_for_timeout(500)
    assert messages==[dict(p_newspaper=site,p_section=section)], messages
    print("Live sign-in section request",width,section,"passed, server simulated")
    ctx.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chrome")
    for width in (390,1440):
        p=browser.new_page(viewport={"width":width,"height":844})
        p.set_content('<body style="margin:0"><div id="root"></div></body>')
        p.add_style_tag(path="src/privateDialogue.css")
        p.add_script_tag(path="preview.js")
        expect(p.locator(".pd-role")).to_have_count(38)
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('.pd-role')].every(el=>el.scrollWidth<=el.clientWidth+1)")
        expect(p.locator(".pair-scene")).to_have_count(20)
        expect(p.locator(".pair-budget")).to_be_visible()
        assert p.locator(".pair-budget").evaluate("el=>el.getAnimations().length>0")
        p.emulate_media(reduced_motion="reduce")
        assert p.locator(".pair-budget").evaluate("el=>el.getAnimations({subtree:true}).length===0")
        assert p.locator(".pair-scene").evaluate_all("els=>els.every(el=>el.getBoundingClientRect().width<=innerWidth && el.getBoundingClientRect().height>0)")
        print("19 illustrated pairs and repayment scene fit with reduced motion",width)
        p.close()
        check(browser,width)
    browser.close()
