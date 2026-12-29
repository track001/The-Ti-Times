"""Exercise the shared recipe UI using synthetic credentials; never contact Google or write production data."""
import base64
import json
import time
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import expect

def check_shared_recipes(browser, url, width, site, navigate, check_width):
    user={"id":"00000000-0000-4000-8000-000000000001","email":"recipe-fixture@example.test"}
    claims=base64.urlsafe_b64encode(json.dumps({"exp":int(time.time())+3600}).encode()).decode()
    session={"access_token":"fixture."+claims+".fixture","user":user}
    recipes=[
       {"id":"00000000-0000-4000-8000-000000000011","title":"Fixture sukiyaki rice","cuisine":"Japanese","source":"https://example.test/rice","ingredients":["150 g rice","100 g beef","Soy sauce"],"steps":["About 50 min · Serves 1","Rinse and cook the rice."],"added_at":"2026-12-22T19:00:00Z"},
       {"id":"00000000-0000-4000-8000-000000000012","title":"Fixture grilled cheese","cuisine":"American","source":"","ingredients":["Sourdough","Cheddar"],"steps":["About 30 min · Serves 2","Toast until golden."],"added_at":"2026-12-21T19:00:00Z"}
    ]
    for signed_in in (False,True):
        ctx=browser.new_context(viewport={"width":width,"height":900},reduced_motion="reduce",device_scale_factor=1)
        pdf_fixture=ctx.new_page()
        pdf_fixture.set_content("<p>Private fixture recipe PDF</p>")
        pdf_data=base64.b64encode(pdf_fixture.pdf()).decode()
        pdf_fixture.close()
        grocery={"version":5,"payload":{"version":1,"items":["2 tbsp soy sauce"],"completed":[],"notes":"keep"}}
        meals=[]
        writes=[]
        posts=[]
        requests=[]
        if signed_in:
            ctx.add_init_script("sessionStorage.setItem("+json.dumps("newspaper-session:"+site)+","+json.dumps(json.dumps(session))+")")
        def mock(route):
            req=route.request
            if ".supabase.co/" not in req.url:
                route.abort()
                return
            headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, POST, PATCH, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type, prefer"}
            if req.method=="OPTIONS":
                route.fulfill(status=204,headers=headers)
            elif "/auth/v1/user" in req.url:
                route.fulfill(json=user,headers=headers)
            elif any(x in req.url for x in ("rpc/newspaper_account_access","rpc/newspaper_dining_access","rpc/paper_pair_access")):
                route.fulfill(json=signed_in,headers=headers)
            elif "/rest/v1/paper_meal_plans" in req.url and req.method=="POST":
                meals.append(req.post_data_json)
                route.fulfill(status=201,body="",headers=headers)
            elif "/rest/v1/newspaper_shared_grocery" in req.url:
                if req.method=="PATCH":
                    writes.append(req.post_data_json)
                    grocery.update(req.post_data_json)
                route.fulfill(json=[grocery] if signed_in else [],headers=headers)
            elif "/rest/v1/newspaper_shared_recipes" in req.url:
                requests.append(req.url)
                result=[{"printer_pdf":pdf_data}] if "select=printer_pdf" in req.url and signed_in else recipes if signed_in else []
                route.fulfill(json=result,headers=headers)
            elif "/rest/v1/newspaper_desk" in req.url and req.method=="POST":
                posts.extend(req.post_data_json)
                route.fulfill(status=201,body="",headers=headers)
            elif req.method=="GET":
                route.fulfill(json=[],headers=headers)
            elif "/rest/v1/rpc/" in req.url:
                route.fulfill(json=False,headers=headers)
            else:
                route.abort()
        ctx.route("https://**/*",mock)
        page=ctx.new_page()
        page.set_default_timeout(12000)
        try:
            page.goto(url,wait_until="domcontentloaded")
            page.locator("main[data-topic]").wait_for()
            if signed_in:
                expect(page.get_by_text(user["email"],exact=False).first).to_be_visible()
            navigate(page,"Restaurants of the Week")
            pick=page.locator(".michelin-card")
            expect(pick).to_be_visible()
            if "December 2026" in page.locator(".michelin-heading").inner_text():
                expect(pick.locator("h3")).to_have_text("Kizaki")
            assert pick.evaluate("el => el.compareDocumentPosition(document.querySelector('.dining-subnav')) & Node.DOCUMENT_POSITION_FOLLOWING")
            pick.locator("summary.dining-summary").click()
            pick.get_by_role("button",name="Plan a meal",exact=True).click()
            save=pick.get_by_role("button",name="Save to both desks",exact=True)
            if signed_in:
                save.click()
                expect(pick.get_by_text("Saved to both desks under Shared restaurants.",exact=True)).to_be_visible()
                assert len(meals)==1 and meals[0]["title"]==pick.locator("h3").text_content().strip()
            else:
                expect(save).to_have_count(0)
                assert not meals
            check_width(page,f"{width}px Michelin meal editor")
            print(f"PASS {width}px monthly Michelin card and pair permissions {signed_in=}",flush=True)
            pick.locator("summary.dining-summary").click()
            tab=page.get_by_role("button",name="Recipes together",exact=True)
            if not signed_in:
                expect(tab).to_have_count(0)
                expect(page.locator(".recipe-leaf")).to_have_count(0)
                assert not requests, "Guest requested private recipe data"
            else:
                tab.click()
                leaves=page.locator(".recipe-leaf")
                expect(leaves).to_have_count(2)
                first=leaves.filter(has_text="Fixture sukiyaki rice")
                second=leaves.filter(has_text="Fixture grilled cheese")
                first.locator("summary").first.click()
                expect(first).to_have_attribute("open","")
                first.get_by_role("button",name="Open Printer Friendly").click()
                print_view=first.get_by_role("article",name="Fixture sukiyaki rice printer-friendly view")
                expect(print_view).to_be_visible()
                expect(print_view).to_contain_text("150 g rice")
                expect(print_view).to_contain_text("Rinse and cook the rice.")
                pdf_link=first.get_by_role("link",name="Open PDF in New Tab")
                expect(pdf_link).to_be_visible()
                expect(pdf_link).to_have_attribute("target","_blank")
                assert pdf_link.get_attribute("href").startswith("blob:")
                assert pdf_link.evaluate("async el => (await (await fetch(el.href)).text()).startsWith('%PDF-')")
                expect(first.locator("iframe")).to_have_count(0)
                check_width(page,f"{width}px private recipe print view")
                first.get_by_role("button",name="Close Printer Friendly").click()
                expect(print_view).to_have_count(0)
                first.get_by_label("150 g rice",exact=True).check()
                expect(first.get_by_text("2 left",exact=True)).to_be_visible()
                add=first.get_by_role("button",name="Add missing to shared groceries")
                add.click()
                expect(first.get_by_text("Added 1 to shared groceries.",exact=False)).to_be_visible()
                assert grocery["payload"]["items"]==["2 tbsp soy sauce","100 g beef"]
                assert grocery["payload"]["notes"]=="keep"
                add.click()
                expect(first.get_by_text("Nothing new to add.",exact=False)).to_be_visible()
                assert len(writes)==1
                second.locator("summary").first.click()
                expect(second).to_have_attribute("open","")
                second.get_by_role("button",name="Open Printer Friendly").click()
                expect(second.get_by_role("article",name="Fixture grilled cheese printer-friendly view")).to_contain_text("Toast until golden.")
                expect(second.get_by_role("link",name="Open PDF in New Tab")).to_be_visible()
                check_width(page,f"{width}px recipe without publisher source")
                expect(first).not_to_have_attribute("open","")
                first.locator("summary").first.click()
                expect(first.get_by_label("150 g rice",exact=True)).to_be_checked()
                expect(second).not_to_have_attribute("open","")
                check_width(page,f"{width}px authorized expanded recipe")
                first.get_by_role("button",name="Plan a meal",exact=True).click()
                first.get_by_label("Date",exact=True).fill("2026-12-29")
                first.get_by_label("Time (Mountain)",exact=True).fill("18:00")
                url_params=parse_qs(urlparse(first.get_by_role("link",name="Add to Google Calendar").get_attribute("href")).query)
                assert url_params["text"]==["Fixture sukiyaki rice"]
                assert url_params["ctz"]==["America/Denver"]
                assert "150 g rice" in url_params["details"][0]
                check_width(page,f"{width}px recipe calendar form")
                page.get_by_role("searchbox",name="Find by ingredients").fill("rice beef")
                expect(leaves).to_have_count(1)
                expect(first).to_be_visible()
                page.get_by_role("button",name="Clear filters").click()
                expect(leaves).to_have_count(2)
            if site=="ti":
                navigate(page,"Learning")
                nav=page.get_by_role("navigation",name="Learning subjects")
                nav.get_by_role("button",name="Quantum Computing").click()
                page.locator(".study-course summary").filter(has_text="Experiment with a qubit").click()
                page.get_by_role("button",name="H gate",exact=True).click()
                expect(page.locator(".study-probabilities")).to_contain_text("50%")
                page.locator(".study-course summary").filter(has_text="Try a question").click()
                page.locator(".study-answers button").first.click()
                expect(page.locator(".study-feedback")).to_contain_text("Good practice")
                page.locator(".study-answers button").nth(1).click()
                expect(page.locator(".study-feedback")).to_contain_text("You got it")
                expect(page.locator(".study-progress")).to_contain_text("1 of 5 mastered")
                if signed_in:
                    expect(page.locator(".study-progress")).to_contain_text("Signed-in progress")
                    page.wait_for_timeout(500)
                    assert any(x["item_key"]=="ti-study-course-quantum" for x in posts),"No private progress save"
                else:
                    assert not posts,"Guest attempted account write"
                check_width(page,f"{width}px quantum course ({signed_in=})")
                nav.get_by_role("button",name="Banking History").click()
                page.locator(".study-course summary").filter(has_text="Try a loan and repayment").click()
                page.get_by_role("button",name="Issue $100 loan").click()
                expect(page.locator(".study-ledger strong").first).to_have_text("$100")
                check_width(page,f"{width}px banking ({signed_in=})")
                navigate(page,"Church")
                page.get_by_role("navigation",name="Church sections").get_by_role("button",name="Christian History").click()
                page.locator(".study-timeline button").nth(1).click()
                page.locator(".study-course summary").filter(has_text="Try a question").click()
                page.locator(".study-answers button").first.click()
                expect(page.locator(".study-feedback")).to_contain_text("Answer:")
                check_width(page,f"{width}px Christian history ({signed_in=})")
            navigate(page,"Career" if site=="ti" else "Career Opportunities")
            prefs=page.locator(".career-personal")
            if not signed_in:
                expect(prefs).to_have_count(0)
            else:
                prefs.locator("summary").first.click()
                prefs.get_by_label("Roles to prioritize").fill("Test engineer")
                prefs.get_by_label("Skills I enjoy").fill("DSP")
                prefs.get_by_label("Job types to hide").fill("Sales")
                prefs.locator(".career-import summary").click()
                prefs.get_by_label("Overleaf project").fill("https://www.overleaf.com/project/fixture")
                expect(prefs.get_by_role("link",name="Open résumé in Overleaf")).to_be_visible()
                upload=prefs.locator('input[type=file]')
                def resume_file(name,mime,content,skill):
                    upload.set_input_files({"name":name,"mimeType":mime,"buffer":content})
                    expect(prefs.locator(".career-suggestions textarea")).to_have_value(__import__('re').compile(skill),timeout=18000)
                resume_file("private.tex","text/plain",br"\textbf{Python, FPGA} example@example.test","FPGA")
                import io, zipfile
                with io.BytesIO() as buf:
                    with zipfile.ZipFile(buf,"w") as z:
                        z.writestr("word/document.xml",'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>MATLAB</w:t></w:r></w:p></w:body></w:document>')
                        z.writestr("[Content_Types].xml",'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
                    resume_file("private.docx","application/vnd.openxmlformats-officedocument.wordprocessingml.document",buf.getvalue(),"MATLAB")
                print_page=ctx.new_page()
                print_page.set_content("<p>PowerShell example@example.test</p>")
                pdf=print_page.pdf()
                print_page.close()
                resume_file("private.pdf","application/pdf",pdf,"PowerShell")
                check_width(page,f"{width}px career preferences")
                prefs.get_by_role("button",name="Save preferences",exact=True).click()
                expect(prefs.get_by_role("status")).to_contain_text("Saved to your private desk")
                pref=next(x for x in posts if x["item_key"].endswith("career-preferences-v1"))
                encoded=pref["payload"]["value"]
                assert "example@example" not in encoded and "overleaf.com" not in encoded and "private.pdf" not in encoded
                assert json.loads(encoded)["resume"]=="PowerShell"
                prefs.get_by_role("button",name="Show standard results").click()
                expect(prefs.get_by_role("button",name="Resume preferences")).to_be_visible()
            if not signed_in:
                expect(page.get_by_role("button",name="Toolbelt",exact=True)).to_have_count(0)
                expect(page.locator(".tb-workspace")).to_have_count(0)
                print(f"PASS {width}px guest Toolbelt hidden",flush=True)
            print(f"PASS {width}px career preferences {signed_in=}",flush=True)
            print(f"PASS {width}px recipes and applicable learning features, {'authorized fixture' if signed_in else 'guest'}",flush=True)
        finally:
            ctx.close()
