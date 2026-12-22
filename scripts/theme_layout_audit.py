"""Theme and card geometry audit. No real account, private data, or provider writes."""
import functools
import http.server
import re
import shutil
import tempfile
import threading
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from responsive_layout import ROOT, SITE, TI, TI_ROUTES, CAM_ROUTES, QuietHandler, navigate, check_width

# Report internal clipping candidates separately from deterministic page-boundary failures.
# Carousels, scroll areas, ellipsized strings and graphical canvases intentionally clip.
GEOMETRY = """() => {
  const main = document.querySelector('main[data-topic]');
  if (!main) return {bad:[], parsing:[], cards:0};
  const visible = el => el.getClientRects().length && el.getBoundingClientRect().width > 0 &&
      getComputedStyle(el).visibility !== 'hidden' && !el.closest('[aria-hidden="true"], svg, canvas');
  const intentional = el => {
    for(let p=el;p && p!==main;p=p.parentElement) {
      const s=getComputedStyle(p);
      if(['auto','scroll','hidden','clip'].includes(s.overflowX) ||
        s.textOverflow==='ellipsis' || Number(s.webkitLineClamp)>0 ||
        ['absolute','fixed'].includes(s.position)) return true;
    }
    return false;
  };
  const cards = [...main.querySelectorAll('article, section, fieldset, .panel, [class$="-card"], [class$="-grid"]')].filter(visible);
  const bad = [];
  for (const el of main.querySelectorAll('h1,h2,h3,h4,h5,p,summary,label,button,a,li')) {
    if (!visible(el) || intentional(el) || el.matches('canvas,svg')) continue;
    if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth+3 && getComputedStyle(el).display !== 'inline')
      bad.push({tag:el.tagName,cls:String(el.className).slice(0,80),text:el.textContent.trim().slice(0,75),extra:el.scrollWidth-el.clientWidth});
  }
  const parsing = [...main.querySelectorAll('article h2,article h3,article h4,.edition-story h3,.stream-card h3')]
      .filter(visible).map(el=>el.textContent.trim()).filter(t=>/&(?:amp|quot|apos|nbsp|rsquo|ldquo|rdquo|#\\d+|#x[0-9a-f]+);|<\\/?(?:span|em|strong|div|br|a)\\b[^>]*>/i.test(t));
  return {bad:bad.slice(0,12),parsing:parsing.slice(0,12),cards:cards.length};
}"""

def audit(page, label, candidates, failures):
    try:
        check_width(page,label)
        result=page.evaluate(GEOMETRY)
        for item in result["bad"]:
            key=(item["tag"],item["cls"],item["text"])
            if key not in candidates:
                candidates[key]=label
                print(f"REVIEW {label}: {item}",flush=True)
        assert not result["parsing"], f"Unparsed title markup: {result['parsing']}"
        print(f"PASS {label}: {result['cards']} visible card/container candidates",flush=True)
    except Exception as exc:
        failures.append(f"{label}: {exc}")
        print(f"FAIL {failures[-1]}",flush=True)

def set_theme(page, theme):
    if TI:
        menu=page.locator(".ti-atmosphere")
        menu.locator(":scope > summary").click()
        menu.get_by_role("radio",name=theme,exact=True).check()
        expect(menu.get_by_role("radio",name=theme,exact=True)).to_be_checked()
        menu.locator(":scope > summary").click()
    else:
        page.get_by_role("button",name="Appearance",exact=True).click()
        if theme=="Original":
            page.get_by_role("button",name="Original palette",exact=True).click()
        elif theme=="Custom":
            page.locator(".custom-palette input").fill("#ffffff")
        elif theme in ("Midnight","Forest","Graphite","Plum","Deep ocean","Espresso"):
            button=page.locator(".palette-presets").get_by_role("button",name=theme,exact=True)
            button.click()
            expect(button).to_have_attribute("aria-pressed","true")
        else:
            button=page.locator(".ghibli-choices").get_by_role("button",name=theme,exact=True)
            button.click()
            expect(button).to_have_attribute("aria-pressed","true")
        page.get_by_role("button",name="Close appearance",exact=True).click()

def main():
    width=int(sys.argv[1])
    themes=["Original","Monet · Impressionist","The New Yorker · Editorial","Van Gogh · Post-Impressionist"] if TI else [
      "Original","Midnight","Forest","Graphite","Plum","Deep ocean","Espresso","Custom",
      "Spirited Away","Howl’s Moving Castle","Princess Mononoke","My Neighbor Totoro","Castle in the Sky"]
    failures=[]; candidates={}
    with tempfile.TemporaryDirectory() as tmp:
        Path(tmp,SITE).symlink_to(ROOT/"dist",target_is_directory=True)
        handler=functools.partial(QuietHandler,directory=tmp)
        with http.server.ThreadingHTTPServer(("127.0.0.1",0),handler) as server:
            threading.Thread(target=server.serve_forever,daemon=True).start()
            url=f"http://127.0.0.1:{server.server_port}/{SITE}/"
            with sync_playwright() as pw:
                browser=pw.chromium.launch(headless=True, executable_path=shutil.which("google-chrome") or shutil.which("google-chrome-stable"))
                context=browser.new_context(viewport={"width":width,"height":900},reduced_motion="reduce",device_scale_factor=1)
                context.route("https://**/*",lambda route: route.abort())
                page=context.new_page()
                page.set_default_timeout(8000)
                errors=[]
                page.on("pageerror",lambda error: errors.append(str(error)))
                page.goto(url,wait_until="domcontentloaded")
                page.locator("main[data-topic]").wait_for()
                for theme in themes:
                    try:
                        # My Desk deliberately hides the primary navigation. Start from the public home each time.
                        page.goto(url,wait_until="domcontentloaded")
                        page.locator("main[data-topic]").wait_for()
                        navigate(page,"Feed" if TI else "Overview")
                        set_theme(page,theme)
                    except Exception as exc:
                        failures.append(f"{width}px theme {theme}: {exc}")
                        page.reload(wait_until="domcontentloaded")
                        continue
                    for route in TI_ROUTES if TI else CAM_ROUTES:
                        try:
                            navigate(page,route)
                            audit(page,f"{width}px {theme} / {route}",candidates,failures)
                        except Exception as exc:
                            failures.append(f"{width}px {theme} / {route}: {exc}")
                            page.reload(wait_until="domcontentloaded")
                    try:
                        page.get_by_role("button",name=re.compile("^My Desk")).first.click()
                        expect(page.locator("main[data-topic]")).to_have_attribute("data-topic","My Desk" if TI else re.compile("Saved|Personal workspace"))
                        audit(page,f"{width}px {theme} / My Desk (guest)",candidates,failures)
                    except Exception as exc:
                        failures.append(f"{theme} Desk: {exc}")
                        page.reload(wait_until="domcontentloaded")
                browser.close()
    print(f"Unique potential internal clipping candidates: {len(candidates)}",flush=True)
    if errors: failures.extend("Browser exception: "+e for e in sorted(set(errors)))
    if failures: raise AssertionError("\n".join(failures))

if __name__=="__main__":
    main()
