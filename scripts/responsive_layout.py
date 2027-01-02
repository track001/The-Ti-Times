"""Exercise every newspaper route at real browser viewport widths; never sign in or book anything."""
import functools
from datetime import datetime, timezone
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
             "DoD · Space & Cyber", "Space & Aviation", "Climbing", "Learning", "Wellbeing", "Finance",
             "Restaurants of the Week", "Entertainment", "Streaming", "Weather", "Whiteboard", "Piano", "Church", "Art Gallery", "Career",
             "Systems Engineering", "Technical Overview"]
CAM_ROUTES = ["Overview", "Current Events", "Digital Signal Processing", "Electrical Engineering",
              "Quantitative Finance", "AI & Emerging Technology", "Chess", "Speedcubing",
              "Daily Games", "Whiteboard", "Competition Climbing", "Gaming", "Learning",
              "Career Opportunities", "The Human Element", "Restaurants of the Week", "Streaming", "Weather",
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
    labels = ["News & Trends"] if TI and route == "Current Events" else ["Gallery"] if TI and route == "Art Gallery" else ["Cooking & Dining", "Dining"] if route == "Restaurants of the Week" else ([route] if TI else LABELS.get(route, [route]))
    drawer = page.locator("dialog.nav-drawer[open]")
    if drawer.count():
        drawer.get_by_role("button", name="Close navigation", exact=True).click()
    for label in labels:
        button = nav.get_by_role("button", name=label, exact=True)
        if button.count() and button.first.is_visible():
            button.first.click()
            break
    else:
        nav.get_by_role("button", name=re.compile(r"^More$|more topics", re.I)).click()
        expect(drawer).to_be_visible()
        for label in labels:
            button = drawer.get_by_role("button", name=label, exact=True)
            if button.count() and button.first.is_visible():
                button.first.click()
                break
        else:
            drawer.get_by_role("button", name="Close navigation", exact=True).click()
            raise AssertionError(f"Missing navigation route {route}")
    expect(drawer).to_have_count(0)
    expect(page.locator("main[data-topic]")).to_have_attribute("data-topic", route)
    page.wait_for_timeout(120)


def check_streaming(page, width):
    region = page.get_by_role("region", name="Streaming", exact=True)
    search = region.get_by_role("textbox", name="Search streaming")
    search.fill("Gravity Falls")
    expect(region.get_by_role("heading", name=re.compile("Gravity Falls"))).to_be_visible()
    expect(region.get_by_role("heading", name="The Family Holiday")).to_have_count(0)
    search.fill("")
    region.get_by_role("combobox", name="Platform", exact=True).select_option("YouTube")
    region.get_by_role("combobox", name="Type", exact=True).select_option("Movies")
    expect(region.get_by_role("heading", name="The Family Holiday")).to_be_visible()
    expect(region.get_by_role("heading", name=re.compile("Gravity Falls"))).to_have_count(0)
    region.get_by_role("combobox", name="Platform", exact=True).select_option("All")
    region.get_by_role("combobox", name="Type", exact=True).select_option("Climbing")
    nav = region.get_by_role("navigation", name="Streaming sections")
    nav.get_by_role("button", name="Competition broadcast calendar", exact=True).click()
    expect(region.get_by_role("heading", name="Competition broadcast calendar")).to_be_visible()
    nav.get_by_role("button", name="Climbing videos & competitions", exact=True).click()
    expect(region.get_by_role("heading", name="Competition broadcast calendar")).to_have_count(0)
    card = region.locator(".stream-card").first
    expect(card).to_be_visible()
    detail = card.locator(".stream-card-details")
    expect(detail).not_to_have_attribute("open", "")
    detail.locator("summary").click()
    expect(detail).to_have_attribute("open", "")
    detail.locator("summary").click()
    expect(detail).not_to_have_attribute("open", "")
    check_width(page, f"{width}px streaming filters")


def check_weather(page, width):
    nav = page.get_by_role("navigation", name="Weather sections")
    expect(page.get_by_role("heading", name="Weather & world clocks")).to_be_visible()
    expect(nav.get_by_role("button", name="Traffic cameras")).to_have_count(0)
    nav.get_by_role("button", name="Climbing", exact=True).click()
    expect(page.get_by_role("heading", name="Climbing conditions")).to_be_visible()
    expect(page.get_by_role("group", name="State")).to_be_visible()
    check_width(page, f"{width}px climbing weather")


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
    if TI and page.locator(".masthead-quicklinks").count():
        quicklinks = page.locator(".masthead-quicklinks").evaluate("""el => ({
            width: el.clientWidth, scroll: el.scrollWidth, wrap: getComputedStyle(el).flexWrap,
            allVisible: [...el.querySelectorAll("a")].every(link => {
                const r=link.getBoundingClientRect(), bounds=el.getBoundingClientRect();
                return r.left >= bounds.left-1 && r.right <= bounds.right+1;
            })
        })""")
        if page.viewport_size["width"] >= 1200:
            tops=page.locator(".masthead-quicklinks a").evaluate_all("els=>els.map(el=>el.getBoundingClientRect().top)")
            assert max(tops)-min(tops)<3, f"{label}: links not on one row: {tops}"
        assert quicklinks["wrap"] == "wrap" and quicklinks["scroll"] <= quicklinks["width"]+1 and quicklinks["allVisible"], f"{label}: quick links clipped or scrolling: {quicklinks}"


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
    game.get_by_role("button", name="Open arcade", exact=True).click()
    arcade = page.get_by_role("dialog", name="Falling blocks arcade")
    expect(arcade.locator(".bg-board > i")).to_have_count(200)
    expect(arcade.locator(".bg-pig canvas")).to_be_visible()
    if width <= 520:
        assert arcade.evaluate("(el)=>el.scrollHeight<=el.clientHeight+2"), "Gameplay must not scroll on phones"
        bounds=arcade.get_by_role("button",name="Hard drop",exact=True).bounding_box()
        assert bounds["y"]+bounds["height"] <= page.viewport_size["height"]+1, "Drop must stay visible"
    arcade.get_by_role("button", name="Play", exact=True).click()
    board = arcade.locator(".bg-board")
    left = arcade.get_by_role("button", name="Move left", exact=True)
    hold = arcade.get_by_role("button", name="Hold piece", exact=True)
    right = arcade.get_by_role("button", name="Move right", exact=True)
    assert left.bounding_box()["x"] < hold.bounding_box()["x"] < right.bounding_box()["x"]
    assert board.evaluate("(el) => getComputedStyle(el).touchAction") == "none"
    assert board.evaluate("(el) => getComputedStyle(el, '::before').animationName") in ("bg-twinkle", "none")
    while board.get_attribute("data-active-type") == "O":
        board.press("Space")
    board.scroll_into_view_if_needed()
    box = board.bounding_box()
    x, y = box["x"] + box["width"] * .5, box["y"] + box["height"] * .4
    rot = int(board.get_attribute("data-active-rot"))
    page.mouse.click(x, y)
    expect(board).to_have_attribute("data-active-rot", str((rot + 1) % 4))
    old_x = int(board.get_attribute("data-active-x"))
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x + box["width"] * .1, y)
    page.mouse.up()
    expect(board).to_have_attribute("data-active-x", str(old_x + 1))
    page.mouse.move(x, y)
    page.mouse.down()
    page.wait_for_timeout(510)
    page.mouse.up()
    expect(board).to_have_attribute("data-held", "true")
    expect(hold).to_be_disabled()
    board.press("Space")
    expect(board).to_have_attribute("data-held", "false")
    assert int(arcade.locator(".bg-stats strong").first.inner_text().replace(",","")) > 0
    arcade.get_by_role("button", name="Pause", exact=True).click()
    expect(arcade.get_by_text("Paused", exact=True)).to_be_visible()
    arcade.get_by_role("button", name="High scores", exact=True).click()
    expect(arcade.get_by_role("heading", name="High scores")).to_be_visible()
    expect(arcade.get_by_role("button", name="Sign in with Google")).to_be_visible()
    arcade.get_by_role("button", name="Close arcade").click()
    expect(page.locator(".ti-film-watchlist")).to_be_visible()
    if width >= 1000:
        positions = page.locator(".ti-game-reading-layout").evaluate("""el => {
            const news=el.querySelector('.ti-game-articles').getBoundingClientRect();
            const toy=el.querySelector('.block-garden').getBoundingClientRect();
            return {sameTop:Math.abs(news.top-toy.top)<2, beside:news.right<toy.left};
        }""")
        assert positions["sameTop"] and positions["beside"], positions
    check_width(page, f"{width}px entertainment")

def check_piano(page, width):
    studio = page.locator(".piano-studio")
    expect(studio.get_by_role("heading", name="Piano & Music Theory")).to_be_visible()
    expect(studio.get_by_role("button", name="Theory & Score", exact=True)).to_have_attribute("aria-pressed", "true")
    expect(studio.locator(".piano-key")).to_have_count(88)
    studio.get_by_role("button", name="C8 · Highest").click()
    assert studio.locator(".piano-full-scroll").evaluate("el=>el.scrollLeft") > 0
    studio.get_by_role("button", name="C8", exact=True).click()
    expect(studio.locator(".piano-live-staff")).to_contain_text("C8")
    studio.get_by_role("combobox", name="Tone", exact=True).select_option("strings")
    studio.get_by_role("button", name="Test Sound").click()
    expect(studio.locator(".piano-sound-controls [role=status]")).to_contain_text("note started", timeout=8000)
    studio.get_by_role("combobox", name="Tone", exact=True).select_option("layer")
    studio.get_by_role("combobox", name="Keyboard layout").select_option("compact")
    studio.get_by_role("combobox", name="Starting octave").select_option("3")
    expect(studio.locator(".piano-key")).to_have_count(25)
    widths = studio.locator(".piano-key").evaluate_all("""keys => ({
        white: Math.min(...keys.filter(x=>x.classList.contains('white')).map(x=>x.getBoundingClientRect().width)),
        black: Math.min(...keys.filter(x=>x.classList.contains('black')).map(x=>x.getBoundingClientRect().width))
    })""")
    assert widths["white"] >= 43 and widths["black"] >= 30, widths
    if width <= 390:
        studio.get_by_role("button", name="Higher keys", exact=True).click()
        assert studio.locator(".piano-keyboard-scroll").evaluate("el=>el.scrollLeft") > 0
        studio.get_by_role("button", name="Lower keys", exact=True).click()
    studio.get_by_role("button", name="C3", exact=True).click()
    expect(studio.locator(".piano-live-staff")).to_contain_text("C3")
    expect(studio.locator(".piano-live-staff svg")).to_be_visible()
    studio.get_by_role("combobox", name="Theory topic", exact=True).select_option("rhythm")
    expect(studio.get_by_role("heading", name="Rhythm, meter, and subdivision", exact=True)).to_be_visible()
    studio.get_by_role("button", name="Compound meter: 6/8", exact=True).click()
    expect(studio.locator(".piano-worked-example svg[role=img]")).to_be_visible()
    studio.locator(".piano-question-options button").nth(1).click()
    expect(studio.locator(".piano-knowledge [role=status]").first).to_contain_text("Correct.")
    studio.locator(".piano-reading").get_by_role("combobox", name="Reading clef", exact=True).select_option("bass")
    studio.locator(".piano-reading .piano-answer-grid button").first.click()
    expect(studio.locator(".piano-reading .piano-answer-feedback")).to_be_visible()
    studio.locator(".piano-signature").get_by_role("combobox", name="Major key", exact=True).select_option("E♭")
    expect(studio.locator(".piano-signature-summary")).to_contain_text("B♭, E♭, A♭")
    check_width(page, f"{width}px piano theory and score")
    studio.get_by_role("button", name="Guided Lab", exact=True).click()
    expect(studio.locator(".piano-lesson-notation svg")).to_be_visible()
    studio.get_by_role("button", name="Free Play & Harmony", exact=True).click()
    studio.get_by_role("checkbox",name="Capture Notes").click()
    page.keyboard.press("s")
    expect(studio.locator(".piano-last strong")).not_to_have_text("None")
    expect(studio.locator(".piano-note-list span")).not_to_have_count(0)
    studio.get_by_role("button",name="Use computer keyboard").click()
    page.keyboard.press("a")
    expect(studio.locator(".piano-note-list span")).not_to_have_count(1)
    studio.get_by_label("Scale", exact=True).select_option("dorian")
    studio.get_by_label("Chord type", exact=True).select_option("Diminished 7")
    studio.get_by_label("Bass / inversion", exact=True).select_option("1")
    check_width(page, f"{width}px advanced piano controls")

