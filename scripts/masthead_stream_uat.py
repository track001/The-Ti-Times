"""Focused production-build UAT. All accounts, notes, and writes are simulated; no real data."""
import base64, functools, http.server, json, shutil, threading, tempfile, time
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from responsive_layout import ROOT, SITE, TI, QuietHandler, navigate, check_width

def check(browser, url, width, role, rows):
    user = {"id":"00000000-0000-4000-8000-00000000000"+("2" if role=="owner" else "3"),"email":"stream-fixture@example.test"}
    token = "fixture."+base64.urlsafe_b64encode(json.dumps({"exp":int(time.time())+3600}).encode()).decode()+".fixture"
    ctx = browser.new_context(viewport={"width":width,"height":900}, reduced_motion="reduce")
    if role!="guest":
        ctx.add_init_script("if(!sessionStorage.getItem('fixture-initialized')){sessionStorage.setItem('fixture-initialized','1');sessionStorage.setItem("+json.dumps("newspaper-session:"+("ti" if TI else "solafliy"))+","+json.dumps(json.dumps({"access_token":token,"user":user}))+")}")
    private_requests=[]
    headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, POST, PATCH, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type, prefer"}
    def mock(route):
        req=route.request
        u=req.url
        if ".supabase.co/" not in u:
            route.abort(); return
        if req.method=="OPTIONS": route.fulfill(status=204,headers=headers)
        elif "/auth/v1/user" in u: route.fulfill(json=user,headers=headers)
        elif "/auth/v1/logout" in u: route.fulfill(status=204,headers=headers)
        elif "/rpc/newspaper_account_access" in u: route.fulfill(json=True,headers=headers)
        elif "/rpc/newspaper_dining_access" in u: route.fulfill(json=role=="owner",headers=headers)
        elif "/newspaper_stream_watch_public?" in u: route.fulfill(json=[{k:r[k] for k in ("id","title","url")} for r in rows if r["state"]=="active"],headers=headers)
        elif "/newspaper_stream_watch?" in u or u.endswith("/newspaper_stream_watch"):
            private_requests.append(req.method)
            assert role=="owner" and req.headers.get("authorization"), "private request outside owner fixture"
            if req.method=="POST":
                rows.append({"id":"fixture-2","updated_at":"2026-12-22T00:00:00Z",**req.post_data_json}); route.fulfill(status=201,headers=headers)
            elif req.method=="PATCH":
                from urllib.parse import parse_qs,urlparse
                key=parse_qs(urlparse(u).query)["id"][0].removeprefix("eq.")
                row=next(r for r in rows if r["id"]==key);row.update(req.post_data_json);route.fulfill(json=[row],headers=headers)
            else: route.fulfill(json=rows,headers=headers)
        elif "/rest/v1/newspaper_desk" in u: route.fulfill(json=[],headers=headers)
        else: route.fulfill(json=[],headers=headers)
    ctx.route("https://**/*",mock)
    page=ctx.new_page()
    page.set_default_timeout(12000)
    try:
        page.goto(url,wait_until="domcontentloaded")
        page.locator("main[data-topic]").wait_for()
        account=page.locator(".masthead-account")
        if role!="guest": expect(account).to_contain_text(user["email"])
        else: expect(account.get_by_role("button",name="Sign in with Google")).to_be_visible()
        nav=page.locator(".masthead-primary-nav")
        assert nav.locator("button").count()==2
        a,b=nav.locator("button").all()
        aa,bb=a.bounding_box(),b.bounding_box()
        assert abs(aa["width"]-bb["width"])<=1
        assert abs(aa["y"]-bb["y"])<=1
        assert abs(account.bounding_box()["x"]-aa["x"])<=1
        assert account.bounding_box()["y"]>=aa["y"]+aa["height"]-1
        controls=page.locator(".ti-masthead-options > details > summary" if TI else ".masthead-appearance-button")
        for control in controls.all():
            page.mouse.move(0,0)
            before=control.evaluate("(e)=>getComputedStyle(e).boxShadow")
            control.hover()
            expect(control).to_be_visible()
            assert control.evaluate("(e)=>getComputedStyle(e).boxShadow")!=before, "missing hover glow"
            control.click()
            assert control.evaluate("(e)=>getComputedStyle(e).boxShadow")!="none"
            control.click()
        check_width(page,f"{width}px {role} masthead")
        navigate(page,"Streaming")
        disney=page.get_by_role("link",name="Open Disney+",exact=True).locator("img")
        expect(disney).to_be_visible()
        page.wait_for_function("document.querySelector('[aria-label=\\\"Open Disney+\\\"] img')?.naturalWidth > 0")
        page.locator(".streaming-subnav .stream-tab-climb").click()
        watch=page.locator(".shared-stream-watch").first
        expect(watch.get_by_text("Fixture competition",exact=True)).to_be_visible()
        logos=page.locator('[aria-label="Climbing publishers"]')
        for name in ["USA Climbing","World Climbing","Tension Climbing"]:
            expect(logos.get_by_role("link",name=name,exact=False)).to_be_visible()
        expect(logos.locator("img")).to_have_count(3)
        assert all(x.startswith("https://") for x in logos.locator("img").evaluate_all("els=>els.map(el=>el.src)"))
        if role=="owner":
            expect(watch.get_by_text("Private notes: fixture only",exact=True)).to_be_visible()
            watch.get_by_role("button",name="Add stream alert").click()
            watch.get_by_label("Video title").fill("Fixture created")
            watch.get_by_label("Video link").fill("https://example.test/stream")
            watch.get_by_label("Private notes").fill("fixture update")
            watch.get_by_role("button",name="Save alert").click()
            created=watch.locator("article").filter(has_text="Fixture created")
            expect(created).to_be_visible()
            created.get_by_role("button",name="Edit",exact=True).click()
            watch.get_by_label("Video title").fill("Fixture edited")
            watch.get_by_role("button",name="Save alert").click()
            edited=watch.locator("article").filter(has_text="Fixture edited")
            expect(edited).to_be_visible()
            edited.get_by_role("button",name="Mark watched").click()
            expect(watch.get_by_text("Watched & archived")).to_be_visible()
            watch.get_by_text("Watched & archived").click()
            edited.get_by_role("button",name="Restore").click()
            expect(edited.get_by_role("button",name="Archive")).to_be_visible()
            edited.get_by_role("button",name="Archive").click()
            expect(watch.get_by_text("Watched & archived")).to_be_visible()
            account.get_by_role("button",name="Sign out").click()
            expect(watch.get_by_role("button",name="Add stream alert")).to_have_count(0)
            expect(watch.get_by_text("Private notes: fixture only",exact=True)).to_have_count(0)
        else:
            expect(watch.get_by_role("button",name="Add stream alert")).to_have_count(0)
            expect(watch.get_by_text("Private notes: fixture only",exact=True)).to_have_count(0)
            assert not private_requests
        check_width(page,f"{width}px {role} streaming")
        print(f"PASS {SITE} {width}px {role} masthead, hover/open, logo links, shared alerts privacy and controls",flush=True)
    finally: ctx.close()

if __name__=="__main__":
    with tempfile.TemporaryDirectory() as tmp:
        Path(tmp,SITE).symlink_to(ROOT/"dist",target_is_directory=True)
        with http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(QuietHandler,directory=tmp)) as server:
            threading.Thread(target=server.serve_forever,daemon=True).start()
            url=f"http://127.0.0.1:{server.server_port}/{SITE}/"
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("google-chrome-stable"),headless=True)
                for width in (390,1440):
                    for role in ("guest","other","owner"):
                        check(browser,url,width,role,[{"id":"fixture-1","title":"Fixture competition","url":"https://example.test/video","channel":"fixture channel","source":"fixture source","posted_on":None,"scheduled_for":"2026-12-25","notes":"fixture only","state":"active","updated_at":"2026-12-22T00:00:00Z"}])
                browser.close()
