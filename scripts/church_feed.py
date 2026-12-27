"""Refresh only publicly displayed Journey episode metadata and scripture references.

No accounts, note answers, full sermon notes, Bible text, or user data are collected.
Only blank positions and brief, word-limited neighbouring cues are published.
Use an isolated browser for the publicly rendered Church Center site, and Journey's
official episode player, YouTube channel feed, and playlist for recordings. Keep the last good records.
"""
from datetime import datetime
from zoneinfo import ZoneInfo
import json
from pathlib import Path
import re
from urllib.parse import urljoin, urlsplit, parse_qs
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public/data/church.json"
CHURCH = "https://journeycolorado.churchcenter.com"
ARCHIVE = CHURCH + "/channels/27740"
CHANNEL = "UCTAOcnKC2zEZX-wq67DmEQQ"
PLAYLIST = "PLMX0k6phwK88RJFA912QEa7SUpymUMz1U"
YT = "https://www.youtube.com"
DATE_PATTERN = r"(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}"
BOOKS = {
    "Genesis":"GEN","Exodus":"EXO","Leviticus":"LEV","Numbers":"NUM","Deuteronomy":"DEU","Joshua":"JOS","Judges":"JDG","Ruth":"RUT",
    "1 Samuel":"1SA","2 Samuel":"2SA","1 Kings":"1KI","2 Kings":"2KI","1 Chronicles":"1CH","2 Chronicles":"2CH","Ezra":"EZR","Nehemiah":"NEH","Esther":"EST","Job":"JOB","Psalms":"PSA","Psalm":"PSA","Proverbs":"PRO","Ecclesiastes":"ECC","Song of Songs":"SNG","Song of Solomon":"SNG","Isaiah":"ISA","Jeremiah":"JER","Lamentations":"LAM","Ezekiel":"EZK","Daniel":"DAN","Hosea":"HOS","Joel":"JOL","Amos":"AMO","Obadiah":"OBA","Jonah":"JON","Micah":"MIC","Nahum":"NAM","Habakkuk":"HAB","Zephaniah":"ZEP","Haggai":"HAG","Zechariah":"ZEC","Malachi":"MAL",
    "Matthew":"MAT","Mark":"MRK","Luke":"LUK","John":"JHN","Acts":"ACT","Romans":"ROM","1 Corinthians":"1CO","2 Corinthians":"2CO","Galatians":"GAL","Ephesians":"EPH","Philippians":"PHP","Colossians":"COL","1 Thessalonians":"1TH","2 Thessalonians":"2TH","1 Timothy":"1TI","2 Timothy":"2TI","Titus":"TIT","Philemon":"PHM","Hebrews":"HEB","James":"JAS","1 Peter":"1PE","2 Peter":"2PE","1 John":"1JN","2 John":"2JN","3 John":"3JN","Jude":"JUD","Revelation":"REV"
}
BOOK_PATTERN = "|".join(re.escape(book) for book in sorted(BOOKS,key=len,reverse=True))
REF = re.compile(r"\b("+BOOK_PATTERN+r")\s+(\d{1,3}):(\d{1,3})(?:\s*[-–—]\s*(\d{1,3})(?!\d|:))?\b",re.I)
BOOK_LOOKUP = {book.casefold():(book,code) for book,code in BOOKS.items()}


def clean(value):
    return re.sub(r"\s+"," ",value).replace("\u2014"," - ").strip()


def episode_ids(links):
    ids = []
    for href in links:
        parts = urlsplit(urljoin(CHURCH,href))
        match = re.fullmatch(r"/episodes/(\d+)(?:/notes)?/?",parts.path)
        if parts.scheme=="https" and parts.netloc==urlsplit(CHURCH).netloc and match and match[1] not in ids:
            ids.append(match[1])
    return ids


def references(text):
    results = {}
    for match in REF.finditer(text):
        book,chapter,start,end = match.groups()
        book,code = BOOK_LOOKUP[book.casefold()]
        if int(chapter)<1 or int(start)<1 or (end and int(end)<int(start)):
            continue
        label = f"{book} {chapter}:{start}" + (f"-{end}" if end else "")
        code = f"{code}.{chapter}.{start}" + (f"-{end}" if end else "")
        results.setdefault(code,{"reference":label,"code":code})
    return list(results.values())[:16]