def check_private_travel(browser, url, width):
    # A fake account and fictional details; no real sign-in or network writes.
    import base64
    import json
    import time
    from datetime import datetime, timedelta, timezone
    site = "ti" if TI else "solafliy"
    key = "ti-flight-tracker" if TI else "solafliy:flight-tracker"
    user = {"id": "00000000-0000-4000-8000-000000000001", "email": "fixture@example.test"}
    claims = base64.urlsafe_b64encode(json.dumps({"exp": int(time.time()) + 3600}).encode()).decode()
    session = {"access_token": "fixture." + claims + ".fixture", "user": user}
    start = datetime.now(timezone.utc) + timedelta(days=10)
    flights = []
    for i, (a, b) in enumerate([("COS", "ATL"), ("ATL", "FCO"), ("FCO", "CTA"), ("CTA", "FCO"), ("FCO", "ATL")]):
        dep = start + timedelta(days=i)
        flights.append({"id": "fixture-" + str(i), "number": "AF" + str(200+i), "from": a, "to": b,
                        "departure": dep.isoformat(), "arrival": (dep + timedelta(hours=2)).isoformat(), "airline": "Fixture airline"})
    note = "Fictional fixture note. " * 25
    desk = {"version": 1, "trips": [{"id": "fixture", "name": "Long fictional itinerary name for a mobile wrapping check",
            "traveler": "Fixture traveler", "status": "Booked", "bookingNote": note, "flights": flights, "hotels":[{"id":"hotel-a","name":"Fixture Hotel","checkIn":"2027-02-07","checkOut":"2027-02-19"},{"id":"hotel-b","name":"Fixture Hotel","checkIn":"2027-02-07","checkOut":"2027-02-19"}]}]}
    rows = {key: json.dumps(desk)}
    pet = {"id":"fixture","synced":"2026-12-01","rows":[["Basic information"],["Microchip","SAMPLE" * 15],["Weight"],["2026-12-01","9 lb"]]}
    rows["ti-pet-howie"] = json.dumps(pet)
    rows["ti-navigation-presets-v1"] = json.dumps({"active":"Fixture","presets":[{"name":"Fixture","routes":["Career","Flight Tracker","Cyber & Tech","Learning","Wellbeing","Art Gallery"]}]})
    if TI:
        rows["ti-traffic-routes"]=json.dumps({"places":[{"id":"a","name":"Fixture start","address":"100 Fiction Street, Denver, CO","region":"CO","point":[-104.8,39]},{"id":"b","name":"Fixture finish","address":"200 Fiction Street, Denver, CO","region":"CO","point":[-104.8,39.01]}],"routes":[{"id":"r","name":"Fixture commute","from":"a","to":"b","corridor":"Fixture road","region":"CO"}]})
    traffic_calls=[]
    shared_record = None
    posts = []
    context = browser.new_context(viewport={"width": width, "height": 900}, reduced_motion="reduce", device_scale_factor=1)
    context.add_init_script("sessionStorage.setItem(" + json.dumps("newspaper-session:" + site) + "," + json.dumps(json.dumps(session)) + ")")
    def mock(route):
        request = route.request
        if TI and "photon.komoot.io/api/" in request.url:
            traffic_calls.append("address")
            route.fulfill(json={"features":[{"geometry":{"coordinates":[-104.8,39.005]},"properties":{"countrycode":"US","state":"Colorado","housenumber":"300","street":"Fixture Road","city":"Denver","postcode":"80000"}}]}, headers={"Access-Control-Allow-Origin":"*"})
            return
        if TI and "routing.openstreetmap.de/" in request.url:
            traffic_calls.append("route")
            route.fulfill(json={"code":"Ok","routes":[{"geometry":{"coordinates":[[-104.8,39],[-104.8,39.01]]},"distance":1100,"duration":90}]},headers={"Access-Control-Allow-Origin":"*"})
            return
        if TI and "api-511x-co.carsprogram.org/" in request.url:
            traffic_calls.append("cameras")
            route.fulfill(json={"features":[{"geometry":{"coordinates":[-104.8,39.004]},"properties":{"id":1,"name":"Fixture route camera","public":True,"route":"Fixture road","views":[]}},{"geometry":{"coordinates":[-105,39.004]},"properties":{"id":2,"name":"Off route camera","public":True,"views":[]}}]},headers={"Access-Control-Allow-Origin":"*"})
            return
        if ".supabase.co/" not in request.url:
            route.abort()
            return
        headers = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
                   "Access-Control-Allow-Headers": "authorization, apikey, content-type, prefer"}
        if request.method == "OPTIONS":
            route.fulfill(status=204, headers=headers)
        elif "/rest/v1/rpc/newspaper_account_access" in request.url or "/rest/v1/rpc/newspaper_can_read_audit_log" in request.url:
            route.fulfill(json=True, headers=headers)
        elif "/rest/v1/rpc/paper_travel_record" in request.url:
            route.fulfill(body=json.dumps(shared_record),content_type="application/json",headers=headers)
        elif "/auth/v1/user" in request.url:
            route.fulfill(json=user, headers=headers)
        elif "/rest/v1/newspaper_desk" in request.url and request.method == "GET":
            route.fulfill(json=[{"item_key": k, "payload": {"value": v}} for k, v in rows.items()], headers=headers)
        elif "/rest/v1/newspaper_desk" in request.url and request.method == "POST":
            records = request.post_data_json
            posts.extend(records)
            for r in records:
                rows[r["item_key"]] = r["payload"]["value"]
            route.fulfill(status=201, body="", headers=headers)
        else:
            route.abort()
    context.route("https://**/*", mock)
    page = context.new_page()
    page.set_default_timeout(8000)
    try:
        page.goto(url, wait_until="domcontentloaded")
        page.locator("main[data-topic]").wait_for()
        if TI:
            expect(page.get_by_role("button",name="Traffic cameras & routes")).to_have_count(0)
            navigate(page, "Weather")
            page.get_by_role("navigation",name="Weather sections").get_by_role("button",name="Traffic cameras",exact=True).click()
            traffic=page.locator(".private-traffic")
            expect(traffic.get_by_text("1 saved routes · 2 saved locations")).to_be_visible()
            assert not traffic_calls, "Private locations transmitted before request"
            traffic.locator("summary").filter(has_text="Fixture start to Fixture finish").click()
            traffic.get_by_role("button",name="Match cameras to driving route").click()
            expect(traffic.get_by_text("Fixture route camera",exact=True)).to_be_visible(timeout=20000)
            expect(traffic.get_by_text("Off route camera",exact=True)).to_have_count(0)
            assert traffic_calls==["route","cameras"],traffic_calls
            traffic.locator("details.traffic-form-fold").first.locator("summary").click()
            traffic.get_by_label("Address",exact=True).fill("300 Fixture Road")
            assert "address" not in traffic_calls
            traffic.get_by_label(re.compile("Enable online address autocomplete")).check()
            traffic.get_by_role("button",name=re.compile("300 Fixture Road")).click(timeout=15000)
            expect(traffic.get_by_text("Address coordinates confirmed.")).to_be_visible()
            check_width(page,f"{width}px private traffic routes and autocomplete")
            print(f"PASS {width}px private traffic address opt-in, automatic ordered camera matching, route exclusion and responsive layout",flush=True)
        navigate(page, "Flight Tracker")
        expect(page.get_by_role("searchbox", name="Search", exact=True)).to_be_visible()
        finder=page.locator(".journey")
        finder.get_by_role("button",name="Hotels",exact=True).click()
        expect(finder.locator("summary").filter(has_text="Fixture Hotel")).to_have_count(1)
        finder.get_by_role("button",name="Past flights",exact=True).click()
        expect(finder.get_by_text("No matches. Try a different date or traveler.",exact=True)).to_be_visible()
        finder.get_by_role("button",name="Tools",exact=True).click()
        expect(page.locator(".ft-journey-route time")).to_have_count(10)
        expect(page.locator(".ft-booking-details")).not_to_have_attribute("open", "")
        expect(page.locator(".ft-booking-details p")).not_to_be_visible()
        globe = page.locator(".ft-panel-section").filter(has=page.locator("summary > strong", has_text="Route globe"))
        globe.locator(":scope > summary").click()
        globe.get_by_role("button", name="By flight", exact=True).click()
        choices = globe.locator(".ft-map-choice")
        expect(choices).to_have_count(4)
        globe.get_by_role("button", name=re.compile("^Show more flights")).click()
        expect(choices).to_have_count(5)
        assert choices.evaluate_all("""els => els.every(el => {
            const r=el.getBoundingClientRect();
            return [...el.querySelectorAll('b, small')].every(n=>{
                const c=n.getBoundingClientRect();
                return c.bottom<=r.bottom+1 && c.top>=r.top-1 && c.right<=r.right+1;
            });
        })"""), f"{width}px: flight selector text escapes its rows"
        check_width(page, f"{width}px private flight tracker")
        page.get_by_role("navigation", name="Flight Tracker sections").get_by_role("button", name="Travel information").click()
        search = page.locator(".travel-search")
        search.get_by_role("button", name="Set up private travel vault").click()
        sample = "GLOBAL ENTRY\nUsername: fixture-login@example.test\nfictional hint\nMembership number / PASSID: SAMPLE-ID\nExpiration Date: 2031-01-02\nhttps://ttp.dhs.gov/"
        phrase = "fixture only unique test passphrase"
        search.get_by_label("Paste travel document").fill(sample)
        search.get_by_label("Create a separate passphrase").fill(phrase)
        search.get_by_label("Confirm passphrase").fill(phrase)
        search.get_by_role("button", name="Encrypt & save vault").click()
        expect(search.get_by_text("Encrypted vault saved and unlocked.")).to_be_visible()
        assert key + "-travel-vault" in rows
        assert "ciphertext" in rows[key + "-travel-vault"]
        assert "fixture-login@example.test" not in json.dumps(posts)
        assert phrase not in json.dumps(posts)
        query = search.get_by_role("searchbox")
        result = search.locator(".travel-private-result")
        expect(result.first).not_to_have_attribute("open","")
        search.get_by_role("button",name="KTN",exact=True).click()
        expect(result.get_by_text("SAMPLE-ID",exact=True)).to_be_visible()
        search.get_by_role("button",name="All sections",exact=True).click()
        expect(result.first).not_to_have_attribute("open","")
        query.fill("global entry")
        expect(result.get_by_text("fixture-login@example.test", exact=True)).to_be_visible()
        expect(result.get_by_text("fictional hint", exact=True)).to_be_visible()
        expect(result.get_by_role("link", name=re.compile("Official Global Entry login"))).to_be_visible()
        check_width(page, f"{width}px private search results")
        search.get_by_role("button", name="Lock", exact=True).click()
        expect(result).to_have_count(0)
        search.get_by_label("Vault passphrase").fill(phrase)
        search.get_by_role("button", name="Unlock search").click()
        expect(search.get_by_text("Vault unlocked.", exact=True)).to_be_visible()
        query.fill("global entry")
        expect(result.get_by_text("fixture-login@example.test", exact=True)).to_be_visible()
        # Reload the page to prove hydration of ciphertext, not an in-memory-only search.
        page.reload(wait_until="domcontentloaded")
        page.locator("main[data-topic]").wait_for()
        navigate(page, "Flight Tracker")
        page.get_by_role("navigation", name="Flight Tracker sections").get_by_role("button", name="Travel information").click()
        expect(search.get_by_text("Encrypted vault locked", exact=True)).to_be_visible()
        search.get_by_label("Vault passphrase").fill(phrase)
        search.get_by_role("button", name="Unlock search").click()
        expect(search.get_by_text("Vault unlocked.", exact=True)).to_be_visible()
        query.fill("global entry")
        expect(result.get_by_text("fixture-login@example.test", exact=True)).to_be_visible()
        shared_record = {"synced":"2026-12-23","sections":[{"title":"TSA PreCheck","fields":[["Known Traveler Number (KTN)","FICTIONAL-KTN"]]},{"title":"Cameron · Passport","fields":[["Passport number","FICTIONAL-PASS"]]},{"title":"Ti · Global Entry","fields":[["Login provider","Login.gov"]]}]}
        navigate(page, "Pets")
        record = page.locator(".pet-record")
        expect(record).to_be_visible()
        record.locator('input[type="search"]').fill("microchip")
        expect(record.locator(".pet-row").first).to_be_visible()
        check_width(page, f"{width}px pet results")
        expect(record.locator("button .google-action-mark").first).to_be_visible()
        for viewport in (320, 390, 768, 1200, 1440):
            page.set_viewport_size({"width": viewport, "height": 900})
            favorites = page.locator(".compact-favorites button")
            expect(favorites).to_have_text(["Career","Flight Tracker","Cyber & Tech","Learning","Wellbeing","Gallery"])
            assert favorites.evaluate_all("""buttons => buttons.every(b => {
                const r=b.getBoundingClientRect()
                return r.width>0 && r.left>=0 && r.right<=innerWidth && b.scrollWidth<=b.clientWidth+1
            })"""), f"Favorites overflow at {viewport}px"
            check_width(page, f"{viewport}px six custom favorites")
        navigate(page, "Flight Tracker")
        page.get_by_role("navigation", name="Flight Tracker sections").get_by_role("button", name="Travel information").click()
        shared = page.locator(".household-travel")
        expect(shared).to_be_visible()
        expect(shared.get_by_text("FICTIONAL-KTN",exact=True)).not_to_be_visible()
        shared.get_by_role("button",name="KTN",exact=True).click()
        expect(shared.get_by_text("FICTIONAL-KTN",exact=True)).to_be_visible()
        shared.get_by_role("searchbox",name="Search travel records").fill("Cameron passport")
        expect(shared.get_by_text("FICTIONAL-PASS",exact=True)).to_be_visible()
        shared.get_by_role("searchbox",name="Search travel records").fill("Global Entry")
        expect(shared.get_by_role("link",name="Login.gov",exact=True)).to_have_attribute("href","https://secure.login.gov/")
        check_width(page,f"{width}px shared travel record")
        shared.get_by_role("button",name="Hide records").click()
        expect(shared).to_have_count(0)
    finally:
        context.close()


