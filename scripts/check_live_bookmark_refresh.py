"""Test deployed UI with isolated account & metadata fixtures (no production account writes)."""
import base64
import json
import shutil
import re
import time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

REPO = Path(__file__).resolve().parents[1].name
# GitHub checkout may use a custom path; the repository name is authoritative.
import os
REPO = os.environ.get("GITHUB_REPOSITORY", REPO).split("/")[-1]
SITE = "ti" if REPO == "The-Ti-Times" else "solafliy"
KEY = "ti-saved-articles" if SITE == "ti" else "solafliy:saved"
ORIGIN = "https://track001.github.io"
URL = f"{ORIGIN}/{REPO}/"
ACM = "https://dl.acm.org/doi/10.1145/3772063.3841692"
SUBSTACK = "https://writer.substack.com/p/a-short-slug"
CUSTOM = "https://writer.substack.com/p/my-own-title"
FULL = {
    ACM: "Complete scholarly article title: an unabridged subtitle for the DOI metadata fixture",
    SUBSTACK: "A complete newsletter headline with the additional words missing from its abbreviated slug"
}
def bookmark(url, title, **extra):
    return {"url": url, "title": title, "kind": "article", "source": urlsplit(url).hostname,
            "manual": True, "category": "Learning" if url == ACM else "Substack",
            "savedAt": "2026-12-18T10:00:00.000Z", "note": "Fixture note", **extra}
ITEMS = [bookmark(ACM,"Saved article · dl.acm.org"),bookmark(SUBSTACK,"A short slug"),
         bookmark(CUSTOM,"My chosen title",deskTitleOverride=True)]
IDENTITY = {"id": "fixture-reader", "email": "reader@example.invalid"}
# This is an invalid, local-only fixture token. All requests except same-origin
# static Pages assets are intercepted, and no fixture credential is transmitted.
TOKEN = "fixture."+base64.urlsafe_b64encode(json.dumps({"exp": int(time.time())+3600}).encode()).decode().rstrip("=")+".test"
def run(browser, width, height):
    context = browser.new_context(viewport={"width":width,"height":height},reduced_motion="reduce")
    context.add_init_script("sessionStorage.setItem("+json.dumps("newspaper-session:"+SITE)+","+json.dumps(json.dumps({"access_token":TOKEN,"refresh_token":"fixture","user":IDENTITY}))+");")
    saved = ITEMS if SITE=="ti" else {"article:"+a["url"]:a for a in ITEMS}
    db = {KEY:json.dumps(saved)}
    metadata_calls=[]
    def route(r):
        req=r.request
        if req.url.startswith(ORIGIN+"/"): return r.continue_()
        if urlsplit(req.url).hostname != "txlqcasoytjcczckmcps.supabase.co": return r.abort()
        headers={"access-control-allow-origin":ORIGIN,"access-control-allow-headers":"authorization, apikey, content-type, prefer","access-control-allow-methods":"GET, POST, OPTIONS"}
        if req.method=="OPTIONS": return r.fulfill(status=204,headers=headers)
        if "/rest/v1/rpc/newspaper_account_access" in req.url: return r.fulfill(json=True,headers=headers)
        if "/auth/v1/user" in req.url: return r.fulfill(json=IDENTITY,headers=headers)
        if "/functions/v1/newspaper-bookmark-title" in req.url:
            target=req.post_data_json["url"]; metadata_calls.append(target)
            return r.fulfill(json={"title":FULL.get(target)},headers=headers)
        if "/rest/v1/newspaper_desk" in req.url:
            if req.method=="GET": return r.fulfill(json=[{"item_key":k,"payload":{"value":v}} for k,v in db.items()],headers=headers)
            if req.method=="POST":
                for record in req.post_data_json:
                    assert record["user_id"] == IDENTITY["id"]
                    db[record["item_key"]]=record["payload"]["value"]
                return r.fulfill(status=201,headers=headers)
        return r.abort()
    context.route("**/*",route)
    # A separate guest context has no session seed. Never contact the real auth service.
    guest=browser.new_context(viewport={"width":width,"height":height},reduced_motion="reduce")
    guest.route("**/*",lambda r: r.continue_() if r.request.url.startswith(ORIGIN+"/") else r.abort())
    try:
        anon=guest.new_page()
        anon.goto(URL,wait_until="domcontentloaded",timeout=45000)
        anon.get_by_role("button",name=re.compile("^My Desk")).first.click(timeout=15000)
        expect(anon.locator("#desk-section-passwords, a[href^='https://vault.bitwarden.com/']")).to_have_count(0)
        expect(anon.get_by_text("Password Bank",exact=True)).to_have_count(0)
    finally:
        guest.close()
    page=context.new_page()
    try:
        page.goto(URL,wait_until="domcontentloaded",timeout=45000)
        page.get_by_role("button",name=re.compile("^My Desk")).first.click(timeout=15000)
        tile=page.locator(".desk-tile").filter(has_text="Password Bank")
        expect(tile).to_be_visible(timeout=15000)
        tile.click()
        bank=page.locator("#desk-section-passwords")
        vault=bank.get_by_role("link",name="Open Bitwarden",exact=True)
        expect(vault).to_be_visible()
        expect(vault).to_have_attribute("href","https://vault.bitwarden.com/")
        expect(vault).to_have_attribute("rel","noopener noreferrer")
        expect(bank.locator("input, textarea, iframe")).to_have_count(0)
        print(f"PASS {SITE} {width}px Password Bank absent for guest, visible for isolated signed-in fixture.",flush=True)
        button=page.get_by_role("button",name="Refresh saved titles (2)",exact=True)
        expect(button).to_be_visible(timeout=15000)
        button.click()
        expect(page.get_by_text("Updated 2 of 2 bookmark titles.",exact=False)).to_be_visible(timeout=15000)
        for full in FULL.values(): expect(page.get_by_role("link",name=full,exact=True)).to_be_visible()
        expect(page.get_by_role("link",name="My chosen title",exact=True)).to_be_visible()
        expect(button).to_have_count(0)
        assert set(metadata_calls)==set(FULL),metadata_calls
        result=json.loads(db[KEY]);result=result if isinstance(result,list) else list(result.values())
        for before in ITEMS:
            item=next(a for a in result if a["url"]==before["url"])
            assert item["note"]==before["note"] and item["savedAt"]==before["savedAt"]
            assert item["title"]==FULL.get(before["url"],before["title"])
            if before["url"] in FULL: assert item["titleSource"]=="publisher"
        page.reload(wait_until="domcontentloaded")
        page.get_by_role("button",name=re.compile("^My Desk")).first.click(timeout=15000)
        for full in FULL.values(): expect(page.get_by_role("link",name=full,exact=True)).to_be_visible()
        print(f"PASS live {SITE} {width}x{height}: isolated ACM and Substack refresh, full titles, preserved custom title/notes/date, reload persistence; no production account writes.",flush=True)
    finally:
        context.close()

with sync_playwright() as p:
    chrome=shutil.which("google-chrome") or shutil.which("google-chrome-stable") or shutil.which("chromium")
    browser=p.chromium.launch(headless=True,executable_path=chrome)
    try:
        for width,height in [(1440,900),(390,844)]: run(browser,width,height)
    finally: browser.close()
