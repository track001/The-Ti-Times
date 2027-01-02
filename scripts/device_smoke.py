from playwright.sync_api import sync_playwright
from pathlib import Path

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    for width in [390,1440]:
        context = browser.new_context(viewport={"width":width,"height":844})
        context.route("**/*",lambda r:r.fulfill(content_type="text/html",body='<main></main>'))
        def start(seed=False):
            page=context.new_page()
            page.goto("https://example.test/")
            page.evaluate("""([seed,mobile])=>{
              Object.defineProperty(navigator,'standalone',{value:mobile})
              const user={id:'fixture',email:'reader@example.test'}
              const token='x.'+btoa(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600}))+'.x'
              const s={user,access_token:token,refresh_token:'fixture',paperStart:Date.now()}
              if(seed)sessionStorage.setItem('newspaper-session:ti',JSON.stringify(s))
              window.fetch=async (url,opts)=>{
                let data=true
                if(url.includes('/auth/v1/user'))data=user
                if(url.includes('/auth/v1/token'))data={...s,refresh_token:'rotated'}
                if(url.includes('/newspaper_desk'))data=[]
                if(url.includes('/paper_reader_devices'))data={sid:'sample',until:Date.now()+86400000}
                return new Response(JSON.stringify(data))
              }
            }""",[seed,width==390])
            page.add_script_tag(content=Path('fixture.js').read_text())
            page.evaluate("paper.initializeAccount()")
            return page
        page=start(True)
        assert page.evaluate('paper.deviceOptions().days')==(30 if width==390 else 14)
        assert page.evaluate('paper.accountReady()')
        page.close()
        page=start()
        assert not page.evaluate('paper.accountReady()')
        page.close()
        page=start(True)
        page.evaluate("paper.readerDevices('remember')")
        page.close()
        for _ in range(2):
            page=start()
            assert page.evaluate('paper.accountReady() && paper.deviceOptions().active')
            if _==0:
                page.close()
        page.evaluate("paper.signOut()")
        page.evaluate("navigator.locks.request('newspaper-session:ti:remember-v1',()=>true)")
        page.close()
        assert not start().evaluate('paper.accountReady()')
        context.close()
        print("PASS",width)
    browser.close()