def check_auth_navigation(browser, url, width=390, masthead=False):
    # Browser-level PKCE redirect: synthetic identity, no real provider interaction.
    import base64
    import hashlib
    import json
    import time
    from urllib.parse import urlparse, parse_qs
    user = {"id": "00000000-0000-4000-8000-000000000002", "email": "auth-fixture@example.test"}
    claims = base64.urlsafe_b64encode(json.dumps({"exp": int(time.time()) + 3600}).encode()).decode()
    auth_token = "fixture." + claims + ".fixture"
    flow = {}
    context = browser.new_context(viewport={"width": width, "height": 844}, reduced_motion="reduce", device_scale_factor=1, is_mobile=width<600, has_touch=width<600)
    headers = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
               "Access-Control-Allow-Headers": "authorization, apikey, content-type, prefer"}
    def mock(route):
        request = route.request
        if ".supabase.co/" not in request.url:
            route.abort()
            return
        if request.method == "OPTIONS":
            route.fulfill(status=204, headers=headers)
        elif "/auth/v1/authorize?" in request.url:
            params = parse_qs(urlparse(request.url).query)
            flow["challenge"] = params["code_challenge"][0]
            assert params["code_challenge_method"] == ["s256"]
            assert params["prompt"] == ["select_account"]
            assert "scopes" not in params
            redirect = params["redirect_to"][0]
            assert redirect == url
            route.fulfill(status=302, headers={"Location": redirect + "?code=fictional-auth-code"})
        elif "grant_type=pkce" in request.url:
            data = request.post_data_json
            assert data["auth_code"] == "fictional-auth-code"
            actual = base64.urlsafe_b64encode(hashlib.sha256(data["code_verifier"].encode()).digest()).decode().rstrip("=")
            assert actual == flow["challenge"]
            flow["exchanged"] = True
            route.fulfill(json={"access_token": auth_token, "refresh_token": "fictional-refresh"}, headers=headers)
        elif "/rest/v1/rpc/newspaper_account_access" in request.url:
            route.fulfill(json=True, headers=headers)
        elif "/auth/v1/user" in request.url:
            route.fulfill(json=user, headers=headers)
        elif "/rest/v1/newspaper_desk" in request.url:
            route.fulfill(json=[], headers=headers)
        else:
            route.abort()
    context.route("https://**/*", mock)
    page = context.new_page()
    page.set_default_timeout(8000)
    try:
        page.goto(url, wait_until="domcontentloaded")
        page.locator("main[data-topic]").wait_for()
        if masthead:
            login = page.locator(".masthead-account").get_by_role("button", name="Sign in with Google")
            # Simulate delayed browser scroll restoration after the auth redirect.
            context.add_init_script("""if(new URLSearchParams(location.search).has('code')){const watch=new MutationObserver(()=>{if(document.querySelector('.masthead-account .masthead-email')){watch.disconnect();setTimeout(()=>window.scrollTo(0,550),350)}});watch.observe(document,{childList:true,subtree:true})}""")
        else:
            navigate(page, "Flight Tracker")
            login = page.locator(".ft-private").get_by_role("button", name="Continue with Google")
        expect(login.locator("svg.google-action-mark")).to_be_visible()
        assert login.evaluate("b=>b.scrollWidth<=b.clientWidth+1"), "Google button overflowed"
        if width<600:
            assert login.evaluate("b=>b.getBoundingClientRect().height>=44"), "Google touch target below 44px"
        if width<600:
            login.tap()
        else:
            login.click()
        expect(page.locator(".masthead-account").filter(has_text="auth-fixture@example.test").first).to_contain_text("auth-fixture@example.test", timeout=10000)
        assert flow.get("exchanged"), "PKCE code exchange did not occur"
        assert "code=" not in page.url, "authorization code not removed from the address bar"
        assert page.evaluate("() => !Object.keys(sessionStorage).some(k => k.endsWith(':pkce'))"), "PKCE proof was not removed"
        if masthead:
            expect(page.locator("main[data-topic]")).to_have_attribute("data-topic", "Feed")
            page.wait_for_timeout(1700)
            assert page.evaluate("window.scrollY <= 1"), "Login did not stay at the masthead after delayed scroll restoration"
            page.evaluate("window.scrollTo(0,700)")
            page.wait_for_function("window.scrollY > 100")
            assert page.evaluate("window.scrollY > 100"), "Reader could not scroll after startup"
            return
        expect(page.locator("main[data-topic]")).to_have_attribute("data-topic", "Flight Tracker")
        expect(page.get_by_role("navigation", name="Flight Tracker sections")).to_be_visible()
        page.wait_for_function("window.scrollY <= 1")
        check_width(page, f"{width}px after simulated secure sign-in")
        if width>=600:
            return
        page.locator(".ti-nav-preference-menu > summary").click()
        prefs=page.get_by_role("region",name="Navigation preferences")
        expect(prefs.get_by_label("Favorite tab 1")).to_be_visible()
        expect(prefs.locator(".navigation-bookmarks select")).to_have_count(6)
        prefs.get_by_label("Favorite tab 1").select_option("Weather")
        prefs.get_by_role("button",name="Save favorites").click()
        expect(prefs.get_by_role("status")).to_contain_text("Saved to your account.")
        expect(page.get_by_role("navigation",name="Newspaper sections").get_by_role("button",name="Weather",exact=True)).to_be_visible()
        prefs.get_by_role("button",name="Restore navigation defaults").click()
        expect(prefs.get_by_label("Active layout")).to_have_value("")
        check_width(page,"390px navigation favorites in separate control")

    finally:
        context.close()


def check_private_diary(browser, url, width):
    import base64
    import json
    import time
    from urllib.parse import urlsplit, parse_qs
    user = {"id": "00000000-0000-4000-8000-000000000002", "email": "diary-fixture@example.test"}
    claims = base64.urlsafe_b64encode(json.dumps({"exp": int(time.time()) + 3600}).encode()).decode()
    session = {"access_token": "fixture." + claims + ".fixture", "user": user}
    rows = {}
    posts = []
    passphrase = "fictional diary test phrase 2026"
    note = "A fictional reflection for the responsive diary check."
    context = browser.new_context(viewport={"width": width, "height": 900}, reduced_motion="reduce",
                                  device_scale_factor=1, permissions=["clipboard-read", "clipboard-write"])
    context.add_init_script("sessionStorage.setItem(" + json.dumps("newspaper-session:ti") + "," + json.dumps(json.dumps(session)) + ")")
    def mock(route):
        req = route.request
        if ".supabase.co/" not in req.url:
            route.abort()
            return
        headers = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
                   "Access-Control-Allow-Headers": "authorization, apikey, content-type, prefer"}
        if req.method == "OPTIONS":
            route.fulfill(status=204, headers=headers)
        elif "/rest/v1/rpc/newspaper_account_access" in req.url:
            route.fulfill(json=True, headers=headers)
        elif "/auth/v1/user" in req.url:
            route.fulfill(json=user, headers=headers)
        elif "/rest/v1/newspaper_desk" in req.url:
            if req.method == "GET":
                route.fulfill(json=[{"item_key": k, "payload": {"value": v}} for k, v in rows.items()], headers=headers)
            elif req.method == "POST":
                records = req.post_data_json
                posts.extend(records)
                for r in records:
                    rows[r["item_key"]] = r["payload"]["value"]
                route.fulfill(status=201, body="", headers=headers)
            elif req.method == "DELETE":
                key = parse_qs(urlsplit(req.url).query)["item_key"][0].removeprefix("eq.")
                rows.pop(key, None)
                route.fulfill(status=204, headers=headers)
            else:
                route.abort()
        else:
            route.abort()
    context.route("https://**/*", mock)
    page = context.new_page()
    page.set_default_timeout(10000)
    try:
        page.goto(url, wait_until="domcontentloaded")
        page.locator("main[data-topic]").wait_for()
        navigate(page, "Wellbeing")
        page.get_by_role("heading", name="Create your private journal").wait_for()
        check_width(page, f"{width}px diary setup")
        page.get_by_label("Journal passphrase", exact=True).fill(passphrase)
        page.get_by_label("Confirm passphrase").fill(passphrase)
        page.get_by_role("button", name="Create encrypted journal").click()
        page.get_by_label("Your thoughts").fill(note)
        page.get_by_role("button", name="Save entry", exact=True).click()
        expect(page.locator(".diary-entry")).to_have_count(1)
        diary_posts = [r for r in posts if r["item_key"].startswith("ti-private-diary-")]
        assert len(diary_posts) >= 2, "Diary marker or entry was not saved"
        assert all(note not in json.dumps(r) and passphrase not in json.dumps(r) for r in posts), "Plaintext diary data persisted"
        assert all("ciphertext" in json.loads(r["payload"]["value"]) for r in diary_posts), "Diary POST did not contain ciphertext"
        check_width(page, f"{width}px diary entry")
        page.get_by_role("button", name="Copy with time").click()
        expect(page.get_by_text("Copied with its original timestamp. Nothing has been sent.")).to_be_visible()
        clipboard = page.evaluate("navigator.clipboard.readText()")
        assert note in clipboard and "Relationship" in clipboard, "Copied entry omitted full note or topic"
        assert page.locator(".diary-entry time").inner_text() in clipboard, "Copied entry omitted its original timestamp"
        timestamp = page.locator(".diary-entry time").get_attribute("datetime")
        page.get_by_role("button", name="Edit", exact=True).click()
        page.get_by_label("Your thoughts").fill(note + " Edited.")
        page.get_by_role("button", name="Save changes").click()
        expect(page.locator(".diary-full-text")).to_contain_text("Edited.")
        assert page.locator(".diary-entry time").get_attribute("datetime") == timestamp, "Editing changed original timestamp"
        page.get_by_label("Search journal entries").fill("unmatched query")
        expect(page.get_by_text("No matching entries.")).to_be_visible()
        page.get_by_label("Search journal entries").fill("fictional")
        expect(page.locator(".diary-entry")).to_have_count(1)
        page.get_by_role("button", name="Neurodiversity", exact=True).click()
        check_width(page, f"{width}px Neurodiversity subtab")
        page.locator(".nd-assessment > summary").click()
        expect(page.get_by_text("0 of 10 answered", exact=True)).to_be_visible()
        for item in range(1, 11):
            page.get_by_label(f"Question {item}", exact=True).select_option("Definitely agree")
        expect(page.get_by_text("Screening score: 4/10", exact=True)).to_be_visible()
        check_width(page, f"{width}px screening form")
        page.get_by_role("button", name="Clear Answers", exact=True).click()
        expect(page.get_by_text("0 of 10 answered", exact=True)).to_be_visible()
        page.locator(".nd-assessment > summary").click()
        page.get_by_role("button", name="Personal Journal", exact=True).click()
        expect(page.locator(".diary-entry")).to_have_count(1)
        page.get_by_role("button", name=re.compile("^My Desk")).first.click()
        page.locator(".diary-desk > summary").click()
        expect(page.locator(".diary-entry")).to_have_count(1)
        page.get_by_role("button", name="Lock", exact=True).click()
        expect(page.locator(".diary-entry")).to_have_count(0)
        page.get_by_label("Journal passphrase", exact=True).fill(passphrase)
        page.get_by_role("button", name="Unlock journal").click()
        expect(page.locator(".diary-entry")).to_have_count(1)
        page.get_by_role("button", name="Open Wellbeing").click()
        page.reload(wait_until="domcontentloaded")
        # Account hydration can move Wellbeing between primary tabs and More.
        # Wait for the restored identity before exercising the actual navigation.
        expect(page.locator(".masthead-account").filter(has_text=user["email"]).first).to_contain_text(user["email"], timeout=10000)
        expect(page.locator(".compact-nav-primary")).to_be_visible()
        navigate(page, "Wellbeing")
        expect(page.get_by_role("heading", name="Unlock your journal")).to_be_visible()
        page.get_by_label("Journal passphrase", exact=True).fill(passphrase)
        page.get_by_role("button", name="Unlock journal").click()
        expect(page.locator(".diary-entry")).to_have_count(1)
        page.on("dialog", lambda d: d.accept())
        page.get_by_role("button", name="Delete", exact=True).click()
        expect(page.locator(".diary-entry")).to_have_count(0)
        navigate(page, "Church")
        bible = page.locator(".bible-button-form")
        expect(bible).to_be_visible()
        assert bible.locator("input[type=date]").evaluate("el=>el.getBoundingClientRect().right <= el.parentElement.getBoundingClientRect().right+1"), "Bible date exceeds field"
        assert bible.locator(".bible-check input").evaluate("el=>el.getBoundingClientRect().width<=24"), "Bible checkbox stretched"
        check_width(page, f"{width}px Bible button form")
        diary_keys = [key for key in rows if key.startswith("ti-private-diary-")]
        assert diary_keys == ["ti-private-diary-vault"], "Delete did not remove only the entry"
        assert page.evaluate("() => !JSON.stringify(localStorage).includes('fictional reflection') && !JSON.stringify(sessionStorage).includes('fictional reflection')"), "Plaintext note leaked to browser storage"
    finally:
        context.close()