def parse_notes(episode_id, page_title, body):
    # The rendered page displays the title/date/speaker above its public Notes heading.
    match = re.search(r"(?m)^\s*Notes\s*$",body)
    if not match:
        return None
    header,notes = body[:match.start()],body[match.end():]
    stamp = re.search(DATE_PATTERN,header)
    if not stamp:
        return None
    try:
        day = datetime.strptime(clean(stamp[0]),"%B %d, %Y").date().isoformat()
    except ValueError:
        return None
    title = clean(re.sub(r"\s*[-–—|]\s*Journey Church Colorado\s*$","",page_title,flags=re.I))
    if not title or title.lower() in ("journey church colorado","church center") or len(title)>160:
        return None
    after = header[stamp.end():]
    speaker_match = re.match(r"\s*•\s*([^•\n]{1,80})",after)
    speaker = clean(speaker_match[1]) if speaker_match else ""
    # A message-specific title appears as a short Part heading in the notes.
    note_title = ""
    for line in notes.splitlines()[:18]:
        candidate = re.fullmatch(r"\s*Part \d+\s*[-–—:]\s*(.{1,90})\s*",line,re.I)
        if candidate and clean(candidate[1]).casefold() not in title.casefold():
            note_title=clean(candidate[1])
            break
    return {"id":episode_id,"date":day,"title":title,"noteTitle":note_title,"speaker":speaker,"scriptures":references(notes)}


