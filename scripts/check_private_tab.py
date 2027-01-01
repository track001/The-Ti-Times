"""Check identical admin filters on each newspaper using isolated fictional records."""
import re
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
        if parsed.path=="/rest/v1/paper_private_dialogue" and allowed:
            slides=[dict(title="Example "+str(i),subtitle="Topic",points=["Example"],ask="What helps?",cue=["Heart","Example one","Example two"]) for i in range(19)]
            payload=dict(title="Example",slides=slides,trialIntro=["Try this"],targets=["Example"],questions=[],metrics=[],sources=[])
            return r.fulfill(json=[dict(owner_id=IDENTITY["id"],shared=False,payload=payload)],headers=cors)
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
        if parsed.path=="/rest/v1/rpc/paper_repayment_action":
            return r.fulfill(json={"agreements":[],"can_prepare":False},headers=cors)
        if "/rpc/" in parsed.path: return r.fulfill(json=[],headers=cors)
        return r.abort()
    context.route("**/*",route)
    page=context.new_page()
    page.on("pageerror",lambda e:print("Browser error",str(e)[:120],flush=True))
    try:
        page.goto(url,wait_until="domcontentloaded",timeout=45000)
        for _ in range(50):
            if permission_calls: break
            page.wait_for_timeout(200)
        assert permission_calls
        page.wait_for_timeout(600)
        page.locator('.compact-nav-trigger').click()
        tab=page.get_by_role("button",name="Us & Home",exact=True)
        if allowed:
            tab.click(timeout=10000)
            expect(page.locator("main[data-topic='Us & Home']")).to_be_visible()
            expect(page.locator(".pd-head")).to_be_visible(timeout=15000)
            print("Conversation heading actions",page.locator(".pd-head button").all_text_contents(),flush=True)
            page.get_by_role("button",name=re.compile("^Open conversation$", re.I)).click(timeout=10000)
            expect(page.locator(".pd-role")).to_have_count(2)
            page.get_by_role("button",name=re.compile("^Next slide$", re.I)).click()
            expect(page.locator(".pd-slide h3")).to_have_text("Example 1")
            page.get_by_role("button",name=re.compile("^Scroll all slides$", re.I)).click()
            expect(page.locator(".pd-role")).to_have_count(38)
            assert page.locator(".pd-pair").evaluate_all("els=>els.every(e=>e.scrollWidth<=e.clientWidth+1)")
            page.locator(".pd-plan summary").click()
            expect(page.locator(".pd-plan li")).to_be_visible()
        else:
            expect(page.locator(".nav-drawer-scroll")).to_be_visible()
            expect(tab).to_have_count(0)
        print("PASS",width,"allowed",allowed)
    except Exception:
        print("Fixture state",width,page.locator("main[data-topic]").count(),page.locator(".pd-shell").count(),page.locator(".wellbeing").count())
        raise
    finally:
        context.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chrome")
    for width in (390,1440):
        for allow in (False,True):
            run(browser,"https://track001.github.io",width,844,allow)
    browser.close()