def check_church(page, width):
    subjects=page.get_by_role("navigation",name="Church sections")
    subjects.get_by_role("button",name="Christian History",exact=True).click()
    expect(page.get_by_role("heading",name="Christian History",exact=True)).to_be_visible()
    page.locator(".study-timeline button").nth(1).click()
    page.locator(".study-course summary").filter(has_text="Try a question").click()
    page.locator(".study-answers button").first.click()
    expect(page.locator(".study-feedback")).to_contain_text("Answer:")
    check_width(page,f"{width}px Christian history")
    subjects.get_by_role("button",name="Church & sermons",exact=True).click()
    page.clock.set_fixed_time(datetime(2026, 12, 20, 16, tzinfo=timezone.utc))
    page.evaluate("window.dispatchEvent(new Event('focus'))")
    church = page.get_by_role("region", name="Church", exact=True)
    expect(church.get_by_role("heading", name="YouVersion Bible")).to_be_visible()
    expect(church.get_by_role("link", name="Watch live")).to_have_attribute("href", "https://live.journeycolorado.com/")
    expect(church.get_by_role("link", name="Open sermon notes").first).to_be_visible()
    expect(church.get_by_role("link", name="Open NIV Bible")).to_have_attribute("href", re.compile(r"https://www.bible.com/bible/111/"))
    notebook=church.get_by_role("region", name="Sermon notebook")
    expect(notebook.get_by_label("Sermon notes", exact=True)).to_be_visible()
    expect(notebook.get_by_role("button", name="Copy for Discord")).to_be_disabled()
    notebook.get_by_role("button", name="Add a blank").click()
    expect(notebook.get_by_label(re.compile("^Prompt ")).last).to_be_visible()
    notebook.get_by_label("Sermon notes", exact=True).fill("Guest fixture note")
    expect(notebook.get_by_role("button", name="Copy for Discord")).to_be_enabled()
    notebook.get_by_role("button", name="Preview Discord text").click()
    expect(notebook.locator(".church-discord-preview")).to_contain_text("Guest fixture note")
    primary = page.locator(".compact-nav-primary")
    expect(primary.get_by_role("button", name="Church", exact=True)).to_be_visible()
    check_width(page, f"{width}px Sunday church navigation")
    page.clock.set_fixed_time(datetime(2026, 12, 21, 16, tzinfo=timezone.utc))
    page.evaluate("window.dispatchEvent(new Event('focus'))")
    expect(primary.get_by_role("button", name="Church", exact=True)).to_have_count(0)
    check_width(page, f"{width}px weekday church navigation")
    page.clock.set_fixed_time(datetime.now(timezone.utc))
    page.evaluate("window.dispatchEvent(new Event('focus'))")


def check_nav_disclosure(page):
    trigger = page.locator(".compact-nav-trigger, .cam-nav-trigger")
    expect(trigger).to_have_attribute("aria-expanded", "false")
    trigger.hover()
    expect(trigger).to_have_attribute("aria-expanded", "false")
    trigger.click()
    drawer = page.locator("dialog.nav-drawer[open]")
    expect(drawer).to_be_visible()
    expect(trigger).to_have_attribute("aria-expanded", "true")
    assert page.evaluate("getComputedStyle(document.body).position") == "fixed"
    rect = drawer.bounding_box()
    point = next(((x,y) for x,y in [(1,1),(page.viewport_size["width"]-2,1),(1,page.viewport_size["height"]-2)] if not (rect["x"]<=x<=rect["x"]+rect["width"] and rect["y"]<=y<=rect["y"]+rect["height"])), None)
    if point:
        page.mouse.click(*point)
        expect(drawer).to_be_visible()
    drawer.get_by_role("button", name="Close navigation", exact=True).click()
    expect(drawer).to_have_count(0)
    expect(trigger).to_have_attribute("aria-expanded", "false")
    expect(trigger).to_be_focused()
    trigger.click()
    expect(drawer).to_be_visible()
    page.keyboard.press("Escape")
    expect(trigger).to_have_attribute("aria-expanded", "false")
    expect(trigger).to_be_focused()


def check_engineering_flow(page, width):
    flow = page.locator(".engineering-flow")
    expect(flow).to_have_count(1)
    expect(flow.locator(".engineering-flow-box strong")).to_have_text(
        ["INPUT", "CONDITION", "PROCESS", "OUTPUT", "VERIFY"])
    expect(flow.locator(".engineering-flow-link")).to_have_count(4)
    flow.scroll_into_view_if_needed()
    # The guest audit uses reduced motion; do not autoplay.
    expect(flow).to_have_attribute("data-phase", "-1")
    check_width(page, f"{width}px engineering flow")
    cards = flow.locator(".engineering-flow-box")
    first, second = cards.nth(0).bounding_box(), cards.nth(1).bounding_box()
    assert first and second
    if width <= 390:
        assert second["y"] > first["y"], "Mobile flow must read vertically"
    elif width == 1440:
        assert second["x"] > first["x"], "Desktop flow must read left-to-right"
    if width in (390, 1440):
        flow.get_by_role("button", name="Run flow").click()
        expect(cards.nth(0)).to_have_attribute("data-state", "active")
        expect(flow.locator(".engineering-flow-link").nth(0)).to_have_attribute("data-state", "active")
        expect(cards.nth(1)).to_have_attribute("data-state", "active")
        expect(cards.nth(0)).to_have_attribute("data-state", "complete")
        flow.get_by_role("button", name="Pause flow").click()
        expect(flow).to_have_attribute("data-running", "false")
        flow.get_by_role("button", name="Resume flow").click()
        expect(flow).to_have_attribute("data-phase", "10", timeout=10000)
        expect(flow.get_by_role("button", name="Replay flow")).to_be_visible()
        expect(cards.nth(4)).to_have_attribute("data-state", "complete")


def check_listening_player(browser, url):
    """Exercise production CSP with a mock public pick and both allowed player hosts."""
    from urllib.parse import urlparse, parse_qs
    context = browser.new_context(viewport={"width": 390, "height": 900}, reduced_motion="reduce", device_scale_factor=1)
    requested = []
    def mock(route):
        request = route.request
        parts = urlparse(request.url)
        if request.method == "OPTIONS" and ".supabase.co" in parts.netloc:
            route.fulfill(status=204, headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "authorization, apikey, content-type, prefer"})
        elif "/rest/v1/newspaper_listening?" in request.url:
            route.fulfill(json=[{"newspaper": "ti" if TI else "solafliy", "track_keys": ["spotify:7hMBSsxqLhQi2stjZn9pVz"], "track_labels": ["Example song"], "track_artists": ["Example artist"], "track_notes": [""], "track_video_matches": {"spotify:7hMBSsxqLhQi2stjZn9pVz": "abcdefghijk"}, "version": 1}], headers={"Access-Control-Allow-Origin": "*"})
        elif parts.netloc in ("www.youtube-nocookie.com", "www.youtube.com") and parts.path == "/embed/abcdefghijk":
            requested.append(parts)
            route.fulfill(status=200, content_type="text/html", body="<html><body>Mock video controls</body></html>")
        else:
            route.abort()
    context.route("https://**/*", mock)
    page = context.new_page()
    try:
        page.goto(url, wait_until="domcontentloaded")
        rotation = page.locator(".listening-now")
        expect(rotation.locator(".listening-toggle")).to_contain_text("Example song")
        rotation.locator(".listening-toggle").click()
        rotation.get_by_role("button", name="Play Here", exact=True).click()
        frame = rotation.locator("iframe")
        expect(frame).to_be_visible()
        expect(page.frame_locator(".listening-now iframe").get_by_text("Mock video controls")).to_be_visible()
        assert requested and requested[-1].netloc == "www.youtube-nocookie.com", "Production CSP blocked privacy-enhanced YouTube"
        assert parse_qs(requested[-1].query)["playsinline"] == ["1"]
        assert parse_qs(requested[-1].query)["origin"] == [urlparse(url).scheme + "://" + urlparse(url).netloc]
        assert frame.get_attribute("referrerpolicy") == "strict-origin-when-cross-origin"
        assert frame.bounding_box()["height"] >= 200, "YouTube frame is too small"
        expect(rotation.get_by_role("link", name="Open YouTube", exact=True)).to_have_count(1)
        rotation.get_by_role("button", name="Retry Player").click()
        expect(frame).to_have_attribute("src", re.compile(r"^https://www\.youtube\.com/embed/"))
        expect(page.frame_locator(".listening-now iframe").get_by_text("Mock video controls")).to_be_visible()
        assert requested[-1].netloc == "www.youtube.com", "Production CSP blocked alternate YouTube"
        expect(rotation.get_by_role("link", name="Open YouTube", exact=True)).to_have_count(1)
        check_width(page, "390px current rotation player")
        rotation.get_by_role("button", name="Close Player").click()
        expect(frame).to_have_count(0)
    finally:
        context.close()


def check_sermon_players(browser,url):
    """Verify both approved embeds load under production CSP while the notebook remains usable."""
    from urllib.parse import urlparse,parse_qs
    context=browser.new_context(viewport={"width":390,"height":900},reduced_motion="reduce",device_scale_factor=1)
    live_id="2a71382e-8978-4dca-8ab0-ebb0fa4b8868"
    fixture={"sermons":[
        {"id":"777777","date":"2026-12-20","title":"Fixture live service","speaker":"Fixture speaker","scriptures":[],"livePlayerId":live_id,"liveEpisodeTimeId":"123"},
        {"id":"777776","date":"2026-12-13","title":"Fixture recorded message","speaker":"Prior speaker","scriptures":[],"videoId":"abcdefghijk","prompts":[{"id":"blank-1","cue":"A ____ in the journey"}]},
        {"id":"777775","date":"2026-12-06","title":"Fixture unpublished recording","speaker":"Prior speaker","scriptures":[]}
    ]}
    requests=[]
    def mock(route):
        parts=urlparse(route.request.url)
        if (parts.netloc=="control.resi.io" and parts.path=="/webplayer/video.html") or (parts.netloc in ("www.youtube-nocookie.com","www.youtube.com") and parts.path in ("/embed/abcdefghijk","/embed/videoseries")):
            requests.append(parts)
            route.fulfill(status=200,content_type="text/html",body="<html><body>Mock sermon video controls</body></html>")
        else:
            route.abort()
    context.route("https://**/*",mock)
    context.route("**/data/church.json",lambda route:route.fulfill(json=fixture))
    page=context.new_page()
    page.set_default_timeout(10000)
    try:
        page.clock.set_fixed_time(datetime(2026,12,20,18,tzinfo=timezone.utc))
        page.goto(url,wait_until="domcontentloaded")
        page.locator("main[data-topic]").wait_for()
        navigate(page,"Church")
        player=page.get_by_role("region",name="Sermon video")
        notebook=page.get_by_role("region",name="Sermon notebook")
        expect(player.locator("iframe")).to_have_count(0)
        page.get_by_role("button",name="Watch live in Ti Times").click()
        expect(player.locator("iframe")).to_be_visible()
        expect(page.frame_locator(".church-video-frame iframe").get_by_text("Mock sermon video controls")).to_be_visible()
        assert requests[-1].netloc=="control.resi.io" and parse_qs(requests[-1].query)["id"]==[live_id], "Resi player was not requested under CSP"
        assert player.locator("iframe").get_attribute("referrerpolicy")=="strict-origin-when-cross-origin"
        before=len(requests)
        notebook.get_by_label("Sermon notes",exact=True).fill("Writing while watching live")
        expect(player.locator("iframe")).to_be_visible()
        assert len(requests)==before,"Typing restarted the service player"
        for width in (320,390,768,1440):
            page.set_viewport_size({"width":width,"height":900})
            check_width(page,f"{width}px embedded church service")
        player.get_by_role("button",name="Unpin player").click()
        expect(player.get_by_role("button",name="Pin player")).to_be_visible()
        assert player.evaluate("e=>getComputedStyle(e).position")!="sticky"
        page.get_by_label("Choose a sermon").select_option("777776")
        player.get_by_role("button",name="Play sermon here").click()
        expect(page.frame_locator(".church-video-frame iframe").get_by_text("Mock sermon video controls")).to_be_visible()
        assert requests[-1].netloc=="www.youtube-nocookie.com" and requests[-1].path=="/embed/abcdefghijk"
        notebook.get_by_label("Answer 1",exact=True).fill("hope")
        player.get_by_role("button",name="Retry player").click()
        expect(player.locator("iframe")).to_have_attribute("src",re.compile(r"https://www.youtube.com/embed/abcdefghijk"))
        expect(page.frame_locator(".church-video-frame iframe").get_by_text("Mock sermon video controls")).to_be_visible()
        expect(notebook.get_by_label("Answer 1",exact=True)).to_have_value("hope")
        player.get_by_role("button",name="Close player").click()
        expect(player.locator("iframe")).to_have_count(0)
        expect(notebook.get_by_label("Answer 1",exact=True)).to_have_value("hope")
        page.get_by_label("Choose a sermon").select_option("777775")
        player.get_by_role("button",name="Browse sermon playlist here").click()
        expect(player.get_by_text("This is not a verified recording",exact=False)).to_be_visible()
        expect(page.frame_locator(".church-video-frame iframe").get_by_text("Mock sermon video controls")).to_be_visible()
        assert requests[-1].path=="/embed/videoseries"
        expect(page.locator("main[data-topic]")).to_have_attribute("data-topic","Church")
    finally:
        context.close()


