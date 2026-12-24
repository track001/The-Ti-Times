"""Real browser file transforms, isolated account fixtures, and mocked external providers."""
import base64
import gzip
import json
import re
import time
import zipfile
from urllib.parse import parse_qs
from pathlib import Path
from playwright.sync_api import expect

def check_toolbelt(browser,url,check_width):
    camera = "The-Solafliy-Times" in url
    job_title = "Electrical Engineer" if camera else "Cyber Engineer"
    overleaf_posts=[]
    user={"id":"00000000-0000-4000-8000-000000000001","email":"toolbelt-fixture@example.test"}
    claims=base64.urlsafe_b64encode(json.dumps({"exp":int(time.time())+3600}).encode()).decode()
    session={"access_token":"fixture."+claims+".fixture","user":user}
    rows={}
    grocery={"version":1,"payload":{"version":1,"url":"https://keep.google.com/#LIST/FixtureList123","items":["Fixture milk"],"notes":"Fixture note"}}
    recipes=[{"id":"fixture-recipe","title":"Fixture pasta","cuisine":"Italian","source":"https://example.test/recipe","ingredients":["Pasta"],"steps":["Simmer"],"added_at":"2026-12-20T00:00:00Z"}]
    uploaded={}
    push_config={}
    push_actions=[]
    tv_fail=False
    tv_requests=[]
    tv_segment=gzip.decompress(base64.b64decode((Path(__file__).parent/"fixtures"/"tv-test-segment.ts.gz.b64").read_text()))
    context=browser.new_context(viewport={"width":390,"height":900},reduced_motion="reduce",accept_downloads=True,has_touch=True)
    context.add_init_script("sessionStorage.setItem("+json.dumps("newspaper-session:solafliy" if camera else "newspaper-session:ti")+","+json.dumps(json.dumps(session))+")")
    context.add_init_script("""(() => {
        if(!window.PushManager)return;
        const json={endpoint:'https://fcm.googleapis.com/fcm/send/toolbelt-fixture',keys:{p256dh:'BAcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc',auth:'AQEBAQEBAQEBAQEBAQEBAQ'}};
        const fixture={toJSON:()=>json,unsubscribe:async()=>{window.__fixturePush=false;return true}};
        PushManager.prototype.getSubscription=async()=>window.__fixturePush?fixture:null;
        PushManager.prototype.subscribe=async()=>{window.__fixturePush=true;return fixture};
    })()""")
    cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, POST, PATCH, DELETE, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type, prefer, x-upsert"}
    allow_admin=False
    progress=[]
    def mock(route):
        r=route.request
        if r.method=="OPTIONS":
            route.fulfill(status=204,headers=cors)
        elif r.url=="https://www.overleaf.com/docs":
            assert r.method=="POST", r.method
            overleaf_posts.append(parse_qs(r.post_data)["snip"][0])
            route.fulfill(status=200,body="<html>Overleaf import fixture</html>",content_type="text/html")
        elif "api.datamuse.com/words" in r.url:
            route.fulfill(json=[{"word":"nostalgia","defs":["n\tlonging for the past"]}],headers=cors)
        elif "boards-api.greenhouse.io" in r.url:
            route.fulfill(json={"jobs":[{"title":job_title,"location":{"name":"Colorado Springs"},"absolute_url":"https://example.test/fixture-job","updated_at":"2026-12-20"}]},headers=cors)
        elif "www.ebi.ac.uk/europepmc" in r.url:
            route.fulfill(json={"resultList":{"result":[{"title":"Fixture open article","isOpenAccess":"Y","pmcid":"PMC1234","authorString":"Researcher","pubYear":"2026"}]}},headers=cors)
        elif "newspaper-job-watch" in r.url:
            body=r.post_data_json
            action=body["action"]; push_actions.append(action)
            assert body["newspaper"]==("solafliy" if camera else "ti")
            if action=="key": route.fulfill(json={"publicKey":"BAcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc"},headers=cors)
            elif action=="status": route.fulfill(json={"enabled":bool(push_config),**push_config},headers=cors)
            elif action=="enable":
                assert body["subscription"]["endpoint"].startswith("https://fcm.googleapis.com/")
                prefs=body["preferences"]
                push_config.update(q=prefs["roles"][0],location=prefs["locations"][0],preferences=prefs,live=body["live"],status="Waiting for first check",pendingCount=0)
                route.fulfill(json={"enabled":True,**push_config},headers=cors)
            elif action=="test": route.fulfill(json={"ok":True},headers=cors)
            elif action=="disable":
                push_config.clear()
                route.fulfill(json={"enabled":False},headers=cors)
            else: route.fulfill(status=400,headers=cors)
        elif "newspaper-toolbelt-recipe" in r.url:
            route.fulfill(json={"recipe":{"name":"Fixture rice","ingredients":["1 cup rice"],"steps":["Cook rice"],"yield":"2","time":"PT15M"},"source":"https://www.recipetineats.com/rice/"},headers=cors)
        elif "/storage/v1/object/list/" in r.url:
            route.fulfill(json=[{"name":n,"id":"fixture","created_at":"2026-12-20"} for n in uploaded],headers=cors)
        elif "/storage/v1/object/sign/" in r.url:
            n=r.url.split("/")[-1]
            assert n in uploaded
            route.fulfill(json={"signedURL":"/object/sign/ti-toolbelt-pdfs/"+user["id"]+"/"+n+"?token=fixture-signature"},headers=cors)
        elif "/storage/v1/object/ti-toolbelt-pdfs/" in r.url and r.method=="POST":
            n=r.url.split("/")[-1]
            assert r.post_data_buffer.startswith(b"%PDF-")
            uploaded[n]=r.post_data_buffer
            route.fulfill(json={"Key":n},headers=cors)
        elif "/storage/v1/object/ti-toolbelt-pdfs" in r.url and r.method=="DELETE":
            for n in r.post_data_json["prefixes"]: uploaded.pop(n.split("/")[-1])
            route.fulfill(json=[],headers=cors)
        elif "/rest/v1/rpc/newspaper_can_read_audit_log" in r.url:
            route.fulfill(json=allow_admin,headers=cors)
        elif "/rest/v1/rpc/newspaper_" in r.url and "audit" in r.url:
            route.fulfill(json=[],headers=cors)
        elif "/rest/v1/rpc/newspaper_setup_events" in r.url:
            route.fulfill(json=[{"paper":"ti","feature":"Journal","created_at":"2026-12-22T01:00:00Z"}],headers=cors)
        elif "/rest/v1/paper_feedback" in r.url:
            if r.method=="POST":
                progress.append(dict(r.post_data_json,id="note",sender=user["id"],created_at="2026-12-22T02:00:00Z",done=False))
            route.fulfill(json=progress,headers=cors)
        elif "/rest/v1/rpc/newspaper_account_access" in r.url:
            route.fulfill(json=True,headers=cors)
        elif "/auth/v1/user" in r.url:
            route.fulfill(json=user,headers=cors)
        elif "/rest/v1/paper_home" in r.url:
            route.fulfill(json=[{"id":"intro","intro":True,"notes":"Household fixture"},{"id":"b","title":"Test power","state":"Due","amount":94,"day":"2027-01-04","changes":[]},{"id":"util","title":"CSU Utilities","amount":27,"state":"Statement","usage_detail":[["Electricity",22,100,"kWh",700,"Access fee"],["Water",5,10,"ft³",1100,"Service fee"]]}],headers=cors)
        elif "/rest/v1/newspaper_shared_grocery" in r.url:
            if r.method=="PATCH":
                body=r.post_data_json
                assert body["version"]==grocery["version"]+1
                assert f"version=eq.{grocery['version']}" in r.url
                grocery.update(body)
            route.fulfill(json=[grocery],headers=cors)
        elif "/rest/v1/newspaper_shared_recipes" in r.url:
            route.fulfill(json=recipes,headers=cors)
        elif "/rest/v1/newspaper_desk" in r.url and r.method=="GET":
            route.fulfill(json=[{"item_key":k,"payload":{"value":v}} for k,v in rows.items()],headers=cors)
        elif "/rest/v1/newspaper_desk" in r.url and r.method=="POST":
            for item in r.post_data_json: rows[item["item_key"]]=item["payload"]["value"]
            route.fulfill(status=201,body="",headers=cors)
        elif "dwamdstream102.akamaized.net" in r.url or "amg01644-amg01644c1-amgplt0343.playout.now3.amagi.tv" in r.url:
            tv_requests.append(r.url)
            if tv_fail: route.fulfill(status=403,headers=cors)
            elif r.url.endswith("fixture.ts"): route.fulfill(body=tv_segment,headers={**cors,"Content-Type":"video/mp2t"})
            else: route.fulfill(status=200,body="#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:5\n#EXT-X-MEDIA-SEQUENCE:0\n#EXTINF:5.0,\nfixture.ts\n#EXT-X-ENDLIST\n",headers={**cors,"Content-Type":"application/vnd.apple.mpegurl"})
        else: route.abort()
    context.route("https://**/*",mock)
    # Keep live employer churn out of deterministic notification assertions.
    context.route("**/data/direct-careers.json*",lambda r:r.fulfill(json={
        "updated":"2026-12-20T12:00:00Z",
        "sources":[{"name":"Direct fixture","url":"https://example.test/board","count":2,"status":"collected"}],
        "jobs":[{"title":job_title,"company":"Direct fixture","location":"Colorado Springs","url":"https://example.test/"+path}
                for path in ("fixture-job","second-job")]}))
    context.route("**/data/careers.json*",lambda r:r.fulfill(json={"updated":"2026-12-20T12:00:00Z","jobs":[]}))
    if camera:
        context.route("**/data/edition.json?refresh=*",lambda r:r.fulfill(json={"updated":"2026-12-20T12:00:00Z","careerFeed":{"jobs":[]}}))
    page=context.new_page();page.set_default_timeout(15000)
    try:
        page.goto(url,wait_until="domcontentloaded")
        page.locator("main[data-topic]").wait_for()
        bank=page.get_by_role("button",name="Shared Bills",exact=True)
        bank.click()
        dialog=page.get_by_role("dialog",name="Our Shared Bills")
        dialog.get_by_role("navigation",name="Bill Categories").get_by_role("button",name="Test power").click()
        dialog.locator(".home-row").first.click()
        expect(dialog.get_by_label("Date Paid")).to_be_visible()
        expect(dialog.get_by_label("Amount ($)")).to_have_value("94")
        check_width(page,"shared bills dialog")
        assert dialog.get_by_label("Amount ($)").bounding_box()["width"]>100
        assert dialog.get_by_role("button",name="Save Together").bounding_box()["width"]>75
        dialog.get_by_role("button",name="Cancel",exact=True).click()
        dialog.locator(".bill-tabs").get_by_text("CSU Utilities",exact=True).click()
        dialog.locator(".home-row").first.click()
        expect(dialog.locator(".bill-usage")).to_contain_text("100 kWh")
        dialog.get_by_role("button",name="Water",exact=True).click()
        expect(dialog.locator(".bill-usage")).to_contain_text("75 gallons")
        dialog.get_by_role("button",name="Bill Details",exact=True).click()
        expect(dialog.get_by_label("Amount ($)")).to_have_value("27")
        dialog.get_by_role("button",name="Close Bills").click()
        print("PASS compact household bills and edit controls",flush=True)
        page.get_by_role("button",name=re.compile("^My Desk")).first.click()
        grocery_panel=page.locator(".dk-grocery")
        grocery_panel.locator("summary").first.click()
        expect(grocery_panel.get_by_role("checkbox",name="Fixture milk")).to_be_visible()
        grocery_panel.get_by_label("Shopping item").fill("Fixture eggs")
        grocery_panel.get_by_role("button",name="Add item").click()
        expect(grocery_panel.get_by_role("checkbox",name="Fixture eggs")).to_be_visible()
        grocery_panel.get_by_role("checkbox",name="Fixture milk").click()
        expect(grocery_panel.get_by_role("checkbox",name="Fixture milk")).to_have_count(0)
        grocery_panel.get_by_text("Completed (1)",exact=True).click()
        grocery_panel.get_by_role("button",name="Restore",exact=True).click()
        expect(grocery_panel.get_by_role("checkbox",name="Fixture milk")).to_be_visible()
        assert grocery["payload"]["items"]==["Fixture eggs","Fixture milk"]
        assert grocery["payload"]["notes"]=="Fixture note"
        check_width(page,"390px shared grocery checklist")
        print("PASS shared grocery add, complete, restore, versioned storage, and mobile bounds",flush=True)
        if not page.locator(".cam-nav-trigger,.compact-nav-trigger").first.is_visible():
            page.goto(url,wait_until="domcontentloaded")
        page.locator(".cam-nav-trigger,.compact-nav-trigger").first.click()
        page.get_by_role("button",name="Toolbelt",exact=True).first.click()
        tb=page.get_by_role("region",name="Toolbelt")
        expect(tb.locator(".tb-tool")).to_have_count(27,timeout=15000)
        expect(tb.get_by_role("button",name="Open Toolbelt")).to_have_count(0)
        for width in (320,390,768,1440):
            page.set_viewport_size({"width":width,"height":900})
            check_width(page,f"{width}px toolbelt menu")
            layout=tb.locator(".tb-tool").evaluate_all("""cards=>cards.map(card=>{
              const svg=card.querySelector('svg'),copy=card.querySelector('.tb-tool-copy'),
               title=copy.querySelector('strong'),desc=copy.querySelector('small');
              const b=card.getBoundingClientRect(),i=svg.getBoundingClientRect(),t=title.getBoundingClientRect(),d=desc.getBoundingClientRect();
              return {iconInset:i.left-b.left,textInset:t.left-b.left,descriptionInset:d.left-b.left,
               textTop:t.top-b.top,iconTop:i.top-b.top,description:desc.textContent.trim(),
               fits:d.right<=b.right&&t.right<=b.right};
            })""")
            assert len(layout)==27, f"Missing tool cards at {width}px"
            for prop in ("iconInset","textInset","descriptionInset","textTop","iconTop"):
                values=[r[prop] for r in layout]
                assert max(values)-min(values)<=1.1, f"Toolbelt alignment {prop} at {width}px: {values}"
            assert all(r["fits"] and len(r["description"])>20 for r in layout),f"Description overflow or missing description at {width}px"
        page.set_viewport_size({"width":390,"height":900})
        search=tb.get_by_role("searchbox",name="Find a tool")
        search.fill("pdf to docx")
        expect(tb.get_by_role("button",name=re.compile("^File converter"))).to_be_visible()
        expect(tb.locator("[data-tool-id=tv]")).to_have_count(0)
        search.fill("overleaf")
        expect(tb.get_by_role("button",name=re.compile("^LaTeX math editor"))).to_be_visible()
        search.fill("first2apply")
        expect(tb.locator(".tb-tool")).to_have_count(1)
        expect(tb.get_by_role("button",name=re.compile("^Job watch"))).to_be_visible()
        search.fill("no-match-test")
        expect(tb.get_by_text("No tools match.",exact=False)).to_be_visible()
        tb.get_by_role("button",name="Clear tool search").click()
        expect(tb.locator(".tb-tool")).to_have_count(27)
        search.fill("PhotoCraft")
        expect(tb.locator("[data-tool-id=craft-photocraft]")).to_be_visible()
        tb.locator("[data-tool-id=craft-photocraft]").click()
        expect(tb.get_by_role("button",name="Open PhotoCraft",exact=True)).to_be_visible()
        expect(tb.locator("iframe")).to_have_count(0)
        # Use an isolated test frame for deterministic modal geometry and
        # message-handshake assertions (the real release is separately packed).
        context.route("**/craft-apps/photocraft/",lambda r:r.fulfill(
            content_type="text/html",body='<canvas></canvas><script>parent.postMessage({type:"newspaper-craft-ready"},location.origin);addEventListener("message",e=>{if(e.source===parent&&e.origin===location.origin&&e.data?.type==="newspaper-craft-start")parent.postMessage({type:"newspaper-craft-booted"},location.origin)})</script>'))
        tb.get_by_role("button",name="Open PhotoCraft",exact=True).click()
        craft=page.get_by_role("dialog",name="PhotoCraft editor")
        expect(craft).to_be_visible()
        frame=craft.locator("iframe")
        expect(frame).to_have_attribute("sandbox","allow-scripts allow-downloads")
        handle=frame.element_handle()
        craft.get_by_role("button",name="Expand editor",exact=False).click()
        expanded=craft.bounding_box()
        assert abs(expanded["width"]-390)<2 and abs(expanded["height"]-900)<2 and abs(expanded["x"])<2 and abs(expanded["y"])<2,expanded
        assert handle.evaluate('el=>el===document.querySelector(".craft-frame")')
        craft.get_by_role("button",name="Restore size",exact=False).click()
        assert handle.evaluate('el=>el===document.querySelector(".craft-frame")')
        page.once("dialog",lambda prompt:prompt.accept())
        craft.get_by_role("button",name="Close editor",exact=True).click()
        expect(craft).to_have_count(0)
        context.unroute("**/craft-apps/photocraft/")
        tb.get_by_role("button",name="Back to Tools",exact=True).click()
        tb.get_by_role("button",name="Clear tool search").click()
        first=tb.get_by_role("button",name=re.compile("^PDF editor"))
        first.click()
        expect(tb.get_by_role("heading",name="PDF editor",exact=True)).to_be_focused()
        tb.get_by_role("button",name="Back to Tools",exact=True).click()
        expect(first).to_be_focused()
        def choose(name):
            back=tb.get_by_role("button",name="Back to Tools",exact=True)
            if back.count():
                def leave(prompt):
                    assert prompt.message.startswith("Leave this editor?")
                    prompt.accept()
                page.on("dialog",leave)
                try: back.click()
                finally: page.remove_listener("dialog",leave)
            tb.get_by_role("button",name=re.compile("^"+re.escape(name))).click()
            expect(tb.get_by_role("heading",name=name,exact=True)).to_be_focused()
            expect(tb.get_by_text("Loading tool…",exact=True)).to_have_count(0)
            for width in (1440,390):
                page.set_viewport_size({"width":width,"height":900})
                # Let matchMedia, React layout, and the following paint settle after resizing.
                page.evaluate("() => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))")
                check_width(page,f"{width}px {name}")
        def get_download(label):
            with page.expect_download(timeout=25000) as info:
                tb.get_by_role("button",name=label,exact=True).click()
            return Path(info.value.path()).read_bytes()
        def upload(label,data,name,mime):
            tb.get_by_label(label,exact=True).set_input_files({"name":name,"mimeType":mime,"buffer":data})
        from toolbelt_edges import check_edges
        check_edges(page,tb,choose,upload,get_download,uploaded,check_width)
        choose("Unit converter");expect(tb.get_by_role("status").filter(has_text="3.280839895")).to_be_visible()
        choose("Password generator");tb.get_by_role("button",name="Generate password").click();assert len(tb.get_by_label("Generated password").input_value())==24
        choose("JSON formatter");tb.get_by_role("textbox",name="JSON",exact=True).fill('{"a":1}');tb.get_by_role("button",name="Validate and format").click();expect(tb.get_by_role("textbox",name="JSON",exact=True)).to_have_value('{\n  "a": 1\n}')
        formatted=tb.get_by_role("textbox",name="Formatted JSON",exact=True)
        formatted.fill('{"id": 9007199254740993}')
        expect(tb.get_by_role("textbox",name="JSON",exact=True)).to_have_value('{"id":9007199254740993}')
        formatted.fill('{"id":')
        expect(tb.get_by_role("alert").filter(has_text="paused")).to_be_visible()
        choose("Markdown editor");tb.get_by_label("Markdown source").fill("**Fixture bold**");expect(tb.locator(".tb-preview strong")).to_contain_text("Fixture bold")
        tb.get_by_label("Markdown preview").fill("Edited in preview")
        expect(tb.get_by_label("Markdown source")).to_have_value("**Edited in preview**")
        tb.get_by_label("Markdown source").fill("Plain paragraph")
        expect(tb.locator(".lab-paper p")).to_have_text("Plain paragraph")
        tb.get_by_label("Markdown preview").fill("Plain revision")
        expect(tb.get_by_label("Markdown source")).to_have_value("Plain revision")
        choose("LaTeX math editor");expect(tb.locator(".katex")).to_be_visible()
        tb.get_by_label("LaTeX expression").fill(r"V=IR")
        source=get_download("Download main.tex").decode()
        assert r"\documentclass" in source and "V=IR" in source and r"\end{document}" in source
        assert not overleaf_posts, "Source must stay local until the user opens Overleaf"
        with context.expect_page() as new_tab:
            tb.get_by_role("button",name="Open in Overleaf",exact=True).click()
        popup=new_tab.value
        popup.wait_for_load_state("domcontentloaded")
        assert len(overleaf_posts)==1 and overleaf_posts[0].replace("\r\n","\n")==source, overleaf_posts
        popup.close()
        tb.get_by_role("button",name="Full document",exact=True).click()
        doc=tb.get_by_label("Document source")
        expect(doc).to_have_value(source)
        custom=source.replace("V=IR","E=mc^2")
        doc.fill(custom)
        assert get_download("Download main.tex").decode()==custom
        with context.expect_page() as new_tab:
            tb.get_by_role("button",name="Open in Overleaf",exact=True).click()
        popup=new_tab.value
        popup.wait_for_load_state("domcontentloaded")
        assert overleaf_posts[-1].replace("\r\n","\n")==custom
        popup.close()
        choose("Word editor");tb.get_by_role("textbox",name="Document editor").fill("Fixture document created in Toolbelt");docx=get_download("Download DOCX")
        import io
        with zipfile.ZipFile(io.BytesIO(docx)) as z: assert b"Fixture document created in Toolbelt" in z.read("word/document.xml")
        upload("Open DOCX or text",docx,"fixture.docx","application/vnd.openxmlformats-officedocument.wordprocessingml.document")
        expect(tb.get_by_role("textbox",name="Document editor")).to_contain_text("Fixture document created in Toolbelt")
        # Editing cannot race an asynchronous DOCX import.
        editor=tb.get_by_role("textbox",name="Document editor")
        expect(editor).to_have_attribute("contenteditable","true")
        editor.fill("Revised fixture document")
        revised=get_download("Download DOCX")
        with zipfile.ZipFile(io.BytesIO(revised)) as z: assert b"Revised fixture document" in z.read("word/document.xml")
        editor.fill("Fixture document created in Toolbelt")
        pdf=get_download("Export text PDF");assert pdf.startswith(b"%PDF-")
        special=io.BytesIO()
        with zipfile.ZipFile(io.BytesIO(docx)) as z, zipfile.ZipFile(special,"w") as out:
            for item in z.namelist():
                data=z.read(item)
                if item=="word/document.xml":
                    data=data.replace(b"Fixture document created in Toolbelt","Grade ≥ 90 ≤ 100 and π plus ✓".encode())
                out.writestr(item,data)
        choose("File converter")
        tb.get_by_label("Conversion").select_option("docx-pdf")
        upload("Select files",special.getvalue(),"syllabus.docx","application/vnd.openxmlformats-officedocument.wordprocessingml.document")
        unicode_pdf=get_download("Convert and download")
        assert unicode_pdf.startswith(b"%PDF-")
        tb.get_by_label("Conversion").select_option("pdf-text")
        upload("Select files",unicode_pdf,"grades.pdf","application/pdf")
        grades=get_download("Convert and download").decode()
        assert "≥" in grades and "≤" in grades and "90" in grades, grades
        print("PASS DOCX math symbols",flush=True)
        choose("PDF editor");upload("Open PDF",pdf,"fixture.pdf","application/pdf");expect(tb.get_by_text("Page 1 of 1",exact=True)).to_be_visible()
        expect(tb.locator(".tb-pdf-preview canvas")).to_be_visible();expect(tb.locator(".tb-pdf-preview canvas")).to_have_attribute("data-ready","true")
        tb.locator(".tb-pdf-preview canvas").click()
        tb.get_by_label("Annotation text").fill("Fixture annotation")
        expect(tb.locator(".ink-layer text")).to_have_text("Fixture annotation")
        draft=tb.locator(".ink-layer g")
        x=float(draft.locator("circle").get_attribute("cx"))
        draft.press("ArrowRight")
        assert abs(float(draft.locator("circle").get_attribute("cx"))-x-1)<0.01
        tb.get_by_role("button",name="Apply text",exact=True).click()
        expect(tb.get_by_role("button",name="Download edited PDF")).to_be_enabled()
        edited=get_download("Download edited PDF");assert edited.startswith(b"%PDF-")
        extracted=get_download("Extract text").decode();assert "Fixture annotation" in extracted and "Fixture document" in extracted, extracted
        expect(tb.get_by_role("region",name="Export options")).to_be_visible()
        tb.get_by_role("button",name="Find editable text on page",exact=True).click()
        text_picker=tb.get_by_role("combobox",name="Existing text",exact=True)
        expect(text_picker).to_be_visible(timeout=15000)
        text_picker.select_option(label="Fixture document created in Toolbelt")
        tb.get_by_role("textbox",name="Replacement text",exact=True).fill("Updated fixture line")
        tb.get_by_role("button",name="Add replacement to list",exact=True).click()
        tb.get_by_role("button",name="Apply text changes to page",exact=True).click()
        expect(tb.get_by_role("button",name="Download edited PDF",exact=True)).to_be_enabled(timeout=20000)
        rewritten=get_download("Extract text").decode()
        assert "Updated fixture line" in rewritten and "Fixture document" not in rewritten, rewritten
        tb.get_by_role("button",name="Undo last PDF change",exact=True).click()
        expect(tb.get_by_role("button",name="Download edited PDF",exact=True)).to_be_enabled(timeout=20000)
        assert "Fixture document" in get_download("Extract text").decode()

        choose("File converter");tb.get_by_label("Conversion").select_option("pdf-docx");upload("Select files",edited,"fixture.pdf","application/pdf")
        converted=get_download("Convert and download")
        with zipfile.ZipFile(io.BytesIO(converted)) as z: assert b"Fixture annotation" in z.read("word/document.xml")
        choose("Document comparison");tb.get_by_label("Original text").fill("Alpha\nOld");tb.get_by_label("Revised text").fill("Alpha\nNew");tb.get_by_role("button",name="Compare documents").click();expect(tb.locator(".tb-added")).to_contain_text("New");expect(tb.locator(".tb-removed")).to_contain_text("Old")
        # Generate a real raster fixture locally in the browser.
        png=base64.b64decode(page.evaluate("""()=>{let c=document.createElement('canvas');c.width=800;c.height=220;let g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.font='bold 55px Arial';g.fillStyle='black';g.fillText('TOOLBELT TEST',40,130);return c.toDataURL().split(',')[1]}"""))
        choose("Image studio");upload("Open image",png,"fixture.png","image/png");expect(tb.get_by_role("button",name="Download image")).to_be_enabled();preview=tb.locator(".tb-image-preview")
        studio=tb.locator(".photo-studio")
        def image_button(label):
            studio.get_by_role("button",name=label,exact=True).click()
        adjustments=[("Color","Saturation"),("Color","Warmth"),("Effects","Sharpness"),
                     ("Light","Contrast"),("Light","Brightness"),("Skin","Skin tint"),
                     ("Color mix","Hue shift"),("Transparency","Opacity")]
        for panel,slider in adjustments:
            image_button(panel)
            control=studio.get_by_role("slider",name=slider,exact=True)
            control.fill("45")
            expect(control).to_have_value("45")
        page.wait_for_function("()=>document.querySelector('.tb-image-preview').getContext('2d').getImageData(0,0,1,1).data[3]<150")
        image_button("Restore original")
        for panel,slider in adjustments:
            image_button(panel)
            expect(studio.get_by_role("slider",name=slider,exact=True)).to_have_value("100" if slider=="Opacity" else "0")
        image_button("Remove sampled color")
        expect(studio.get_by_text(re.compile("pixels made transparent"))).to_be_visible()
        page.wait_for_function("()=>document.querySelector('.tb-image-preview').getContext('2d').getImageData(0,0,1,1).data[3]===0")
        image_button("Crop")
        image_button("1:1")
        page.wait_for_function("()=>document.querySelector('.tb-image-preview').width===220")
        exported=get_download("Download image")
        assert exported.startswith(b"\x89PNG")
        assert page.evaluate("""async data=>{
          const b=await createImageBitmap(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'}))
          const g=document.createElement('canvas').getContext('2d')
          g.drawImage(b,0,0)
          return b.width===220&&b.height===220&&g.getImageData(0,0,1,1).data[3]===0
        }""",base64.b64encode(exported).decode())
        choose("OCR & searchable PDFs");upload("Choose scan or photo",png,"scan.png","image/png");tb.get_by_role("button",name="Recognize text").click();expect(tb.get_by_role("textbox",name="Recognized text")).to_have_value(re.compile(r"TOOLBELT\s+TEST",re.I),timeout=85000)
        tb.get_by_text("Generate a searchable PDF",exact=True).click();searchable=get_download("Recognize text");assert searchable.startswith(b"%PDF-")
        choose("PDF editor");upload("Open PDF",searchable,"searchable.pdf","application/pdf");expect(tb.get_by_text("Page 1 of 1",exact=True)).to_be_visible();assert re.search(r"TOOLBELT\s+TEST",get_download("Extract text").decode(),re.I)
        choose("QR code maker")
        maker=tb.get_by_role("region",name="QR code maker workspace")
        expect(maker.get_by_role("button",name="Download PNG")).to_be_disabled()
        maker.get_by_role("textbox",name="Link or text").fill("https://example.test/scorecard")
        expect(maker.get_by_alt_text("Live QR code preview")).to_be_visible()
        assert b"<svg" in get_download("Download SVG")
        upload("Center icon (optional)",png,"fixture.png","image/png")
        expect(maker.get_by_alt_text("Uploaded center icon")).to_be_visible()
        assert b"data:image/png;base64," in get_download("Download SVG")
        code=get_download("Download PNG")
        assert code.startswith(b"\x89PNG") and int.from_bytes(code[16:20],"big")==1024 and int.from_bytes(code[20:24],"big")==1024
        expect(tb.get_by_role("region",name="Export options")).to_be_visible()
        maker.get_by_label("Code color").fill("#ffffff")
        expect(maker.get_by_role("alert")).to_contain_text("contrast")
        expect(maker.get_by_role("button",name="Download PNG")).to_be_disabled()
        maker.get_by_role("button",name="Reset colors").click()
        expect(maker.get_by_role("button",name="Download PNG")).to_be_enabled()
        for width in (320,390,1440):
            page.set_viewport_size({"width":width,"height":900})
            check_width(page,f"{width}px QR code maker")
        page.set_viewport_size({"width":390,"height":900})
        maker.get_by_role("button",name="Remove icon").click()
        assert b"<image " not in get_download("Download SVG")
        print("PASS QR code maker local logo, PNG/SVG export, contrast and mobile/desktop layout",flush=True)
        choose("PDF sharing & QR");tb.get_by_role("textbox",name="Link or text for QR code").fill("https://example.test/document");tb.get_by_role("button",name="Generate QR code").click();expect(tb.get_by_alt_text("Generated QR code")).to_be_visible();assert get_download("Download QR image").startswith(b"\x89PNG")
        upload("Choose PDF to share",pdf,"fixture.pdf","application/pdf");tb.get_by_text("I intend to upload this file",exact=False).click();tb.get_by_role("button",name="Upload PDF and create link").click();expect(tb.get_by_role("textbox",name="Link or text for QR code")).to_have_value(re.compile("storage/v1/object/sign/"));assert len(uploaded)==1
        page.once("dialog",lambda d:d.dismiss())
        tb.get_by_role("button",name="Delete and revoke").click()
        assert len(uploaded)==1
        page.once("dialog",lambda d:d.accept());tb.get_by_role("button",name="Delete and revoke").click();expect(tb.get_by_role("button",name="Delete and revoke")).to_have_count(0);assert not uploaded
        choose("Word finder");tb.get_by_label("Word or description").fill("longing for the past");tb.get_by_role("button",name="Find words").click();expect(tb.get_by_text("nostalgia",exact=True)).to_be_visible()
        choose("Recipe reader");tb.get_by_label("Recipe URL").fill("https://www.recipetineats.com/rice/");tb.get_by_role("button",name="Extract recipe",exact=True).click();expect(tb.get_by_text("1 cup rice",exact=True)).to_be_visible();expect(tb.get_by_text("Cook rice",exact=True)).to_be_visible()
        tb.get_by_text(re.compile("^Fixture pasta")).click()
        expect(tb.get_by_text("Pasta",exact=True)).to_be_visible()
        tb.get_by_label("Search shared recipes").fill("not-a-match")
        expect(tb.get_by_text("No matching saved recipes.",exact=True)).to_be_visible()
        tb.get_by_label("Search shared recipes").fill("")
        expect(tb.get_by_text(re.compile("^Fixture pasta"))).to_be_visible()
        print("PASS shared recipes browse, source, and search",flush=True)
        choose("Job watch");expect(tb.get_by_text(job_title,exact=True).first).to_be_visible(timeout=30000);expect(tb.get_by_text(re.compile("Live boards reached: 13/13"))).to_be_visible()
        expect(tb.get_by_text(re.compile("Direct career pages .*1/1 collected"))).to_be_visible()
        push=tb.get_by_role("region",name="Background job notifications")
        expect(push.get_by_role("button",name="Enable background alerts")).to_be_enabled(timeout=20000)
        assert "enable" not in push_actions, "No opt-in until a user clicks"
        roles=job_title+"\n"+("FPGA" if camera else "Technical writer")
        push.get_by_label("Alert roles").fill(roles)
        push.get_by_label("Alert locations").fill("Colorado Springs\nSeattle metro")
        push.get_by_label("Exclude titles containing").fill("Director\nSenior")
        push.get_by_label("Notification frequency").select_option("120")
        push.get_by_role("button",name="Preview matching jobs").click()
        expect(push.get_by_text(re.compile(r"2 of 2 loaded listings match"))).to_be_visible()
        push.get_by_role("button",name="Enable background alerts").click()
        expect(push.get_by_text("Enabled on this device",exact=False)).to_be_visible()
        assert push_config["preferences"]=={"roles":roles.splitlines(),"locations":["Colorado Springs","Seattle metro"],"exclude":["Director","Senior"],"interval":120}
        push.get_by_role("button",name="Send test notification").click()
        expect(push.get_by_text("Test accepted",exact=False)).to_be_visible()
        tb.get_by_label("Role or keyword").fill("fixture changed")
        expect(push.get_by_label("Alert roles")).to_have_value(roles)
        expect(push.get_by_role("button",name="Save alert preferences")).to_be_disabled()
        push.get_by_label("Alert roles").fill("fixture changed\nCybersecurity")
        push.get_by_label("Notification frequency").select_option("1440")
        push.get_by_role("button",name="Save alert preferences").click()
        expect(push.get_by_text(re.compile("Watching 2 roles across 2 locations.*Daily digest"))).to_be_visible()
        assert push_config["preferences"]["roles"]==["fixture changed","Cybersecurity"]
        assert push_config["preferences"]["interval"]==1440
        push.get_by_role("button",name="Disable on this device").click()
        expect(push.get_by_text("Off on this device",exact=True)).to_be_visible()
        assert not push_config and "test" in push_actions and "disable" in push_actions
        check_width(page,"390px job notification controls")
        assert page.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();return r?.active?.scriptURL.includes('job-watch-sw.js')}"), "worker not active"
        choose("Open article finder");tb.get_by_label("Article title or DOI").fill("Fixture open article");tb.get_by_role("button",name="Find open articles").click();expect(tb.get_by_text("Fixture open article",exact=True)).to_be_visible()
        tb.get_by_role("button",name="Back to Tools",exact=True).click()
        tb.get_by_role("button",name="Live television is in Streaming").click()
        expect(page.locator("main[data-topic]")).to_have_attribute("data-topic","Streaming")
        stream=page.get_by_role("region",name="Streaming",exact=True)
        expect(stream.get_by_role("heading",name="Streaming",exact=True)).to_be_visible()
        for name,service_url in [("Netflix","https://www.netflix.com/browse"),("Hulu","https://www.hulu.com/"),("Prime Video","https://www.primevideo.com/"),("YouTube","https://www.youtube.com/")]:
            link=stream.get_by_role("link",name="Open "+name,exact=True)
            expect(link).to_have_attribute("href",service_url)
            page.wait_for_function("(name)=>{const a=[...document.querySelectorAll('.streaming-service')].find(x=>x.getAttribute('aria-label')===name);const i=a?.querySelector('img');return i?.complete&&i.naturalWidth>0}",arg="Open "+name)
        expect(stream.locator(".streaming-mark img")).to_have_count(14)
        page.wait_for_function("() => [...document.querySelectorAll(\'.streaming-mark img\')].every(i=>i.complete&&i.naturalWidth>0)")
        for width in (320,390,768,1440):
            page.set_viewport_size({"width":width,"height":900});check_width(page,f"{width}px streaming")
        page.set_viewport_size({"width":390,"height":900})
        stream.get_by_role("navigation",name="Streaming sections").get_by_role("button",name="Live television",exact=True).click()
        tb=stream.get_by_role("region",name="Live television",exact=True)
        tb.get_by_role("button",name=re.compile("^DW English")).click();video=tb.locator("video");expect(video).to_be_visible()
        expect(tb.get_by_text("Playing live",exact=False)).to_be_visible(timeout=25000)
        page.wait_for_function("() => {const v=document.querySelector('.tb-video');return v&&v.videoWidth>0&&v.currentTime>0.15&&!v.paused}",timeout=20000)
        assert any(x.endswith("fixture.ts") for x in tv_requests),"No media segments loaded"
        tb.get_by_role("button",name="Turn on sound").click()
        page.wait_for_function("() => !document.querySelector('.tb-video').muted")
        expect(tb.get_by_text("Playing live",exact=True)).to_be_visible()
        tb.get_by_role("button",name="Try alternate feed").click()
        expect(tb.get_by_text("Alternate feed 1",exact=True)).to_be_visible()
        expect(tb.get_by_text("Playing live",exact=False)).to_be_visible(timeout=25000)
        assert any("amagi.tv" in x for x in tv_requests),"Alternate source not requested"
        page.wait_for_function("() => {const v=document.querySelector('.tb-video');return v&&v.videoWidth>0&&v.currentTime>0.1&&!v.paused}",timeout=10000)
        tv_fail=True
        tb.get_by_role("button",name="Reconnect").click()
        expect(tb.get_by_text("The stream did not start.",exact=False)).to_be_visible(timeout=30000)
        tb.get_by_role("button",name="Close player").click()
        expect(tb.locator("video")).to_have_count(0)
        check_width(page,"390px TV tool")
        page.goto(url+"?jobwatch=1",wait_until="domcontentloaded")
        expect(page.get_by_role("region",name="Toolbelt").get_by_role("heading",name="Job watch",exact=True)).to_be_visible(timeout=20000)
        print("PASS Toolbelt browser file transforms, OCR, QR sharing, online providers, video decoding, stream fallback, and job notification opt-in/deep link",flush=True)
        expect(page.locator(".audit-nav")).to_have_count(0)
        allow_admin=True
        page.goto(url,wait_until="domcontentloaded")
        page.get_by_role("button",name="Admin/Dev",exact=True).click()
        room=page.locator(".dev-room")
        room.get_by_role("button",name="Progress Notes",exact=True).click()
        room.locator(".dev-compose summary").click()
        room.get_by_label("Note Category").select_option("Testing")
        room.get_by_label("Private developer note").fill("Check signed-in controls\nConfirm permissions")
        room.get_by_role("button",name="Save Note").click()
        row=room.locator(".dev-record")
        expect(row.locator(":scope > summary")).to_contain_text("Check signed-in controls")
        expect(row.locator(".admin-expanded")).not_to_be_visible()
        room.get_by_label("Search Entries").fill("permissions testing")
        room.locator(".paper-log > .admin-filters > summary").click()
        room.get_by_label("Filter by Author").select_option("Ti")
        room.get_by_label("From",exact=True).fill("2026-12-21")
        room.get_by_label("To",exact=True).fill("2026-12-21")
        row.locator(":scope > summary").click()
        expect(row.locator(".admin-expanded")).to_contain_text("Confirm permissions")
        room.get_by_label("Request type",exact=True).select_option("Design")
        expect(row).to_have_count(0)
        room.get_by_role("button",name="Clear filters",exact=True).click()
        expect(row).to_have_count(1)
        check_width(page,"390px admin")
        room.get_by_role("button",name="Feedback",exact=True).click()
        expect(room.get_by_label("Private developer note")).to_have_count(0)
        filters=room.locator(".paper-log > .admin-filters")
        if not filters.evaluate("el=>el.open"): filters.locator("summary").click()
        room.get_by_label("Sort entries").select_option("Critical")
        room.get_by_label("Filter labels").select_option("Feature request")
        room.get_by_role("button",name="Security events",exact=True).click()
        expect(room.get_by_text("Journal setup completed",exact=True).first).to_be_visible()
        check_width(page,"390px setup events")
        room.get_by_role("button",name="Audit Log",exact=True).click()
        expect(room.locator(".audit-log")).to_be_visible()
        print("PASS admin-only tabs, progress note, category filter and audit",flush=True)
    finally:
        context.close()