def prompt_cues(fields):
    """Retain blank order with no more than 18 source-context words per episode."""
    budget=18
    result=[]
    fields=fields[:100]
    for i,field in enumerate(fields):
        before=re.findall(r"[\w’'-]+",clean(field.get("before","")))[-2:]
        after=re.findall(r"[\w’'-]+",clean(field.get("after","")))[:2]
        # Short neighbouring fragments only, not the entire fill-in sentence.
        quota=min(4,budget,max(1,budget//(len(fields)-i)))
        left_count=min(len(before),max(1,quota-1) if after else quota,quota)
        right_count=min(len(after),quota-left_count)
        left_count=min(len(before),quota-right_count)
        left=before[-left_count:] if left_count else []
        right=after[:right_count]
        budget-=len(left)+len(right)
        cue=("… "+" ".join(left)+" " if left else "")+"____"+(" "+" ".join(right)+" …" if right else "")
        result.append({"id":f"blank-{i+1}","cue":cue})
    return result


def public_blank_fields(page):
    """Read fields after the Notes heading, including disabled fill-ins, without values."""
    return page.evaluate("""() => {
      const heading=[...document.querySelectorAll('h1,h2,h3,h4,[role=heading]')].find(el=>el.textContent.trim()==='Notes');
      if(!heading)return [];
      const fields=[...document.querySelectorAll('input:not([type]),input[type=text],input[type=search],textarea')]
        .filter(el=>heading.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING)
        .filter(el=>el.getClientRects().length&&el.type!=='search'&&!/email|phone|password|search|login|sign in/i.test((el.name||'')+' '+(el.getAttribute('aria-label')||'')));
      return fields.slice(0,100).map(el=>{
        let block=el.closest('p,li');
        if(!block){block=el.parentElement;while(block.parentElement&&block.textContent.trim().length<5&&block.parentElement.textContent.length<350)block=block.parentElement;}
        if(!block||block.textContent.length>350)return {before:'',after:''};
        const left=document.createRange(),right=document.createRange();
        left.selectNodeContents(block);left.setEndBefore(el);right.selectNodeContents(block);right.setStartAfter(el);
        return {before:left.toString().slice(-80),after:right.toString().slice(0,80)};
      });
    }""")



def norm(value):
    return " ".join(re.findall(r"[a-z0-9]+",value.casefold()))


def message_key(title):
    return norm(re.sub(r"\bpart\s+\d+\b","",title,flags=re.I))


def match_recording(sermon, videos):
    """Require the exact service date and title/part, from an official listing."""
    matches = []
    for video in videos:
        title = video.get("title","")
        stamp = re.search(DATE_PATTERN,title)
        if not stamp:
            continue
        try:
            video_date = datetime.strptime(clean(stamp[0]),"%B %d, %Y").date().isoformat()
        except ValueError:
            continue
        if video_date != sermon["date"]:
            continue
        k = message_key(sermon["title"])
        part = re.search(r"\bpart\s+(\d+)\b",sermon["title"],re.I)
        matching_part = not part or bool(re.search(r"\bpart\s+"+part[1]+r"\b",title,re.I))
        same_message = len(k)>=4 and k in norm(title) and matching_part
        specific = bool(sermon.get("noteTitle") and len(norm(sermon["noteTitle"]))>=5 and norm(sermon["noteTitle"]) in norm(title))
        if (same_message or specific) and re.fullmatch(r"[\w-]{11}",video.get("id",""),re.ASCII):
            matches.append(video["id"])
    unique = set(matches)
    return next(iter(unique)) if len(unique)==1 else None


def player_from_iframes(links, live=False):
    """Use only documented public player IDs from the exact publisher episode."""
    found=set()
    for href in links:
        try:
            parts=urlsplit(href)
        except (ValueError,TypeError):
            continue
        if parts.scheme!="https" or parts.username or parts.password:
            continue
        if not live and parts.netloc in ("www.youtube.com","youtube.com","www.youtube-nocookie.com","youtube-nocookie.com"):
            match=re.fullmatch(r"/embed/([A-Za-z0-9_-]{11})/?",parts.path)
            if match:
                found.add(match[1])
        elif live and parts.netloc=="control.resi.io" and parts.path=="/webplayer/video.html":
            player_id=parse_qs(parts.query).get("id",[""])[0]
            if re.fullmatch(r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}",player_id):
                found.add(player_id)
    if len(found)!=1:
        return {}
    player_id=next(iter(found))
    return {"livePlayerId":player_id} if live else {"videoId":player_id,"videoSource":"church-center"}


def exact_episode(url, episode_id):
    parts=urlsplit(url)
    return parts.scheme=="https" and parts.netloc==urlsplit(CHURCH).netloc and parts.path==f"/episodes/{episode_id}"


def collect_episode_player(page,episode_id):
    """Open the public episode's own Play video or Join the livestream control."""
    page.goto(f"{CHURCH}/episodes/{episode_id}",wait_until="domcontentloaded",timeout=25000)
    play=page.get_by_role("button",name="Play video",exact=True)
    live=page.get_by_role("link",name="Join the livestream",exact=True)
    play.or_(live).first.wait_for(timeout=9000)
    if not exact_episode(page.url,episode_id):
        return {}
    is_live=not play.is_visible() and live.is_visible()
    time_id=None
    if is_live:
        target=urljoin(CHURCH,live.get_attribute("href") or "")
        if not exact_episode(target,episode_id):
            return {}
        time_id=parse_qs(urlsplit(target).query).get("episode_time_id",[""])[0]
        if not re.fullmatch(r"[0-9]+",time_id):
            return {}
        live.click(timeout=5000)
    else:
        play.click(timeout=5000)
    selector='iframe[src*="control.resi.io/webplayer/video.html"]' if is_live else 'iframe[src*="youtube.com/embed/"], iframe[src*="youtube-nocookie.com/embed/"]'
    page.locator(selector).first.wait_for(timeout=9000)
    if not exact_episode(page.url,episode_id):
        return {}
    links=page.locator(selector).evaluate_all("(els)=>els.map(el=>el.src)")
    result=player_from_iframes(links,is_live)
    if is_live and result:
        result["liveEpisodeTimeId"]=time_id
    return result


def parse_atom(payload):
    ns={"a":"http://www.w3.org/2005/Atom","yt":"http://www.youtube.com/xml/schemas/2015"}
    root=ET.fromstring(payload)
    return [{"id":entry.findtext("yt:videoId","",ns),"title":entry.findtext("a:title","",ns)} for entry in root.findall("a:entry",ns) if entry.findtext("yt:channelId","",ns)==CHANNEL]


def official_video_feed():
    result=[]
    for query in ("channel_id="+CHANNEL,"playlist_id="+PLAYLIST):
        try:
            request=Request(YT+"/feeds/videos.xml?"+query,headers={"User-Agent":"TiTimes public sermon index/1.0"})
            with urlopen(request,timeout=15) as response:
                if urlsplit(response.url).hostname not in ("www.youtube.com","youtube.com"):
                    continue
                result.extend(parse_atom(response.read(2_000_000)))
        except Exception as exc:
            print("Official YouTube feed unavailable:",type(exc).__name__)
    return result


def merge(existing, discovered, videos):
    records = {entry["id"]:entry for entry in existing}
    for entry in discovered:
        old=records.get(entry["id"],{})
        # An incomplete render should not discard known metadata.
        records[entry["id"]]={**old,**{k:v for k,v in entry.items() if v}}
    for sermon in records.values():
        video=match_recording(sermon,videos)
        if video and sermon.get("videoSource")!="church-center":
            sermon["videoId"]=video
            sermon["videoSource"]="official-youtube-listing"
    return sorted(records.values(),key=lambda s:(s["date"],int(s["id"])),reverse=True)[:12]


LOCATIONS = "https://journeycolorado.com/locations/"


def parse_service_notices(body, today):
    """Accept only explicitly dated online-only announcements with published times."""
    notices = []
    for match in re.finditer(r"\bNo In-Person Services\b\s*(?:Sunday,\s*)?("+DATE_PATTERN+r")", body, re.I):
        try:
            service_date = datetime.strptime(clean(match[1]), "%B %d, %Y").date().isoformat()
        except ValueError:
            continue
        if service_date < today:
            continue
        block = body[match.end():match.end()+850]
        stream = re.search(r"\bWatch online at\s+([^\n.!?]{1,160})", block, re.I)
        if not stream:
            continue
        times = {}
        for t in re.finditer(r"\b(1[0-2]|[1-9]):([0-5]\d)\s*([ap]m)\b", stream[1], re.I):
            h, m, ap = int(t[1]), int(t[2]), t[3].upper()
            minute = h % 12 * 60 + m + (720 if ap == "PM" else 0)
            times[minute] = {"label":f"{h}:{m:02d} {ap}", "minute":minute}
        if not times:
            continue
        notice = {"date":service_date,"mode":"online-only","times":[times[k] for k in sorted(times)],"source":LOCATIONS,"verifiedOn":today}
        resume = re.search(r"\b(?:in-person services will resume|in-person services resume)\s+(?:Sunday,\s*)?("+DATE_PATTERN+r")", block, re.I)
        if resume:
            try:
                day = datetime.strptime(clean(resume[1]), "%B %d, %Y").date().isoformat()
                if day > service_date:
                    notice["resume"] = day
            except ValueError:
                pass
        notices.append(notice)
    return notices


def retain_service_notices(previous, observed, today):
    by_date = {n["date"]:n for n in previous if n.get("date","") >= today and n.get("source")==LOCATIONS}
    for notice in observed:
        old = by_date.get(notice["date"],{})
        # Avoid publishing a new feed every day if the confirmed schedule is unchanged.
        same = {k:v for k,v in old.items() if k!="verifiedOn"} == {k:v for k,v in notice.items() if k!="verifiedOn"}
        by_date[notice["date"]] = old if same else notice
    return sorted(by_date.values(), key=lambda n:n["date"])


def collect():
    from playwright.sync_api import sync_playwright
    videos=official_video_feed()
    discovered=[]
    observed_notices=[]
    today=datetime.now(ZoneInfo('America/Denver')).date().isoformat()
    previous=json.loads(DATA.read_text(encoding="utf-8"))
    seed=previous['sermons']
    with sync_playwright() as playwright:
        import shutil
        chrome=shutil.which("google-chrome") or shutil.which("google-chrome-stable")
        browser=playwright.chromium.launch(headless=True,executable_path=chrome)
        context=browser.new_context(locale="en-US",timezone_id="America/Denver",service_workers="block")
        context.route("**/*",lambda route:route.abort() if route.request.resource_type in ("image","media","font") else route.continue_())
        page=context.new_page()
        page.set_default_timeout(15000)
        # Notices are checked before sermons, including during the week.
        try:
            page.goto(LOCATIONS,wait_until="domcontentloaded",timeout=25000)
            if urlsplit(page.url).hostname in ("journeycolorado.com","www.journeycolorado.com"):
                observed_notices=parse_service_notices(page.locator("body").inner_text(),today)
        except Exception as exc:
            print("Journey service announcement unavailable:",type(exc).__name__)
        # Public archive includes current service notes before the recording is published.
        try:
            page.goto(ARCHIVE,wait_until="domcontentloaded",timeout=25000)
            page.locator('a[href*="/episodes/"]').first.wait_for()
            ids=episode_ids(page.locator("a[href]").evaluate_all("(links) => links.map(a => a.href)"))
        except Exception as exc:
            ids=[]
            print("Church Center archive unavailable:",type(exc).__name__)
        for episode_id in list(dict.fromkeys(ids[:7]+[s["id"] for s in seed[:2]])):
            try:
                page.goto(f"{CHURCH}/episodes/{episode_id}/notes?return_to_episode=true",wait_until="domcontentloaded",timeout=25000)
                page.get_by_role("heading",name="Notes",exact=True).first.wait_for()
                if urlsplit(page.url).hostname!=urlsplit(CHURCH).hostname:
                    continue
                parsed=parse_notes(episode_id,page.title(),page.locator("body").inner_text())
                if parsed:
                    parsed["prompts"]=prompt_cues(public_blank_fields(page))
                    discovered.append(parsed)
            except Exception as exc:
                print("Episode",episode_id,"unavailable:",type(exc).__name__)
        # The original episode page provides a more precise association than
        # publication dates. Discover its public iframe without downloading video.
        known={item["id"]:item for item in seed}
        fresh={item["id"]:item for item in discovered}
        for episode_id in list(dict.fromkeys(ids[:7]+[s["id"] for s in seed[:2]])):
            prior_episode=known.get(episode_id,{})
            if prior_episode.get("videoSource")=="church-center" and prior_episode.get("videoId"):
                continue
            if episode_id not in fresh and episode_id not in known:
                continue
            try:
                player=collect_episode_player(page,episode_id)
                if player:
                    if episode_id in fresh:
                        fresh[episode_id].update(player)
                    else:
                        discovered.append({**prior_episode,**player})
            except Exception as exc:
                print("Episode player",episode_id,"not yet exposed:",type(exc).__name__)
        # The church embeds this playlist on its official messages page. Use the
        # rendered public listing if RSS is unavailable or has not indexed a sermon.
        try:
            page.goto(YT+"/playlist?list="+PLAYLIST,wait_until="domcontentloaded",timeout=25000)
            page.locator("ytd-playlist-video-renderer a#video-title").first.wait_for(timeout=12000)
            links=page.locator("ytd-playlist-video-renderer a#video-title").evaluate_all(
                "(links) => links.slice(0,30).map(a => ({href:a.href,title:a.getAttribute('title') || a.textContent}))")
            for link in links:
                parsed=urlsplit(link["href"])
                if parsed.hostname in ("www.youtube.com","youtube.com"):
                    videos.append({"id":parse_qs(parsed.query).get("v",[""])[0],"title":link["title"].strip()})
        except Exception as exc:
            print("Official messages playlist unavailable:",type(exc).__name__)
        browser.close()
    return previous,discovered,videos,retain_service_notices(previous.get('serviceNotices',[]),observed_notices,today)


def main():
    previous,discovered,videos,notices=collect()
    updated=merge(previous["sermons"],discovered,videos)
    payload={**previous,"sermons":updated,"serviceNotices":notices}
    if payload != previous:
        DATA.write_text(json.dumps(payload,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    print(f"Public Journey notes: {len(discovered)} refreshed, {len(updated)} retained, {sum(bool(s.get('videoId')) for s in updated)} verified recordings.")
    if not discovered:
        print("::warning::No public Journey notes could be refreshed. Preserved the last successful result.")


if __name__ == "__main__":
    main()