def check_private_sermon_notes(browser, url):
    """Use isolated account and sermon fixtures; never post to Discord."""
    import base64
    import json
    import time
    user={"id":"00000000-0000-4000-8000-000000000001","email":"church-fixture@example.test"}
    claims=base64.urlsafe_b64encode(json.dumps({"exp":int(time.time())+3600}).encode()).decode()
    session={"access_token":"fixture."+claims+".fixture","user":user}
    key="ti-church-note:777777"
    rows={}
    sermon={"id":"777777","date":"2026-12-20","title":"Fixture message","speaker":"Fixture speaker","noteTitle":"A fixture sermon","scriptures":[{"reference":"Luke 2:22-38","code":"LUK.2.22-38"}],"prompts":[{"id":"blank-1","cue":"A ____ in the journey"}]}
    old={"id":"777776","date":"2026-12-13","title":"Previous message","speaker":"Prior speaker","scriptures":[]}
    context=browser.new_context(viewport={"width":390,"height":900},reduced_motion="reduce",device_scale_factor=1,permissions=["clipboard-read","clipboard-write"])
    context.add_init_script("sessionStorage.setItem("+json.dumps("newspaper-session:ti")+","+json.dumps(json.dumps(session))+")")
    headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type, prefer"}
    def mock(route):
        r=route.request
        if ".supabase.co/" not in r.url:
            route.abort()
            return
        if r.method=="OPTIONS":
            route.fulfill(status=204,headers=headers)
        elif "/rest/v1/rpc/newspaper_account_access" in r.url:
            route.fulfill(json=True,headers=headers)
        elif "/auth/v1/user" in r.url:
            route.fulfill(json=user,headers=headers)
        elif "/rest/v1/newspaper_desk" in r.url and r.method=="GET":
            route.fulfill(json=[{"item_key":k,"payload":{"value":v}} for k,v in rows.items()],headers=headers)
        elif "/rest/v1/newspaper_desk" in r.url and r.method=="POST":
            for record in r.post_data_json:
                assert record["user_id"]==user["id"] and record["newspaper"]=="ti"
                rows[record["item_key"]]=record["payload"]["value"]
            route.fulfill(status=201,body="",headers=headers)
        else:
            route.abort()
    context.route("https://**/*",mock)
    context.route("**/data/church.json",lambda route:route.fulfill(json={"sermons":[sermon,old]}))
    page=context.new_page()
    page.set_default_timeout(10000)
    try:
        page.clock.set_fixed_time(datetime(2026,12,20,18,tzinfo=timezone.utc))
        page.goto(url,wait_until="domcontentloaded")
        page.locator("main[data-topic]").wait_for()
        navigate(page,"Church")
        notebook=page.get_by_role("region",name="Sermon notebook")
        expect(notebook.get_by_label("Speaker",exact=True)).to_have_value("Fixture speaker")
        notebook.get_by_label("Answer 1",exact=True).fill("hope")
        notebook.get_by_text("Add your own wording",exact=True).click()
        notebook.get_by_label("Own wording for blank 1",exact=True).fill("A ____ in my own words")
        notebook.get_by_role("button",name="Add a blank").click()
        notebook.get_by_label("Prompt 2",exact=True).fill("A user prompt")
        notebook.get_by_label("Answer 2",exact=True).fill("grace")
        notebook.get_by_label("Sermon notes",exact=True).fill("Fixture sermon observations")
        notebook.get_by_label("Personal reflections",exact=True).fill("Fixture private reflections")
        # The debounced save must persist all fields in the private row.
        expect(notebook.get_by_text("Saved to your account.",exact=True)).to_be_visible(timeout=12000)
        persisted=json.loads(rows[key])
        assert persisted["date"]=="2026-12-20" and persisted["speaker"]=="Fixture speaker"
        assert persisted["answers"][0]["answer"]=="hope" and persisted["answers"][1]["answer"]=="grace"
        assert persisted["answers"][0]["customCue"]=="A ____ in my own words"
        assert persisted["notes"]=="Fixture sermon observations" and persisted["reflection"]=="Fixture private reflections"
        notebook.get_by_role("button",name="Copy for Discord").click()
        clip=page.evaluate("navigator.clipboard.readText()")
        for text in ("Sunday, December 20, 2026","Fixture speaker","A **hope** in my own words","A user prompt: grace","Fixture private reflections"):
            assert text in clip, f"Missing from copy: {text}"
        page.get_by_label("Choose a sermon").select_option("777776")
        expect(notebook.get_by_label("Sermon notes",exact=True)).to_have_value("")
        page.get_by_label("Choose a sermon").select_option("777777")
        expect(notebook.get_by_label("Sermon notes",exact=True)).to_have_value("Fixture sermon observations")
        for width in (320,390,768,1440):
            page.set_viewport_size({"width":width,"height":900})
            check_width(page,f"{width}px private sermon notebook")
        page.reload(wait_until="domcontentloaded")
        page.locator("main[data-topic]").wait_for()
        navigate(page,"Church")
        expect(notebook.get_by_label("Answer 1",exact=True)).to_have_value("hope")
        assert not page.evaluate("() => Object.keys(localStorage).some(k=>k.startsWith('ti-church-note:'))")
    finally:
        context.close()


def check_job_application(browser, url):
    """Verify saved-job editing and account persistence with a fictional account."""
    import base64
    import json
    import time
    site = "ti" if TI else "solafliy"
    key = "ti-saved-jobs" if TI else "solafliy:saved"
    user = {"id": "00000000-0000-4000-8000-000000000001", "email": "fixture@example.test"}
    claims = base64.urlsafe_b64encode(json.dumps({"exp": int(time.time()) + 3600}).encode()).decode()
    session = {"access_token": "fixture." + claims + ".fixture", "user": user}
    job = {"title": "Fixture Engineer", "url": "https://example.test/role", "kind": "job", "manual": True, "note": "Original note"}
    other = {"title": "Another job", "url": "https://example.test/other", "kind": "job", "manual": True}
    rows = {key: json.dumps([job, other] if TI else {"job:fixture": job, "job:other": other})}
    context = browser.new_context(viewport={"width": 390, "height": 900}, reduced_motion="reduce", device_scale_factor=1)
    context.add_init_script("sessionStorage.setItem(" + json.dumps("newspaper-session:" + site) + "," + json.dumps(json.dumps(session)) + ")")
    def mock(route):
        request = route.request
        if ".supabase.co/" not in request.url:
            route.abort()
            return
        headers = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "authorization, apikey, content-type, prefer"}
        if request.method == "OPTIONS":
            route.fulfill(status=204, headers=headers)
        elif "/rest/v1/rpc/newspaper_account_access" in request.url:
            route.fulfill(json=True, headers=headers)
        elif "/auth/v1/user" in request.url:
            route.fulfill(json=user, headers=headers)
        elif "/rest/v1/newspaper_desk" in request.url and request.method == "GET":
            route.fulfill(json=[{"item_key": k, "payload": {"value": v}} for k, v in rows.items()], headers=headers)
        elif "/rest/v1/newspaper_desk" in request.url and request.method == "POST":
            for record in request.post_data_json:
                rows[record["item_key"]] = record["payload"]["value"]
            route.fulfill(status=201, body="", headers=headers)
        else:
            route.abort()
    context.route("https://**/*", mock)
    page = context.new_page()
    page.set_default_timeout(10000)
    try:
        page.goto(url, wait_until="domcontentloaded")
        page.locator("main[data-topic]").wait_for()
        page.get_by_role("button", name=re.compile("^My Desk")).first.click()
        editor = page.locator(".job-application").first
        expect(editor).to_contain_text("Not Started")
        editor.get_by_role("button", name="Edit Application").click()
        editor.get_by_label("Role Title").fill("Fixture Cyber Engineer")
        editor.get_by_label("Employer").fill("Fixture Employer")
        editor.get_by_label("Status").select_option("Applied")
        editor.get_by_label("Date Applied").fill("2020-01-02")
        editor.get_by_label("Requisition ID").fill("REQ-123")
        editor.get_by_label("Notes").fill("Updated note")
        for width in (320, 390, 768):
            page.set_viewport_size({"width": width, "height": 900})
            check_width(page, f"{width}px saved application editor")
            bounds = editor.locator(".application-form").evaluate("""form => {
              const f = form.getBoundingClientRect();
              return [...form.querySelectorAll('input,select,textarea')].map(e => {
                const r = e.getBoundingClientRect();
                const l = e.parentElement.getBoundingClientRect();
                return {label:e.parentElement.innerText, left:r.left, right:r.right, valid:r.left >= Math.max(f.left,l.left)-1 && r.right <= Math.min(f.right,l.right)+1};
              });
            }""")
            assert all(x["valid"] for x in bounds), f"Application controls overflow at {width}px: {bounds}"
        page.set_viewport_size({"width":390,"height":900})
        editor.get_by_role("button", name="Save Changes").click()
        expect(editor.get_by_text("Application updated.", exact=True)).to_be_visible()
        expect(editor).to_contain_text("Applied Jan 2, 2020")
        expect(editor).to_contain_text("REQ-123")
        persisted = json.loads(rows[key])
        saved = persisted[0] if TI else persisted["job:fixture"]
        peer = persisted[1] if TI else persisted["job:other"]
        assert saved["url"] == job["url"] and saved["title"] == "Fixture Cyber Engineer"
        assert saved["applicationStatus"] == "Applied" and saved["dateApplied"] == "2020-01-02" and saved["note"] == "Updated note"
        assert peer == other, "Updating one application modified another saved job"
        search = page.get_by_label("Search Applications")
        status_filter = page.get_by_label("Filter by Status")
        search.fill("REQ-123")
        expect(page.locator(".job-application")).to_have_count(1)
        expect(page.locator(".job-application").first).to_contain_text("REQ-123")
        status_filter.select_option("Expired")
        expect(page.locator(".job-application")).to_have_count(0)
        status_filter.select_option("Applied")
        expect(page.locator(".job-application")).to_have_count(1)
        page.get_by_role("button",name="Clear Filters").click()
        expect(page.locator(".job-application")).to_have_count(2)
        status_filter.select_option("Not Started")
        expect(page.locator(".job-application")).to_have_count(1)
        expect(page.locator(".job-application").first).to_contain_text("Not Started")
        page.get_by_role("button",name="Clear Filters").click()
        page.reload(wait_until="domcontentloaded")
        page.locator("main[data-topic]").wait_for()
        if not page.locator(".job-application").count():
            page.get_by_role("button", name=re.compile("^My Desk")).first.click()
        expect(page.locator(".job-application").first).to_contain_text("REQ-123")
    finally:
        context.close()


def check_art_wallpaper(browser, url, width):
    """Exercise bundled artist presets and account-saved wallpaper selection without real account writes."""
    import base64
    import json
    import time
    user = {"id": "00000000-0000-4000-8000-000000000001", "email": "fixture@example.test"}
    claims = base64.urlsafe_b64encode(json.dumps({"exp": int(time.time()) + 3600}).encode()).decode()
    session = {"access_token": "fixture." + claims + ".fixture", "user": user}
    art = {"id": "fixture-poet", "title": "The Poet’s Garden", "artist": "Vincent van Gogh",
           "source": "https://www.artic.edu/artworks/14586",
           "url": "https://www.artic.edu/iiif/2/fixture/full/843,/0/default.jpg"}
    rows = {"ti-curated-art": json.dumps([art])}
    context = browser.new_context(viewport={"width": width, "height": 900},
                                  reduced_motion="reduce", device_scale_factor=1)
    context.add_init_script("sessionStorage.setItem(" + json.dumps("newspaper-session:ti") + "," + json.dumps(json.dumps(session)) + ")")

    def mock(route):
        request = route.request
        headers = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
                   "Access-Control-Allow-Headers": "authorization, apikey, content-type, prefer"}
        if request.method == "OPTIONS" and ".supabase.co/" in request.url:
            route.fulfill(status=204, headers=headers)
        elif "/rest/v1/rpc/newspaper_account_access" in request.url:
            route.fulfill(json=True, headers=headers)
        elif "/auth/v1/user" in request.url:
            route.fulfill(json=user, headers=headers)
        elif "/rest/v1/newspaper_desk" in request.url and request.method == "GET":
            route.fulfill(json=[{"item_key": k, "payload": {"value": v}} for k, v in rows.items()], headers=headers)
        elif "/rest/v1/newspaper_desk" in request.url and request.method == "POST":
            for record in request.post_data_json:
                rows[record["item_key"]] = record["payload"]["value"]
            route.fulfill(status=201, body="", headers=headers)
        elif request.resource_type == "image" and ("www.artic.edu/" in request.url or "wikimedia.org/" in request.url):
            route.fulfill(path=str(ROOT / "dist/art-backgrounds/monet-water-lilies.webp"), content_type="image/webp")
        else:
            route.abort()

    context.route("https://**/*", mock)
    page = context.new_page()
    page.set_default_timeout(8000)
    try:
        page.goto(url, wait_until="domcontentloaded")
        page.locator("main[data-topic]").wait_for()
        atmosphere = page.locator(".ti-atmosphere")
        layer = page.locator("body > .ti-art-background")
        def check_layer(key, asset=None):
            expect(layer).to_have_attribute("data-artwork", key)
            page.wait_for_function("""asset => {
              const img=document.querySelector('body > .ti-art-background img');
              return img?.complete && img.naturalWidth>0 && (!asset||img.src.includes(asset));
            }""", arg=asset)

        check_layer("Monet · Impressionist:2", "monet-artist-house.webp")
        atmosphere.locator("summary").first.click()
        for theme, names in [
            ("Van Gogh · Post-Impressionist", ["gogh-starry-rhone", "gogh-poets-garden", "gogh-fishing-in-spring", "gogh-night-cafe", "gogh-drinkers"]),
            ("The New Yorker · Editorial", ["editorial-chap-book", "editorial-divan-japonais", "editorial-englishman", "editorial-jockey", "editorial-simpson-chain"]),
            ("Monet · Impressionist", ["monet-water-lilies", "monet-stacks-of-wheat", "monet-artist-house", "monet-cliff-walk", "monet-waterloo-bridge"]),
        ]:
            atmosphere.get_by_role("radio", name=theme, exact=True).check()
            for index, name in enumerate(names):
                atmosphere.get_by_role("button", name=f"Artwork {index+1}", exact=True).click()
                check_layer(f"{theme}:{index}", name+".webp")
        check_width(page, f"{width}px wallpaper picker")
        atmosphere.get_by_label("Saved art", exact=True).select_option("saved:fixture-poet")
        check_layer("saved:fixture-poet", "gogh-poets-garden.webp")
        page.reload(wait_until="domcontentloaded")
        check_layer("saved:fixture-poet", "gogh-poets-garden.webp")
        page.clock.set_fixed_time(datetime(2026, 12, 23, 6, 59, tzinfo=timezone.utc))
        navigate(page, "Art Gallery")
        feature = page.locator(".museum-feature h3")
        cards = page.locator(".museum-grid .museum-card h3")
        expect(feature).to_have_text("Divan Japonais")
        expect(cards).to_have_count(6)
        yesterday = set(cards.all_text_contents())
        page.clock.set_fixed_time(datetime(2026, 12, 23, 7, 0, tzinfo=timezone.utc))
        page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        expect(feature).to_have_text("Almond Blossom")
        expect(cards).to_have_count(6)
        assert yesterday.isdisjoint(cards.all_text_contents()), "Repeated exhibition artwork after midnight"
        page.clock.set_fixed_time(datetime.now(timezone.utc))
        # Keep publisher traffic out of the fixture browser.
        page.route(re.compile(r"^https://(?:syndication\.andrewsmcmeel\.com|wp\.comicskingdom\.com|[^/]*amuniversal\.com|[^/]*comicskingdom\.com|[^/]*gocomics[^/]*\.com)/"), lambda route: route.fulfill(content_type="image/svg+xml", body='<svg xmlns="http://www.w3.org/2000/svg" width="800" height="200"/>') if route.request.resource_type=="image" else route.fallback())
        gallery = page.locator(".art-museum").first
        gallery.get_by_role("button", name="Funnies", exact=True).click()
        expect(gallery.locator("article.ink")).to_have_count(5)
        expect(gallery.locator("article.ink img")).to_have_count(4)
        expect(gallery.locator('iframe[src*="youtube-nocookie.com/embed/"]')).to_have_count(2)
        gallery.get_by_role("button", name="Mark watched").click()
        expect(gallery.locator('iframe[title="Yodelberg"]')).to_have_count(1)
        gallery.get_by_role("button", name="Undo watched").click()
        expect(gallery.locator('iframe[title="No Service"]')).to_have_count(1)
        gallery.get_by_role("button", name="Enlarge Peanuts").click()
        check_width(page, f"{width}px gallery strip zoom")
        gallery.get_by_role("button", name="Art", exact=True).click()
        save = page.locator(".museum-card").get_by_role("button", name=re.compile("^Save ")).first
        save.click()
        expect(layer).to_have_attribute("data-artwork", "saved:fixture-poet")
        page.locator(".museum-card").first.get_by_role("button", name="Set wallpaper", exact=True).click()
        expect(layer).to_have_attribute("data-artwork", re.compile("^saved:(?!fixture-poet$).+"))
        new_key = layer.get_attribute("data-artwork")
        check_layer(new_key)
        for _ in range(40):
            if len(json.loads(rows["ti-curated-art"])) == 2:
                break
            page.wait_for_timeout(50)
        assert len(json.loads(rows["ti-curated-art"])) == 2, "Gallery save did not persist"
        page.get_by_role("button", name=re.compile("^My Desk")).first.click()
        expect(page.locator("main[data-topic]")).to_have_attribute("data-topic", "My Desk")
        card = page.locator(".museum-card").filter(has_text="The Poet’s Garden")
        card.get_by_role("button", name="Set wallpaper", exact=True).click()
        check_layer("saved:fixture-poet", "gogh-poets-garden.webp")
        atmosphere.locator("summary").first.click()
        atmosphere.get_by_role("radio", name="Original", exact=True).check()
        expect(layer).to_have_count(0)
        atmosphere.get_by_role("button", name="Restore defaults", exact=True).click()
        check_layer("Monet · Impressionist:2", "monet-artist-house.webp")
    finally:
        context.close()


