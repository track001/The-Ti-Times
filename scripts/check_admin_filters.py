"""Check identical admin filters on each newspaper using isolated fictional records."""
import base64
import copy
import functools
import http.server
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile
import threading
import time
from urllib.parse import urlsplit, parse_qs

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
REPO = os.environ.get("GITHUB_REPOSITORY", ROOT.name).split("/")[-1]
SITE = "ti" if REPO == "The-Ti-Times" else "solafliy"
IDENTITY = {"id": "fixture-admin", "email": "admin@example.invalid"}
TOKEN = "fixture." + base64.urlsafe_b64encode(json.dumps({"exp": int(time.time())+3600}).encode()).decode().rstrip("=") + ".test"
ROWS = [
    dict(id="a", category="Bug", section="Weather", message="Firefly scroll problem", paper="ti", contact="Reader A", created_at="2026-12-22T18:00:00Z", done=False),
    dict(id="b", category="Bug", section="Travel", message="Hotel duplicate fixed", paper="solafliy", contact="Reader B", created_at="2026-12-23T18:00:00Z", done=True),
    dict(id="c", category="Question", section="Security", message="Review security access", paper="ti", contact="Reader A", created_at="2026-12-24T18:00:00Z", done=True),
    dict(id="d", category="Idea", section="Gallery", message="Gallery suggestions", paper="ti", contact="Reader B", created_at="2026-12-24T19:00:00Z", done=False),
    dict(id="e", category="Dev note", section="Testing", message="Browser verification completed", paper="ti", sender=IDENTITY["id"], created_at="2026-12-24T20:00:00Z", done=True)
]

