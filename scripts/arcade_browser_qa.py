"""Arcade regression on real Chromium, network-isolated; no production account or score writes."""
import base64, functools, http.server, json, os, re, shutil, tempfile, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from responsive_layout import ROOT, SITE, TI, QuietHandler, navigate
PROFILE='Arcade QA Player'
AVATAR='https://lh3.googleusercontent.com/qa-avatar'
EMAIL='arcade-fixture@example.test'
PNG=base64.b64decode('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7')
def open_arcade(page):
    if TI:
        navigate(page,'Entertainment')
        if page.viewport_size['width']>=1000:
            layout=page.locator('.ti-game-reading-layout').evaluate("e=>{const n=e.querySelector('.ti-game-articles').getBoundingClientRect(),b=e.querySelector('.block-garden').getBoundingClientRect();return {sameTop:Math.abs(n.top-b.top)<2,beside:n.right<b.left}}")
            assert layout['sameTop'] and layout['beside'],layout
        dialog=page.get_by_role('dialog',name='Falling blocks arcade')
        if not dialog.count(): page.get_by_role('button',name='Open arcade').click()
        expect(dialog).to_be_visible()
    else:
        singer=page.get_by_role('button',name='Singing firefly')
        if not singer.count():
            page.get_by_role('button',name='Appearance',exact=True).click()
            page.get_by_role('checkbox',name='Fireflies',exact=True).check()
            page.get_by_role('button',name='Close appearance',exact=True).click()
        singer.press('Enter')
        dialog=page.get_by_role('dialog',name='Eat Your Playlist - Sky Force Edition')
        expect(dialog).to_be_visible()
        dialog.get_by_role('button',name=re.compile('^Leaderboard')).click()
    return dialog
def check_bounds(dialog):
    v=dialog.evaluate("e=>({w:e.clientWidth,sw:e.scrollWidth,x:e.getBoundingClientRect().left,r:e.getBoundingClientRect().right,vw:innerWidth})")
    assert v['sw']<=v['w']+2 and v['x']>=0 and v['r']<=v['vw']+1,v
def play_blocks(browser,url,width):
    ctx=browser.new_context(viewport={'width':width,'height':900},has_touch=width<500,is_mobile=width<500,reduced_motion='no-preference')
    ctx.route('https://**/*',lambda r:r.abort())
    page=ctx.new_page()
    try:
        page.goto(url,wait_until='domcontentloaded')
        page.locator('main[data-topic]').wait_for()
        d=open_arcade(page); check_bounds(d)
        board=d.locator('.bg-board')
        expect(board.locator('> i')).to_have_count(200)
        size=board.locator('> i').first.bounding_box()
        assert abs(size['width']-size['height'])<1.1,size
        d.get_by_role('button',name='Play',exact=True).click()
        if width<500:
            d.get_by_role('button',name='Move left').tap()
            d.get_by_role('button',name='Rotate clockwise').tap()
            d.get_by_role('button',name='Hard drop').tap()
            d.get_by_role('button',name='Hold',exact=True).tap()
            d.get_by_role('button',name='Soft drop').tap()
        else:
            board.press('ArrowLeft');board.press('ArrowUp');board.press('Space');board.press('c');board.press('ArrowDown')
        n=int(d.locator('.bg-stats strong').first.inner_text().replace(',',''))
        assert n>0,n
        expect(d.get_by_role('button',name='Hold',exact=True)).to_be_disabled()
        d.get_by_role('button',name='Pause',exact=True).click()
        expect(d.get_by_text('Paused',exact=True)).to_be_visible()
        d.get_by_role('button',name='Resume',exact=True).first.click()
        for _ in range(40):
            if d.get_by_text('Garden full',exact=True).is_visible():break
            if width<500: d.get_by_role('button',name='Hard drop').tap()
            else: board.press('Space')
        expect(d.get_by_text('Garden full',exact=True)).to_be_visible()
        d.get_by_role('button',name='Save high score').click()
        expect(d.get_by_text('Unsaved:',exact=False)).to_be_visible()
        expect(d.get_by_role('button',name='Sign in with Google')).to_be_visible()
        expect(d.get_by_role('button',name='Save score',exact=True)).to_have_count(0)
        print(f'PASS {width}px {"touch" if width<500 else "keyboard"} gameplay: 200 square cells, rotation, drop, hold, pause, game over, pending score and guest sign-in gate',flush=True)
    finally:ctx.close()