def check_star(field,page,width):
    canvas=field.locator(".ice-sky canvas")
    expect(canvas).to_be_attached()
    # Sample rendered pixels in the sky. The leading edge rises and then falls,
    # while dimmer particles linger well behind it.
    points=canvas.evaluate("""async canvas=>{
      const c=canvas.getContext('2d'),start=performance.now(),points=[]
      while(performance.now()-start<8100 && points.length<3){
        await new Promise(resolve=>setTimeout(resolve,90))
        const w=canvas.width,h=canvas.height
        const data=c.getImageData(0,0,w,Math.floor(h*.54)).data
        let right=0,y=0,tail=w
        for(let j=3;j<data.length;j+=4){
          if(data[j]<12)continue
          const x=(j>>2)%w
          if(data[j]>215 && x>right){right=x;y=Math.floor((j>>2)/w)}
          tail=Math.min(tail,x)
        }
        if(right/w>=[.19,.51,.91][points.length])points.push([right/w,y/h,(right-tail)/w])
      }
      return points
    }""")
    assert len(points)==3 and points[1][1]<points[0][1] and points[1][1]<points[2][1],points
    assert points[1][2]>.12 and points[2][2]>.12,points
    assert field.evaluate("""e=>[...e.querySelectorAll('.dog-face')].every(f=>getComputedStyle(f).opacity<.1)""")
    print("PASS curved shooting star and persistent wake",width,points,flush=True)


def check_star_desktop(browser,url):
    ctx=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="no-preference")
    ctx.route("https://**/*",lambda route:route.abort())
    try:
        p=ctx.new_page()
        p.goto(url,wait_until="domcontentloaded")
        field=p.locator(".ti-puppy-meadow")
        expect(field).to_have_count(0)
        navigate(p,"Weather")
        expect(field).to_be_visible()
        expect(p.locator("#reading-start > :first-child .ti-puppy-meadow")).to_be_visible()
        p.locator(".meadow-settings summary").first.click()
        nap=field.get_by_role("checkbox",name="Nap Time")
        nap.check()
        p.locator(".meadow-config select").nth(1).select_option("snow")
        nap.uncheck()
        for _ in range(5):
            field.get_by_role("button",name="Next activity").click()
        check_star(field,p,1440)
    finally:
        ctx.close()


