"""Refresh only publicly displayed Journey episode metadata and scripture references.

No accounts, note answers, full sermon notes, Bible text, or user data are collected.
Only blank positions and brief, word-limited neighbouring cues are published.
Use an isolated browser for the publicly rendered Church Center site, and Journey's
official YouTube channel feed/playlist for recordings. Keep the last good records.
"""
from datetime import datetime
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
        if video:
            sermon["videoId"]=video
    return sorted(records.values(),key=lambda s:(s["date"],int(s["id"])),reverse=True)[:12]


def collect():
    from playwright.sync_api import sync_playwright
    videos=official_video_feed()
    discovered=[]
    seed=json.loads(DATA.read_text(encoding="utf-8"))["sermons"]
    with sync_playwright() as playwright:
        import shutil
        chrome=shutil.which("google-chrome") or shutil.which("google-chrome-stable")
        browser=playwright.chromium.launch(headless=True,executable_path=chrome)
        context=browser.new_context(locale="en-US",timezone_id="America/Denver",service_workers="block")
        context.route("**/*",lambda route:route.abort() if route.request.resource_type in ("image","media","font") else route.continue_())
        page=context.new_page()
        page.set_default_timeout(15000)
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
    return seed,discovered,videos


def main():
    old,discovered,videos=collect()
    updated=merge(old,discovered,videos)
    if updated != old:
        DATA.write_text(json.dumps({"sermons":updated},indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    print(f"Public Journey notes: {len(discovered)} refreshed, {len(updated)} retained, {sum(bool(s.get('videoId')) for s in updated)} verified recordings.")
    if not discovered:
        print("::warning::No public Journey notes could be refreshed. Preserved the last successful result.")


if __name__ == "__main__":
    main()