def identity(browser,url,width,mode):
    ctx=browser.new_context(viewport={'width':width,'height':900},has_touch=width<500,is_mobile=width<500)
    user={'id':'00000000-0000-4000-8000-000000000091','email':EMAIL,'user_metadata':{'full_name':PROFILE,'avatar_url':AVATAR},'app_metadata':{'provider':'google'}}
    token='fixture.'+base64.urlsafe_b64encode(json.dumps({'exp':int(time.time())+3600}).encode()).decode()+'.fixture'
    session={'access_token':token,'user':user}
    key='ti-block-pending-v1' if TI else 'solafliy-orbit-pending-v2'
    pending={'score':124,'lines':2} if TI else {'score':100,'apples':10,'bossDefeated':False}
    site='ti' if TI else 'solafliy'
    ctx.add_init_script('sessionStorage.setItem('+json.dumps('newspaper-session:'+site)+','+json.dumps(json.dumps(session))+');sessionStorage.setItem('+json.dumps(key)+','+json.dumps(json.dumps(pending))+');')
    calls=[]; own=[]
    other={'rank':1,'alias':'Other gamer','display_mode':'alias','avatar_url':None,'score':2000,'lines':20,'apples':100,'boss_defeated':False,'is_you':False}
    def mock(route):
        req=route.request
        headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'authorization, apikey, content-type, prefer'}
        if req.method=='OPTIONS':route.fulfill(status=204,headers=headers)
        elif req.url==AVATAR:route.fulfill(status=200,body=PNG,content_type='image/gif')
        elif '/auth/v1/user' in req.url:route.fulfill(json=user,headers=headers)
        elif '/rest/v1/rpc/newspaper_account_access' in req.url:route.fulfill(json=True,headers=headers)
        elif '/rest/v1/newspaper_desk' in req.url:route.fulfill(json=[],headers=headers)
        elif req.url.endswith('/rest/v1/rpc/'+('ti_block_leaderboard' if TI else 'solafliy_arcade_leaderboard_v2')):
            assert req.headers.get('authorization','').startswith('Bearer ')
            route.fulfill(json=[other]+own,headers=headers)
        elif req.url.endswith('/rest/v1/rpc/'+('ti_block_save' if TI else 'solafliy_arcade_save_v2')):
            assert req.headers.get('authorization','').startswith('Bearer ')
            body=req.post_data_json;calls.append(body)
            assert body['p_mode']==mode and body['p_score']==pending['score'],body
            assert body['p_alias']==('QA gamer' if mode=='alias' else ''),body
            own[:]=[{'rank':2,'alias':'QA gamer' if mode=='alias' else PROFILE,'display_mode':mode,'avatar_url':None if mode=='alias' else AVATAR,'score':pending['score'],'lines':2,'apples':10,'boss_defeated':False,'is_you':True}]
            route.fulfill(json=pending['score'],headers=headers)
        else:route.abort()
    ctx.route('https://**/*',mock)
    page=ctx.new_page()
    try:
        page.goto(url,wait_until='domcontentloaded');page.locator('main[data-topic]').wait_for()
        expect(page.locator('.masthead-account')).to_contain_text(EMAIL)
        d=open_arcade(page);check_bounds(d)
        expect(d.get_by_role('cell',name='Other gamer',exact=True)).to_be_visible()
        if mode=='google':d.get_by_role('radio',name='Google profile').check()
        else:
            d.get_by_role('radio',name='Alias').check()
            d.get_by_placeholder('Your gamer tag').fill('QA gamer')
        d.get_by_role('button',name='Save score',exact=True).click()
        name='QA gamer' if mode=='alias' else PROFILE
        row=d.get_by_role('row').filter(has_text=name)
        expect(row).to_be_visible()
        expect(row).to_contain_text(str(pending['score']))
        if mode=='google':
            expect(row.locator('img')).to_have_attribute('src',AVATAR)
            expect(row.locator('img')).to_be_visible()
            expect(row.locator('img')).to_have_js_property('naturalWidth',1)
        else:expect(row.locator('img')).to_have_count(0)
        assert EMAIL not in d.inner_text()
        assert len(calls)==1
        check_bounds(d)
        print(f'PASS {SITE} {width}px {mode}: authenticated save RPC, displayed name/score, correct portrait visibility, no email, no overflow',flush=True)
    finally:ctx.close()
def main():
    with tempfile.TemporaryDirectory() as tmp:
        Path(tmp,SITE).symlink_to(ROOT/'dist',target_is_directory=True)
        with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(QuietHandler,directory=tmp)) as server:
            threading.Thread(target=server.serve_forever,daemon=True).start()
            url=f'http://127.0.0.1:{server.server_port}/{SITE}/'
            with sync_playwright() as p:
                chrome=shutil.which('google-chrome') or shutil.which('google-chrome-stable')
                browser=p.chromium.launch(executable_path=chrome,headless=True)
                for width in (390,1440):
                    if TI:play_blocks(browser,url,width)
                    for mode in ('alias','google'):identity(browser,url,width,mode)
                browser.close()
if __name__=='__main__':main()