def check_meadow_phone(browser,url,width):
    ctx=browser.new_context(viewport={"width":width,"height":844},has_touch=True,is_mobile=True,device_scale_factor=2,reduced_motion="no-preference")
    ctx.route("https://**/*",lambda route:route.abort())
    try:
        p=ctx.new_page()
        p.set_default_timeout(8000)
        p.goto(url,wait_until="domcontentloaded")
        field=p.locator(".ti-puppy-meadow")
        expect(field).to_have_count(0)
        navigate(p,"Weather")
        expect(field).to_be_visible()
        expect(p.locator("#reading-start > :first-child .ti-puppy-meadow")).to_be_visible()
        expect(field.locator(".howie")).to_be_visible()
        expect(field.locator(".park-portrait")).to_have_count(2)
        assert field.locator(".dog-eye").evaluate_all("es=>es.length===4&&es.every(e=>getComputedStyle(e).width===getComputedStyle(e).height)")
        p.get_by_role("button",name="Hide Puppies").tap()
        expect(field).to_have_count(0)
        p.get_by_role("button",name="Show Puppies").tap()
        expect(field).to_be_visible()
        p.locator(".meadow-settings summary").first.tap()
        season=p.locator(".meadow-config select").nth(0)
        weather=p.locator(".meadow-config select").nth(1)
        season.select_option("summer")
        weather.select_option("clear")
        for month,count in [('winter',0),('spring',44),('fall',0),('summer',44)]:
            season.select_option(month)
            expect(field.locator(".sunflower-slope i")).to_have_count(count)
            expect(field.locator(".meadow-flowers")).to_have_count(0)
        dog=field.get_by_role("button",name="Give Howie a Treat",exact=True)
        assert field.locator(".meadow-tools").evaluate("e=>new Set([...e.children].map(b=>b.offsetTop)).size===1")
        skip=field.get_by_role("button",name="Next activity")
        expect(field.locator(".meadow-tools .nap-switch")).to_be_visible()
        expect(field.locator(".meadow-dog .dog-back-leg")).to_have_count(0)
        expect(field.locator(".plush-foot")).to_have_count(4)
        expect(field.locator(".plush-mouth .plush-nose")).to_have_count(2)
        expect(field.locator(".plush-mouth .tiny-tongue")).to_have_count(2)
        assert field.locator(".flop").evaluate_all("es=>new Set(es.map(e=>getComputedStyle(e).animationName)).size===2")
        seen=set()
        for i in range(17):
            scene=field.get_attribute("data-scene")
            seen.add(scene)
            assert skip.locator("small").inner_text().strip(),scene
            expect(field.locator(".meadow-dog")).to_have_count(2)
            expect(field.locator(".buddy-bag")).to_have_count(2)
            if scene in ["catch","balance","squish"]:
                expect(field.locator(".meadow-shared-ducky")).to_be_visible()
            if scene=="rest":
                expect(field.locator(".meadow-dog[data-scene=pause]")).to_have_count(2)
                p.wait_for_timeout(1100)
                a,b=[d.bounding_box() for d in field.locator(".meadow-dog").all()]
                assert a["x"]+a["width"] < b["x"], (a,b)
                assert skip.locator("small").inner_text() in ("Resting","Cleanup")
            if scene=="hug":
                expect(field.locator(".flop")).to_have_count(2)
                expect(field.locator(".park-body")).to_have_count(2)
                assert field.locator(".dog-eye").first.evaluate("e=>parseFloat(getComputedStyle(e).height)>4")
                assert field.locator(".dog-smile").first.evaluate("e=>getComputedStyle(e,'::after').content==='none'")
            if scene=="chess":
                expect(field.locator(".cafe-board i")).to_have_count(64)
                expect(field.locator(".score-line")).to_have_count(2)
                assert field.evaluate("""e=>{const rect=s=>e.querySelector(s).getBoundingClientRect();return rect('.move-card').bottom<rect('.cafe-chess').top && rect('.move-card').top>rect('.meadow-tools').bottom}""")
            if scene=="readcube":
                expect(field.locator(".tiny-cube polygon")).to_have_count(27)
                clock=field.locator(".cube-clock")
                expect(clock).to_be_visible()
                expect(clock).to_have_attribute("data-finished","true",timeout=13500)
                assert field.locator(".tiny-cube").evaluate("""e=>['R','U','F'].every(f=>{
                    const tiles=[...e.querySelectorAll('[data-face="'+f+'"]')]
                    return tiles.length===9&&tiles.every(t=>t.getAttribute("fill")===tiles[0].getAttribute("fill"))&&(f!=='U'||tiles[0].getAttribute("fill")==='#ffe64a')
                })""")
                stamp=clock.inner_text()
                assert 9<float(stamp.split()[0])<10,stamp
                expect(field).to_have_attribute("data-solved","true")
                expect(field.locator(".solve-heart")).to_be_visible()
                p.wait_for_timeout(900)
                assert clock.inner_text()==stamp
                print("PASS cube clock and celebration",width,stamp,flush=True)
            if scene=="chess":
                expect(field.locator(".cafe-chess b svg")).to_have_count(32)
                expect(field).to_have_attribute("data-mate","true",timeout=17500)
                expect(field.locator(".move-card")).to_contain_text("Retriever wins by mate")
                expect(field.locator(".mate-heart")).to_be_attached()
                expect(field.locator(".meadow-dog-snow .dog-smile")).to_be_visible()
            assert field.evaluate("""e=>{const r=e.getBoundingClientRect();return [...e.querySelectorAll('.meadow-tools button')].every(b=>{const q=b.getBoundingClientRect();return q.left>=r.left-1&&q.right<=r.right+1})}"""), scene
            p.wait_for_timeout(115)
            if scene=="bench":
                p.evaluate("()=>{window.savedRandom=Math.random;Math.random=()=>0.12}")
                try:
                    skip.tap()
                    expect(skip.locator("small")).to_have_text("Cleanup")
                    bag=field.locator(".tidy-bag")
                    expect(bag).to_be_attached()
                finally:
                    p.evaluate("()=>{Math.random=window.savedRandom;delete window.savedRandom}")
                p.wait_for_timeout(5450)
                assert bag.evaluate("""e=>{
                    const r=e.getBoundingClientRect(), dog=document.querySelector('.meadow-dog-honey .dog-rig').getBoundingClientRect();
                    return getComputedStyle(e).opacity>0.8 && r.right<dog.left
                }""")
                print("PASS clear view of green bag during cleanup",width,flush=True)
            else:
                skip.tap()
        assert len(seen)>=15,seen
        season.select_option("fall")
        for _ in range(17):
            if field.get_attribute("data-scene")=="apples":break
            skip.tap()
        expect(field.locator(".pick-fruit")).to_have_count(4)
        skip.tap()
        for kind in range(5):
            field.locator(".meadow-tools button").first.tap()
            expect(field.locator(".picnic")).to_be_visible()
            expect(field).to_have_attribute("data-snack",str(kind))
            p.wait_for_timeout(450)
            scarves=field.locator(".dog-head .dog-winter-scarf")
            expect(scarves).to_have_count(2)
            for sample in range(4):
                assert scarves.evaluate_all("""es=>es.every(e=>{const r=e.getBoundingClientRect(),h=e.parentElement.getBoundingClientRect();return r.width>15&&r.height>3&&r.top<h.bottom+1&&getComputedStyle(e).visibility==='visible'&&+getComputedStyle(e).opacity>.9})"""),kind
                p.wait_for_timeout(115)
            if kind in (2,3,4):
                if kind==2:
                    field.evaluate("e=>e.getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=1720})")
                    p.wait_for_timeout(80)
                    assert field.evaluate("""e=>{const eyes=e.querySelector('.meadow-dog-snow .dog-eye').getBoundingClientRect();const bread=e.querySelector('.her-cup').getBoundingClientRect();return bread.top>eyes.bottom-1}"""),"Sandwich covers eyes"
                field.evaluate("""(e,t)=>{for(const a of e.getAnimations({subtree:true})){a.pause();a.currentTime=t}}""", [0,0,5050,5100,2100][kind])
                p.wait_for_timeout(80)
                if kind==2:
                    expect(field.locator(".howie")).to_have_attribute("data-action","berry")
                    expect(field.locator(".beg-paw")).to_have_count(2)
                    assert field.locator(".landed-fruit").evaluate("e=>+getComputedStyle(e).opacity>.9")
                    assert field.locator(".berry-splat").evaluate("e=>+getComputedStyle(e).opacity>.85")
                    field.evaluate("e=>e.getAnimations({subtree:true}).forEach(a=>a.currentTime=10100)")
                    p.wait_for_timeout(80)
                    assert field.locator(".landed-fruit").evaluate("e=>+getComputedStyle(e).opacity===0")
                    assert field.locator(".howie-puff").evaluate("e=>+getComputedStyle(e).opacity>.8")
                elif kind==3:
                    assert field.locator(".sip-wow").evaluate("e=>+getComputedStyle(e).opacity>.85")
                    assert field.locator(".meadow-dog-honey .cream-dot").evaluate("e=>+getComputedStyle(e).opacity>.8")
                    expect(field.locator(".howie")).to_have_attribute("data-action","berry")
                    field.evaluate("e=>e.getAnimations({subtree:true}).forEach(a=>a.currentTime=9600)")
                    p.wait_for_timeout(80)
                    assert field.locator(".wipe-tissue").evaluate("e=>+getComputedStyle(e).opacity>.8")
                    field.evaluate("e=>e.getAnimations({subtree:true}).forEach(a=>a.currentTime=12100)")
                    p.wait_for_timeout(80)
                    assert field.locator(".cream-dot").evaluate("e=>+getComputedStyle(e).opacity===0")
                    for ms in [8400,12400]:
                        field.evaluate(" (e,ms)=>e.getAnimations({subtree:true}).forEach(a=>a.currentTime=ms)",ms)
                        p.wait_for_timeout(80)
                        assert field.locator(".loose-berry").evaluate("e=>+getComputedStyle(e).opacity>.85")
                else:
                    expect(field.locator(".picnic")).to_contain_text("breve latte")
                    expect(field.locator(".snack-stage")).to_have_css("animation-duration","21s")
                field.evaluate("e=>e.getAnimations({subtree:true}).forEach(a=>a.play())")
            skip.tap()
        # Cycle to the second drink, skipping the four intervening snacks.
        for _ in range(4):
            field.locator(".meadow-tools button").first.tap()
            skip.tap()
        field.locator(".meadow-tools button").first.tap()
        expect(field.locator(".medicine-ball")).to_contain_text("Medicine Ball")
        expect(field.locator(".tea-tag")).to_be_visible()
        expect(field.locator(".her-cup")).to_have_count(0)
        for ms,selector in [(3700,".sneeze"),(11400,".thermometer")]:
            field.evaluate("(e,ms)=>e.getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=ms})",ms)
            p.wait_for_timeout(70)
            assert field.locator(selector).evaluate("el=>Number(getComputedStyle(el).opacity)>.9"),selector
        field.evaluate("e=>e.getAnimations({subtree:true}).forEach(a=>a.play())")
        print("PASS alternate Medicine Ball, sneeze and temperature check",width,flush=True)
        skip.tap()
        weather.select_option("rain")
        expect(field.locator(".meadow-dog-honey .dog-rig .rain-leaf")).to_be_visible()
        expect(field.locator(".dog-head .clear-hood")).to_have_count(2)
        expect(field.locator(".dog-rig svg.raincoat")).to_have_count(2)
        for _ in range(5):
            assert field.locator(".meadow-dog").evaluate_all("""dogs=>dogs.every(d=>{
              const rect=s=>d.querySelector(s).getBoundingClientRect(),b=rect('.park-body'),c=rect('.raincoat'),h=rect('.clear-hood')
              return Math.abs(b.left+b.right-c.left-c.right)<4&&c.bottom<=b.bottom+3&&h.bottom>c.top
            })""")
            p.wait_for_timeout(125)
        expect(field.locator(".paw-pool")).to_be_visible()
        expect(field.locator(".howie-coat")).to_have_attribute("data-rain","true")
        expect(field.locator(".rain-puddle")).to_be_visible()
        expect(field.locator(".rain-puddle .splash-hit")).to_have_count(13)
        expect(field.locator(".paw-pool .splash-hit")).to_have_count(11)
        for ms in [1510,2550,7050,18360]:
            field.evaluate("(e,ms)=>e.getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=ms})",ms)
            p.wait_for_timeout(70)
            assert field.evaluate("""e=>{
                const pool=e.querySelector('.rain-puddle').getBoundingClientRect()
                return [...e.querySelectorAll('.meadow-dog-snow .plush-foot')].every(foot=>{
                    const b=foot.getBoundingClientRect()
                    return b.bottom>=pool.top-1 && b.bottom<=pool.bottom+1 && b.x+b.width/2>pool.left && b.x+b.width/2<pool.right
                })
            }"""),("puddle contact",ms)
        field.evaluate("e=>e.getAnimations({subtree:true}).forEach(a=>a.play())")
        expect(field.locator(".fish-water")).to_have_css("overflow","hidden")
        for _ in range(8):
            skip.tap()
        expect(field).to_have_attribute("data-scene","rainhold")
        puppy=field.locator(".howie")
        expect(puppy).to_have_attribute("data-action","warm")
        for t,visible in [(2200,True),(5400,False),(10600,False),(12800,True)]:
            field.evaluate("(e,t)=>e.getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=t})",t)
            p.wait_for_timeout(60)
            assert puppy.evaluate("e=>+getComputedStyle(e).opacity>.8")==visible
        field.evaluate("e=>e.getAnimations({subtree:true}).forEach(a=>a.play())")
        print("PASS scoresheet, hug face, and raincoat lift and return",width,flush=True)
        expect(field.locator(".meadow-betta-jump .betta-fin")).to_have_count(1)
        weather.select_option("hail")
        expect(field.locator(".howie-coat")).to_have_attribute("data-outfit","christmas")
        weather.select_option("snow")
        expect(field).to_have_attribute("data-transfer","meet")
        p.wait_for_timeout(1300)
        skip.tap()
        expect(field).to_have_attribute("data-transfer","return")
        expect(field).to_have_attribute("data-scene","rest",timeout=4500)
        weather.select_option("clear")
        expect(field).to_have_attribute("data-transfer","meet")
        skip.tap()
        expect(field).to_have_attribute("data-transfer","return")
        expect(field).to_have_attribute("data-scene","rest",timeout=4500)
        weather.select_option("snow")
        expect(field).to_have_attribute("data-scene","handoff")
        shelf_x=field.locator(".betta-table").bounding_box()["x"]
        assert field.evaluate("e=>e.querySelector('.meadow-pond').getBoundingClientRect().right < e.querySelector('.betta-table').getBoundingClientRect().left")
        expect(field.locator(".cupped-fish .meadow-betta")).to_have_count(2,timeout=11000)
        for sample in range(6):
            assert field.evaluate("""e=>{
              const path=e.querySelector('.scoop-arm path'), a=e.querySelector('.meadow-dog-honey .dog-arm-left').getBoundingClientRect(), b=e.querySelector('.water-scoop').getBoundingClientRect()
              const point=t=>path.getPointAtLength(t).matrixTransform(path.getScreenCTM())
              const inside=(p,r)=>p.x>=r.left-2&&p.x<=r.right+2&&p.y>=r.top-2&&p.y<=r.bottom+2
              return inside(point(0),a)&&inside(point(path.getTotalLength()),b)
            }"""),sample
            p.wait_for_timeout(145)
        expect(field.locator(".winter-bowl .meadow-betta")).to_have_count(2)
        expect(field).to_have_attribute("data-transfer","place",timeout=6000)
        assert field.evaluate("""el=>el.querySelector('.betta-table').getBoundingClientRect().left>=el.querySelector('.meadow-bench').getBoundingClientRect().right-1""")
        expect(field).to_have_attribute("data-transfer","stroll")
        expect(field).to_have_attribute("data-transfer","look",timeout=6000)
        expect(field).not_to_have_attribute("data-scene","handoff")
        assert field.evaluate("""e=>Math.abs(e.querySelector('.betta-table').getBoundingClientRect().top-e.querySelector('.winter-bowl').getBoundingClientRect().bottom)<1""")
        expect(field.locator(".meadow-betta-jump,.meadow-fish")).to_have_count(0)
        expect(field.locator(".meadow-grass")).to_have_count(0)
        expect(field.locator(".rain-puddle")).not_to_be_visible()
        weather.select_option("clear")
        expect(field).to_have_attribute("data-transfer","tip",timeout=11000)
        expect(field.locator(".fish-water .meadow-betta")).to_have_count(2)
        expect(field.locator(".winter-bowl")).to_have_count(0,timeout=8500)
        expect(field).not_to_have_attribute("data-scene","handoff",timeout=8500)
        push=field.get_by_role("button",name="Plushie")
        push.tap()
        speech=field.locator(".toy-speech").first
        expect(speech).to_have_text("i love you.")
        expect(speech).to_have_css("animation-iteration-count","3")
        def pose(ms,selector):
            field.evaluate("""(field,ms)=>field.querySelectorAll('.meadow-dog').forEach(d=>d.getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=ms}))""",ms)
            p.wait_for_timeout(65)
            assert field.locator(selector).evaluate("el=>Number(getComputedStyle(el).opacity)>.8"),selector
        for ms in [2550,4750,6950]:
            pose(ms,".toy-speech:not(.toy-reply)")
        pose(7000,".whistling")
        assert field.evaluate("""e=>{
            const pond=e.querySelector('.meadow-pond').getBoundingClientRect()
            return [...e.querySelectorAll('.meadow-dog-honey .plush-foot')].every(foot=>{
                const box=foot.getBoundingClientRect()
                return box.bottom<=pond.top || box.right<=pond.left
            })
        }""")
        assert field.locator(".meadow-dog-honey .dog-face").evaluate("e=>getComputedStyle(e).opacity==='0'")
        pose(9200,".toy-tears")
        pose(12200,".cheek-kiss")
        pose(13500,".pat-paw")
        pose(14200,".pat-paw")
        assert field.locator(".pat-paw path").evaluate("e=>e.getBBox().width<30")
        pose(15200,".toy-reply")
        expect(field.locator(".toy-reply")).to_have_text("i love you.")
        field.evaluate("el=>el.getAnimations({subtree:true}).forEach(a=>a.play())")
        push.tap()
        expect(field.locator(".voice-toy")).to_have_count(0)
        print("PASS two-way betta handoff and three squeezes, tears and two kisses",width,flush=True)
        nap=field.get_by_role("checkbox",name="Nap Time")
        nap.check()
        expect(field.locator(".dreams i")).to_have_count(6)
        expect(field.locator(".quilt-pair image")).to_have_count(2)
        p.wait_for_timeout(550)
        field_box=field.bounding_box()
        quilts=field.locator(".quilt-pair").bounding_box()
        gap=field_box["y"]+field_box["height"]-quilts["y"]-quilts["height"]
        assert 0 <= gap <= 9 and quilts["width"] <= min(179,field_box["width"]*.47), (gap,quilts,field_box)
        expect(field.locator(".heated-bed")).to_be_visible()
        expect(skip).to_be_disabled()
        weather.select_option("clear")
        expect(field).to_have_attribute("data-scene","nap")
        weather.select_option("snow")
        nap.uncheck()
        expect(field.locator(".buddy-bag")).to_have_count(2)
        for i in range(17):
            expect(field.locator(".dog-flower")).to_have_count(0)
            assert abs(field.locator(".betta-table").bounding_box()["x"]-shelf_x)<1
            if field.get_attribute("data-scene")=="squish":
                expect(skip.locator("small")).to_have_text("Squishy Duck")
                p.wait_for_timeout(1100)
                assert field.evaluate("""e=>e.querySelector('.winter-bowl').getBoundingClientRect().left>e.querySelector('.meadow-dog-honey').getBoundingClientRect().right""")
            if field.get_attribute("data-scene")=="ice":
                check_star(field,p,width)
            if field.get_attribute("data-scene")=="build":
                p.wait_for_timeout(1200)
                assert field.evaluate("""e=>{
                    const center=s=>{const b=e.querySelector(s).getBoundingClientRect();return b.x+b.width/2}
                    return center('.meadow-dog-snow')<center('.meadow-snowman')&&center('.meadow-snowman')<center('.meadow-dog-honey')&&center('.meadow-dog-honey')<e.querySelector('.meadow-pond').getBoundingClientRect().left
                }""")
            if field.get_attribute("data-scene")=="camp":
                expect(field.locator(".mug-lift")).to_be_visible()
                expect(field.locator(".heated-bed")).to_be_visible()
            seen.add(field.get_attribute("data-scene"))
            skip.tap()
        assert {"ice","build","camp"}.issubset(seen),seen
        dog.tap()
        expect(field.locator(".howie-chew")).to_have_attribute("aria-label","Pig Ear")
        expect(dog).to_be_disabled()
        if width==390:
            expect(dog).to_be_enabled(timeout=18000)
            dog.tap()
            expect(field.locator(".howie-chew")).to_have_attribute("aria-label","Beef Jerky")
        print(f"PASS mobile meadow {width}px: {sorted(seen)}, all five snacks, rain, snow and touch targets",flush=True)
    finally:
        ctx.close()

