"""Exercise every newspaper route at real browser viewport widths; never sign in or book anything."""
import functools
import http.server
import os
from pathlib import Path
import re
import shutil
import tempfile
import threading

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT.name if ROOT.name in ("The-Ti-Times", "The-Solafliy-Times") else os.environ["GITHUB_REPOSITORY"].split("/")[-1]
TI = SITE == "The-Ti-Times"
TI_ROUTES = ["Feed", "Current Events", "Flight Tracker", "Cyber & Tech", "AI & Emerging Technology",
             "DoD · Space & Cyber", "Space & Aviation", "Climbing", "Learning", "ADHD", "Finance",
             "Restaurants of the Week", "Entertainment", "Whiteboard", "Art Gallery", "Career",
             "Systems Engineering", "Technical Overview"]
CAM_ROUTES = ["Overview", "Current Events", "Digital Signal Processing", "Electrical Engineering",
              "Quantitative Finance", "AI & Emerging Technology", "Chess", "Speedcubing",
              "Daily Games", "Whiteboard", "Competition Climbing", "Gaming", "Learning",
              "Career Opportunities", "The Human Element", "Restaurants of the Week",
              "Flight Tracker", "Technical Overview"]
LABELS = {"Overview": ["Feed"], "Digital Signal Processing": ["DSP", "Digital Signal Processing"],
          "Electrical Engineering": ["EE", "Electrical Engineering"],
          "Quantitative Finance": ["Quant Finance", "Quantitative Finance"],
          "Competition Climbing": ["Climbing & Culture"], "Career Opportunities": ["Career"],
          "The Human Element": ["Human Element", "The Human Element"]}


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def navigate(page, route):
    nav = page.get_by_role("navigation", name="Newspaper sections")
    labels = [route] if TI else LABELS.get(route, [route])
    for label in labels:
        button = nav.get_by_role("button", name=label, exact=True)
        if button.count() and button.first.is_visible():
            button.first.click()
            break
    else:
        trigger = nav.get_by_role("button", name=re.compile(r"^More$|more topics", re.I))
        if trigger.get_attribute("aria-expanded") != "true":
            trigger.click()
        for label in labels:
            button = nav.get_by_role("button", name=label, exact=True)
            if button.count() and button.first.is_visible():
                button.first.click()
                break
        else:
            raise AssertionError(f"Missing navigation route {route}")
    expect(page.locator("main[data-topic]")).to_have_attribute("data-topic", route)
    page.wait_for_timeout(120)


def check_width(page, label):
    metrics = page.evaluate("""() => ({
        width: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
        navOverflow: (() => {
            const nav = document.querySelector('nav[aria-label="Newspaper sections"]');
            if (!nav) return false;
            const bounds = nav.getBoundingClientRect();
            return [...nav.querySelectorAll(':scope > div > button, :scope > div > div > button')]
                .filter(el => el.getClientRects().length)
                .some(el => { const r = el.getBoundingClientRect(); return r.right > bounds.right + 1 || r.left < bounds.left - 1 })
        })()
    })""")
    assert metrics["scroll"] <= metrics["width"] + 1, f"{label}: horizontal page overflow {metrics}"
    assert not metrics["navOverflow"], f"{label}: navigation extends beyond its container"


def check_dining(page, width):
    cards = page.locator(".dining-region .dining-card")
    expect(cards).to_have_count(6)
    groups = page.locator(".dining-region .dining-grid").evaluate_all("""grids => grids.map(grid => ({
        columns: getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length,
        cards: [...grid.children].map(card => {
            const r = card.getBoundingClientRect();
            const badge = card.querySelector('.dining-preview').getBoundingClientRect();
            return {top:r.top,bottom:r.bottom,badge:badge.bottom};
        })
    }))""")
    for grid in groups:
        expected = 1 if width <= 600 else 2 if width <= 850 else 3
        assert grid["columns"] == expected, f"{width}px: dining column count"
        for i, card in enumerate(grid["cards"]):
            for peer in grid["cards"][i+1:]:
                if abs(card["top"] - peer["top"]) < 2:
                    assert abs(card["bottom"] - peer["bottom"]) < 2, f"{width}px: restaurant cards misaligned"
                    assert abs(card["badge"] - peer["badge"]) < 2, f"{width}px: restaurant badges misaligned"
    cards.first.locator("summary.dining-summary").click()
    expect(cards.first).to_have_attribute("open", "")
    check_width(page, f"{width}px expanded restaurant")
    form = cards.first.locator(".dining-calendar-form>summary")
    if form.count() and form.is_visible():
        form.click()
        check_width(page, f"{width}px expanded calendar form")
    cards.first.locator("summary.dining-summary").click()
    expect(cards.first).not_to_have_attribute("open", "")