def run(browser, origin, width, height, allowed):
    url = f"{origin}/{REPO}/"
    context = browser.new_context(viewport={"width":width,"height":height}, has_touch=width<600, reduced_motion="reduce", service_workers="block")
    context.add_init_script("sessionStorage.setItem("+json.dumps("newspaper-session:"+SITE)+","+json.dumps(json.dumps({"access_token":TOKEN,"refresh_token":"fixture","user":IDENTITY}))+");")
    rows = copy.deepcopy(ROWS)
    permission_calls, writes = [], []
    def route(r):
        req = r.request
        parsed = urlsplit(req.url)
        if req.url.startswith(url) and req.method in ("GET","HEAD"):
            return r.continue_()
        if parsed.hostname != "txlqcasoytjcczckmcps.supabase.co":
            return r.abort()
        cors={"access-control-allow-origin":origin,"access-control-allow-headers":"authorization, apikey, content-type, prefer, range","access-control-allow-methods":"GET, POST, PATCH, OPTIONS"}
        if req.method=="OPTIONS": return r.fulfill(status=204,headers=cors)
        if "/auth/v1/user" in req.url: return r.fulfill(json=IDENTITY,headers=cors)
        if "/rpc/newspaper_account_access" in req.url: return r.fulfill(json=True,headers=cors)
        if "/rpc/newspaper_can_read_audit_log" in req.url:
            permission_calls.append(allowed)
            return r.fulfill(json=allowed,headers=cors)
        if parsed.path=="/rest/v1/paper_feedback":
            if not allowed: return r.fulfill(status=403,json={"message":"forbidden"},headers=cors)
            if req.method=="GET": return r.fulfill(json=rows,headers=cors)
            if req.method=="PATCH":
                ident=parse_qs(parsed.query)["id"][0].removeprefix("eq.")
                data=req.post_data_json
                assert set(data)=={"done"} and isinstance(data["done"],bool)
                row=next(x for x in rows if x["id"]==ident)
                row.update(data); writes.append((ident,data["done"]))
                return r.fulfill(status=204,headers=cors)
        if parsed.path.startswith("/rest/v1/") and req.method=="GET": return r.fulfill(json=[],headers=cors)
        if "/rpc/" in parsed.path: return r.fulfill(json=[],headers=cors)
        return r.abort()
    context.route("**/*",route)
    page=context.new_page()
    try:
        page.goto(url,wait_until="domcontentloaded",timeout=45000)
        launcher=page.get_by_role("button",name="Admin/Dev",exact=True)
        if not allowed:
            for _ in range(40):
                if permission_calls: break
                page.wait_for_timeout(250)
            assert permission_calls, "Permission request was not exercised"
            expect(launcher).to_have_count(0)
            print(f"PASS {SITE} {width}px: denied reader has no admin entry",flush=True)
            return
        expect(launcher).to_be_visible(timeout=20000)
        tour=page.get_by_role("dialog",name="Newspaper tour")
        if tour.is_visible(): tour.get_by_role("button",name="Skip tour").click()
        launcher.click()
        room=page.locator(".dev-room")
        records=room.locator(".dev-record")
        status=room.get_by_role("group",name="Request status")
        def choose(name): status.get_by_role("button",name=name,exact=True).click()
        query=room.get_by_label("Search Entries")
        expect(records).to_have_count(2,timeout=15000)
        expect(status.get_by_role("button",name="Open",exact=True)).to_have_attribute("aria-pressed","true")
        choose("Resolved")
        expect(records).to_have_count(2)
        query.fill("hotel duplicate")
        expect(records).to_have_count(1)
        choose("All")
        expect(records).to_have_count(1)
        filters=room.locator(".paper-log > .admin-filters")
        filters.locator(":scope > summary").click()
        room.get_by_label("Request type",exact=True).select_option("Bug")
        room.get_by_label("Filter by Author").select_option("Reader B")
        room.get_by_label("Filter by Newspaper").select_option("solafliy")
        room.get_by_label("Filter labels").select_option("Bug")
        room.get_by_label("From",exact=True).fill("2026-12-23")
        room.get_by_label("To",exact=True).fill("2026-12-23")
        room.get_by_label("Sort entries").select_option("Oldest")
        expect(records).to_have_count(1)
        room.get_by_label("Filter by Newspaper").select_option("ti")
        expect(records).to_have_count(0)
        room.get_by_role("button",name="Clear filters").click()
        expect(records).to_have_count(2)
        choose("Resolved"); query.fill("hotel duplicate")
        expect(records).to_have_count(1)
        records.first.locator(":scope > summary").click()
        records.first.get_by_role("button",name="Reopen",exact=True).click()
        # The mutation is asynchronous; wait for the saved status to change the filtered list.
        expect(records).to_have_count(0)
        assert writes==[("b",False)], writes
        choose("Open")
        expect(records).to_have_count(1)
        room.get_by_role("button",name="Refresh",exact=True).click()
        expect(records).to_have_count(1)
        records.first.locator(":scope > summary").click()
        records.first.get_by_role("button",name="Resolve",exact=True).click()
        expect(records).to_have_count(0)
        choose("Resolved")
        expect(records).to_have_count(1)
        assert writes==[("b",False),("b",True)], writes
        room.get_by_role("button",name="Refresh",exact=True).click()
        expect(records).to_have_count(1)
        expect(records.first).to_contain_text("Hotel duplicate fixed")
        room.get_by_role("button",name="Progress Notes",exact=True).click()
        choose("Resolved"); query.fill("browser verification")
        expect(records).to_have_count(1)
        room.get_by_role("button",name="All entries",exact=True).click()
        choose("All")
        expect(records).to_have_count(5)
        if not filters.evaluate("el => el.open"): filters.locator(":scope > summary").click()
        room.get_by_label("Sort entries").select_option("Oldest")
        expect(records.first).to_contain_text("Firefly scroll problem")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), "Page overflow"
        assert room.evaluate("el => el.scrollWidth <= el.clientWidth + 1"), "Admin room overflow"
        assert status.evaluate("el => [...el.querySelectorAll('button')].every(b => b.getBoundingClientRect().height >= 44)"), "Status touch target too small"
        print(f"PASS {SITE} {width}x{height}: status counts, combined keyword/date/type/author/newspaper/label/sort, reopen and resolve, progress, all entries, no overflow; fictional data only",flush=True)
    finally:
        context.close()

def main():
    with tempfile.TemporaryDirectory() as tmp:
        server=None
        origin="https://track001.github.io"
        if "--local" in sys.argv:
            (Path(tmp)/REPO).symlink_to(ROOT/"dist",target_is_directory=True)
            server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=tmp))
            threading.Thread(target=server.serve_forever,daemon=True).start()
            origin=f"http://127.0.0.1:{server.server_port}"
        try:
            with sync_playwright() as p:
                chrome=shutil.which("google-chrome") or shutil.which("google-chrome-stable") or shutil.which("chromium")
                browser=p.chromium.launch(headless=True,executable_path=chrome)
                try:
                    for size in [(1440,900),(390,844)]:
                        for allowed in [False,True]: run(browser,origin,*size,allowed)
                finally: browser.close()
        finally:
            if server: server.shutdown()
if __name__=="__main__": main()