def check_network_studio(page, width):
    subjects=page.get_by_role("navigation",name="Learning subjects")
    guide = page.locator(".study-guide-card")
    guide.get_by_text("Test yourself", exact=True).click()
    guide.get_by_text("See one answer", exact=True).click()
    expect(guide.locator("details details p")).to_be_visible()
    check_width(page, f"{width}px expanded study guide")
    subjects.get_by_role("button",name="Quantum Computing",exact=True).click()
    page.get_by_text("Experiment with a qubit",exact=True).click()
    expect(page.get_by_role("heading",name="Try a real-amplitude qubit")).to_be_visible()
    page.get_by_role("button",name="H gate",exact=True).click()
    expect(page.locator(".study-probabilities")).to_contain_text("50%")
    page.get_by_role("button",name="H gate",exact=True).click()
    expect(page.locator(".study-probabilities")).to_contain_text("100%")
    page.locator(".study-course summary").filter(has_text="Try a question").click()
    page.locator(".study-answers button").first.click()
    expect(page.locator(".study-feedback")).to_contain_text("Answer:")
    check_width(page,f"{width}px quantum course")
    subjects.get_by_role("button",name="Banking History",exact=True).click()
    page.get_by_text("Try a loan and repayment",exact=True).click()
    page.get_by_role("button",name="Issue $100 loan",exact=True).click()
    expect(page.locator(".study-ledger strong").first).to_have_text("$100")
    check_width(page,f"{width}px banking course")
    subjects.get_by_role("button",name="Networking",exact=True).click()
    lab = page.locator("ti-network")
    expect(lab.locator(".node")).to_have_count(7)
    def click(selector):
        lab.locator(selector).click()
    click("#blank")
    click('[data-add="0"]')
    click('[data-add="4"]')
    click("#wire")
    click('[data-id="1"]')
    click('[data-id="2"]')
    expect(lab.locator(".wires .hit")).to_have_count(1)
    lab.locator("#label").fill("Archive")
    click('[data-color="3"]')
    expect(lab.locator('[data-color="3"]')).to_have_attribute("aria-pressed","true")
    click("aside summary")
    expect(lab.locator("aside details p").first).to_be_visible()
    click("#block")
    click("#step")
    click("#step")
    expect(lab.locator(".log")).to_contain_text("Service stopped")
    click("#fix")
    click("#send")
    expect(lab.locator(".log")).to_contain_text("Delivered to Archive")
    if width == 1440:
        lab.locator(".board").scroll_into_view_if_needed()
        box = lab.locator(".board").bounding_box()
        lab.locator('[data-add="2"]').drag_to(lab.locator(".board"),target_position={"x":box["width"]*0.7,"y":box["height"]*0.3})
        expect(lab.locator(".node")).to_have_count(3)
        click("#undo")
        expect(lab.locator(".node")).to_have_count(2)
    click("#sample")
    expect(lab.locator(".node")).to_have_count(7)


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
                if TI:
                    check_star_desktop(browser,url)
                    for phone in (320,390): check_meadow_phone(browser,url,phone)
                for width in (320, 390, 768, 1440):
                    context = browser.new_context(viewport={"width": width, "height": 900},
                                                  reduced_motion="reduce", device_scale_factor=1)
                    # Deterministic, guest-only layout: no real calendar/account requests.
                    context.route("https://**/*", lambda route: route.abort())
                    page = context.new_page()
                    page.set_default_timeout(8000)
                    page.goto(url, wait_until="domcontentloaded")
                    page.locator("main[data-topic]").wait_for()
                    try:
                        navigate(page, "Feed" if TI else "Overview")
                        feed_edges = page.locator('main[data-topic] > :is(.navigation.compact-navigation,.page-content,.edition-summary,.renewal-banner)').evaluate_all("""els => els
                            .filter(el => el.getClientRects().length && el.offsetHeight)
                            .map(el => [el.className, el.getBoundingClientRect().left, el.getBoundingClientRect().width])""")
                        assert len(feed_edges) >= 2, feed_edges
                        for _, left, span in feed_edges:
                            assert abs(left - feed_edges[0][1]) < 2 and abs(span - feed_edges[0][2]) < 2, feed_edges
                            assert span >= width * 0.90 and left >= 0 and left + span <= width + 1, feed_edges
                            assert abs(left - (width - left - span)) < 2, feed_edges
                        print(f"PASS {width}px aligned feed {feed_edges}", flush=True)
                        check_nav_disclosure(page)
                        print(f"PASS {width}px intuitive navigation disclosure", flush=True)
                    except Exception as exc:
                        failures.append(f"{width}px navigation disclosure: {exc}")
                    try:
                        help_button=page.get_by_role("button",name=re.compile(r"^Help.*Updates"))
                        expect(help_button).to_be_visible()
                        help_button.click()
                        dialog=page.get_by_role("dialog",name="Help and feedback")
                        expect(dialog).to_be_visible()
                        dev_notes=dialog.get_by_role("region",name="Development Notes")
                        expect(dev_notes.get_by_role("heading",name="Feature freeze")).to_be_visible()
                        expect(dev_notes.locator("time")).to_have_text("December 22, 2026")
                        expect(dev_notes).to_contain_text("Daily editions, security updates, and essential fixes")
                        assert dialog.evaluate("el => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().width <= innerWidth - 16")
                        dialog.get_by_role("button",name="Close",exact=True).click()
                        expect(dialog).not_to_be_visible()
                        print(f"PASS {width}px public Help development notes",flush=True)
                    except Exception as exc:
                        failures.append(f"{width}px Help development notes: {exc}")
                        print(f"FAIL {failures[-1]}",flush=True)
                    for route in (TI_ROUTES if TI else CAM_ROUTES):
                        try:
                            navigate(page, route)
                            check_width(page, f"{width}px {route}")
                            # New readers start with learning aids hidden; an article override must stay local.
                            learning = page.locator(".article-learning-toggle:visible input[type=checkbox]")
                            if learning.count():
                                first_learning = learning.first
                                expect(first_learning).not_to_be_checked()
                                first_learning.check()
                                expect(first_learning).to_be_checked()
                                group = page.locator(".article-learning-sections:has(.article-learning-toggle input:checked)").first
                                expect(group.locator(":scope > div")).to_be_visible()
                                if learning.count() > 1:
                                    expect(learning.nth(1)).not_to_be_checked()
                                first_learning.uncheck()
                                expect(first_learning).not_to_be_checked()
                                check_width(page, f"{width}px article learning preference")
                            if TI and route == "Current Events":
                                pulse_nav=page.get_by_role("navigation",name="News and trends sections")
                                pulse_nav.get_by_role("button",name="Social Pulse",exact=True).click()
                                expect(page.get_by_role("heading",name="Social Pulse",exact=True)).to_be_visible()
                                page.get_by_role("button",name="Culture & entertainment",exact=True).click()
                                expect(page.get_by_role("button",name="Culture & entertainment",exact=True)).to_have_attribute("aria-pressed","true")
                                check_width(page,f"{width}px Social Pulse")
                                pulse_nav.get_by_role("button",name="Current Events",exact=True).click()
                                expect(page.get_by_role("heading",name="Current Events",exact=True)).to_be_visible()
                            if route in ("Climbing","Competition Climbing"):
                                local = page.locator(".shared-comp-filters").get_by_role("checkbox",name="Colorado only")
                                expect(local).not_to_be_checked()
                                local.check()
                                expect(local).to_be_checked()
                                check_width(page, f"{width}px Colorado calendar")
                                local.uncheck()
                                news = page.get_by_role("navigation",name="Climbing news filters")
                                # Exercise the actual navigation with remote website favicons blocked.
                                regions = page.locator(".climb-news-nav, .climb-resource-nav")
                                for region in regions.all():
                                    assert region.evaluate("""nav => {
                                        const bounds=nav.getBoundingClientRect();
                                        const items=[...nav.children].map(el=>{
                                            const r=el.getBoundingClientRect(), icon=el.querySelector('.climb-nav-icon,.climb-logo-slot'), label=el.querySelector('.climb-nav-label');
                                            const i=icon.getBoundingClientRect(), l=label.getBoundingClientRect();
                                            return {r,i,l,font:getComputedStyle(label).fontSize,overflow:el.scrollWidth>el.clientWidth+1};
                                        });
                                        return items.every(({r,i,l,font,overflow})=>
                                            r.left>=bounds.left-1 && r.right<=bounds.right+1 && r.height>=44 && !overflow &&
                                            i.width===18 && i.height===18 && Math.abs(i.top+i.height/2-l.top-l.height/2)<2 &&
                                            font===items[0].font && items.every(b=>Math.abs(b.r.top-r.top)>1 || Math.abs(b.r.height-r.height)<2));
                                    }"""), f"{width}px climbing tab alignment"
                                if not TI:
                                    source=page.get_by_role("navigation",name="Climbing community and media sources")
                                    expect(source.get_by_role("link")).to_have_count(7)
                                    expect(source.locator(".climb-logo-slot>svg")).to_have_count(7)
                                expect(news.get_by_role("button",name="Front Range events",exact=True)).to_have_count(0)
                                focus = news.get_by_role("button",name="Competition highlights",exact=True)
                                if focus.count():
                                    focus.click()
                                    expect(focus).to_have_attribute("aria-pressed","true")
                                    check_width(page, f"{width}px competition highlights")
                                    mixed = news.get_by_role("button",name="Outdoor & comps",exact=True)
                                    if mixed.count():
                                        mixed.click()
                                        expect(mixed).to_have_attribute("aria-pressed","true")
                                print(f"PASS {width}px Colorado only and climbing news filters",flush=True)
                            if route == "Streaming":
                                check_streaming(page, width)
                            if route == "Weather":
                                check_weather(page, width)
                            if TI:
                                expect(page.locator(".ti-block-well")).to_have_count(0)
                                if route == "Entertainment":
                                    check_entertainment(page, width)
                                if route == "Learning":
                                    check_network_studio(page, width)
                                if route == "Piano":
                                    check_piano(page, width)
                                if route == "Church":
                                    check_church(page, width)
                            if route == "Technical Overview":
                                check_engineering_flow(page, width)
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
                for width in (390, 1440):
                    try:
                        check_private_travel(browser, url, width)
                        print(f"PASS {width}px private travel layout and encrypted vault", flush=True)
                    except Exception as exc:
                        failures.append(f"{width}px private travel: {exc}")
                        print(f"FAIL {failures[-1]}", flush=True)
                if TI:
                    for width in (390, 1440):
                        try:
                            check_art_wallpaper(browser, url, width)
                            print(f"PASS {width}px artist presets and saved artwork wallpapers", flush=True)
                        except Exception as exc:
                            import traceback
                            failures.append(f"{width}px art wallpaper: {exc}\n{traceback.format_exc()}")
                            print(f"FAIL {failures[-1]}", flush=True)
                    for width in (390, 1440):
                        try:
                            check_private_diary(browser, url, width)
                            print(f"PASS {width}px encrypted journal lifecycle", flush=True)
                        except Exception as exc:
                            import traceback
                            failures.append(f"{width}px encrypted diary: {exc}\n{traceback.format_exc()}")
                            print(f"FAIL {failures[-1]}", flush=True)
                if TI:
                    try:
                        from toolbelt_browser import check_toolbelt
                        check_toolbelt(browser,url,check_width)
                    except Exception as exc:
                        import traceback
                        failures.append(f"Toolbelt: {exc}\n{traceback.format_exc()}")
                        print(f"FAIL {failures[-1]}",flush=True)
                    try:
                        check_sermon_players(browser,url)
                        print("PASS embedded sermon playback, approved frame origins, and concurrent notes",flush=True)
                    except Exception as exc:
                        failures.append(f"Sermon player: {exc}")
                        print(f"FAIL {failures[-1]}",flush=True)
                    try:
                        check_private_sermon_notes(browser,url)
                        print("PASS private sermon notes, persistence, and Discord copy",flush=True)
                    except Exception as exc:
                        failures.append(f"Private sermon notebook: {exc}")
                        print(f"FAIL {failures[-1]}",flush=True)
                try:
                    check_auth_navigation(browser, url)
                    print("PASS mobile touch PKCE authorization-code redirect", flush=True)
                    check_auth_navigation(browser, url, 1440)
                    print("PASS desktop PKCE authorization-code redirect", flush=True)
                    for landing_width in (390, 1440):
                        check_auth_navigation(browser, url, landing_width, masthead=True)
                        print(f"PASS {landing_width}px masthead sign-in landing and scrolling", flush=True)
                except Exception as exc:
                    import traceback
                    failures.append(f"PKCE browser flow: {exc}\n{traceback.format_exc()}")
                    print(f"FAIL {failures[-1]}", flush=True)
                try:
                    check_listening_player(browser, url)
                    print("PASS mobile current rotation player, CSP, and retry", flush=True)
                except Exception as exc:
                    failures.append(f"Listening player: {exc}")
                    print(f"FAIL {failures[-1]}", flush=True)
                try:
                    check_job_application(browser, url)
                    print("PASS mobile saved job application editing and account persistence", flush=True)
                except Exception as exc:
                    failures.append(f"Job application tracker: {exc}")
                    print(f"FAIL {failures[-1]}", flush=True)
                for width in (390,1440):
                    try:
                        from recipe_browser import check_shared_recipes
                        check_shared_recipes(browser,url,width,"ti" if TI else "solafliy",navigate,check_width)
                    except Exception as exc:
                        import traceback
                        failures.append(f"{width}px recipes and learning: {exc}\n{traceback.format_exc()}")
                        print(f"FAIL {failures[-1]}",flush=True)
                browser.close()
                if failures:
                    raise AssertionError("\n".join(failures))


if __name__ == "__main__":
    main()