def check_entertainment(page, width):
    watchlist = page.locator(".ti-game-sources")
    expect(watchlist.get_by_role("link", name="Hadean Tactics", exact=True)).to_be_visible()
    expect(watchlist.locator("a")).to_have_count(6)
    picker = page.get_by_role("combobox", name="Filter gaming updates")
    picker.select_option(label="Hadean Tactics")
    expect(page.locator(".ti-game-story")).not_to_have_count(0)
    expect(page.locator(".ti-game-story").first).to_contain_text("Hadean Tactics")
    picker.select_option("all")
    game = page.get_by_role("complementary", name="Falling blocks mini game")
    expect(game).to_be_visible()
    game.get_by_role("button", name="Play", exact=True).click()
    game.get_by_role("button", name="Rotate block", exact=True).click()
    game.get_by_role("button", name="Drop block", exact=True).click()
    expect(game.locator(".block-garden-score")).to_contain_text("Score 5")
    game.get_by_role("button", name="Pause", exact=True).click()
    expect(game.get_by_text("Paused", exact=True)).to_be_visible()
    expect(page.locator(".ti-film-watchlist")).to_be_visible()
    if width >= 1000:
        positions = page.locator(".ti-game-reading-layout").evaluate("""el => {
            const news=el.querySelector('.ti-game-articles').getBoundingClientRect();
            const toy=el.querySelector('.block-garden').getBoundingClientRect();
            return {sameTop:Math.abs(news.top-toy.top)<2, beside:news.right<toy.left};
        }""")
        assert positions["sameTop"] and positions["beside"], positions
    check_width(page, f"{width}px entertainment")

def main():
    with tempfile.TemporaryDirectory() as tmp:
        Path(tmp, SITE).symlink_to(ROOT / "dist", target_is_directory=True)
        handler = functools.partial(QuietHandler, directory=tmp)
        with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            url = f"http://127.0.0.1:{server.server_port}/{SITE}/"
            with sync_playwright() as pw:
                chrome = shutil.which("google-chrome") or shutil.which("google-chrome-stable")
                browser = pw.chromium.launch(executable_path=chrome, headless=True)
                failures = []
                for width in (320, 390, 768, 1440):
                    context = browser.new_context(viewport={"width": width, "height": 900},
                                                  reduced_motion="reduce", device_scale_factor=1)
                    # Deterministic, guest-only layout: no real calendar/account requests.
                    context.route("https://**/*", lambda route: route.abort())
                    page = context.new_page()
                    page.set_default_timeout(8000)
                    page.goto(url, wait_until="domcontentloaded")
                    page.locator("main[data-topic]").wait_for()
                    for route in (TI_ROUTES if TI else CAM_ROUTES):
                        try:
                            navigate(page, route)
                            check_width(page, f"{width}px {route}")
                            if TI:
                                expect(page.locator(".ti-block-well")).to_have_count(0)
                                if route == "Entertainment":
                                    check_entertainment(page, width)
                            if route == "Restaurants of the Week":
                                check_dining(page, width)
                            print(f"PASS {width}px {route}", flush=True)
                        except Exception as exc:
                            failures.append(f"{width}px {route}: {exc}")
                            print(f"FAIL {failures[-1]}", flush=True)
                            page.goto(url, wait_until="domcontentloaded")
                            page.locator("main[data-topic]").wait_for()
                    # The independent Desk route is part of the guest audit too.
                    try:
                        page.get_by_role("button", name=re.compile("^My Desk")).first.click()
                        expect(page.locator("main[data-topic]")).to_have_attribute("data-topic", "My Desk" if TI else re.compile("Saved|Personal workspace"))
                        check_width(page, f"{width}px My Desk")
                        print(f"PASS {width}px My Desk", flush=True)
                    except Exception as exc:
                        failures.append(f"{width}px My Desk: {exc}")
                    context.close()
                browser.close()
                if failures:
                    raise AssertionError("\n".join(failures))


if __name__ == "__main__":
    main()
