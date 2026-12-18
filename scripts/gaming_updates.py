"""Collect a bounded, dedicated Ti Times game digest without displacing film news."""
from concurrent.futures import ThreadPoolExecutor
import datetime as dt
import email.utils
import html
import json
import re
from pathlib import Path
from urllib.parse import urlencode, urlsplit, urlunsplit, parse_qsl
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
WATCHLIST = json.loads((ROOT / "src/gameWatchlist.json").read_text())
BY_NAME = {g["name"]: g for g in WATCHLIST}
DATA = ROOT / "public/data/gaming.json"
REVIEWED = ROOT / "scripts/gaming_reviewed.json"
TRACKING = {"utm_source","utm_medium","utm_campaign","utm_content","utm_term","fbclid","gclid"}
NEWS = re.compile(r"\b(?:patch|hotfix|update|releas\w*|launch\w*|announc\w*|trailer|gameplay|event|season|dlc|expansion|premiere|reveal\w*|roadmap|developer|new|introduc\w*|available|replay|score|remake|arriv\w*)\b", re.I)
LOW_VALUE = re.compile(r"\b(?:rumou?r(?:s|ed)?|leaks?|leaked|speculation|how to|walkthrough|cheat codes?|discount codes?|best deals?|fan theory)\b", re.I)


def clean(value):
    return " ".join(html.unescape(re.sub(r"<[^>]+>|\[/?(?:h[1-6]|b|i|u|list|\*|url(?:=[^\]]+)?|img|quote)[^\]]*\]"," ",str(value or ""),flags=re.I)).split())


def canonical(value):
    try:
        p=urlsplit(value)
        if p.scheme!="https" or not p.hostname or p.username or p.password:return ""
        return urlunsplit((p.scheme,p.netloc.lower(),p.path.rstrip("/"),urlencode([(k,v) for k,v in parse_qsl(p.query,keep_blank_values=True) if k.lower() not in TRACKING]),""))
    except (TypeError,ValueError):return ""


def stamp(raw):
    try: value=dt.datetime.fromisoformat(str(raw).replace("Z","+00:00"))
    except (ValueError,TypeError):
        try:value=email.utils.parsedate_to_datetime(raw)
        except (ValueError,TypeError,OverflowError):return None
    if not value:return None
    return value if value.tzinfo else value.replace(tzinfo=dt.timezone.utc)


def excerpt(row):
    value=clean(row.get("summary") or row.get("description"))
    title=clean(row.get("title"))
    if title and value.casefold().startswith(title.casefold()):value=value[len(title):].lstrip(" :.-")
    from article_quality import excerpt as source_excerpt
    return source_excerpt(row,value)


def selection(fresh, previous=(), now=None, per_game=6):
    now=now or dt.datetime.now(dt.timezone.utc)
    by_url={}
    for row in [*previous,*fresh]:
        if not isinstance(row,dict):continue
        game=row.get("game");config=BY_NAME.get(game);url=canonical(row.get("url"));when=stamp(row.get("published"));title=clean(row.get("title"))
        if not config or not url or not when or when>now+dt.timedelta(days=1) or not title:continue
        official=row.get("official") is True
        if not official and (not re.search(config["pattern"],title,re.I) or not NEWS.search(title) or LOW_VALUE.search(title)):continue
        item={"game":game,"title":title,"url":url,"published":when.date().isoformat(),"source":clean(row.get("source")) or "Publisher","official":official}
        short=excerpt(row)
        if short:item["summary"]=short
        old=by_url.get(url)
        if old and (old["official"] and not official or old.get("summary") and not short):continue
        by_url[url]=item
    by_game={g["name"]:[] for g in WATCHLIST}
    seen=set()
    for item in sorted(by_url.values(),key=lambda x:(bool(x.get("summary")),x["official"],x["published"]),reverse=True):
        # Same-day syndicated titles and official/SteamDB announcements compete for one slot.
        title=re.sub(BY_NAME[item["game"]]["pattern"],"",item["title"],flags=re.I)
        key=(item["game"],re.sub(r"\W+"," ",title.casefold()).strip())
        if key in seen:continue
        seen.add(key);by_game[item["game"]].append(item)
    selected=[]
    for rows in by_game.values():
        rows.sort(key=lambda a:(bool(a.get("summary")),a["published"]),reverse=True)
        recent=[a for a in rows if now-stamp(a["published"])<=dt.timedelta(days=90)]
        # Older official updates remain visibly dated if a franchise is quiet.
        selected.extend(recent[:per_game] if recent else [a for a in rows if a["official"]][:2])
    return sorted(selected,key=lambda a:a["published"],reverse=True)


def read_url(url):
    req=Request(url,headers={"User-Agent":"TiTimes/1.0 (public news digest)"})
    with urlopen(req,timeout=14) as response:
        data=response.read(3_000_001)
    if len(data)>3_000_000:raise ValueError("feed too large")
    return data


def parse_google(config,data):
    output=[]
    for node in ET.fromstring(data).findall("./channel/item")[:35]:
        title=clean(node.findtext("title"))
        source=clean(node.findtext("source"))
        suffix=" - "+source
        if source and title.endswith(suffix):title=title[:-len(suffix)].strip()
        output.append({"game":config["name"],"title":title,"source":source,"url":node.findtext("link"),"published":node.findtext("pubDate")})
    return output


def parse_steam(config,data):
    output=[]
    for item in json.loads(data).get("appnews",{}).get("newsitems",[])[:20]:
        if item.get("feedname")!="steam_community_announcements":continue
        try:published=dt.datetime.fromtimestamp(item["date"],dt.timezone.utc).date().isoformat()
        except (KeyError,ValueError,TypeError,OverflowError):continue
        output.append({"game":config["name"],"title":item.get("title"),"source":"Steam · Official announcements","url":item.get("url"),"published":published,"description":item.get("contents"),"official":True})
    return output


def collect_game(config):
    rows=[]
    try:
        query=config["query"]+" (update OR patch OR announcement OR release OR event OR trailer OR DLC OR expansion) when:90d"
        rows.extend(parse_google(config,read_url("https://news.google.com/rss/search?"+urlencode({"q":query,"hl":"en-US","gl":"US","ceid":"US:en"}))))
    except Exception as error:print(config["name"],"search unavailable:",type(error).__name__)
    if config.get("steamApp"):
        try:
            url="https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?"+urlencode({"appid":config["steamApp"],"count":20,"maxlength":0,"feeds":"steam_community_announcements"})
            rows.extend(parse_steam(config,read_url(url)))
        except Exception as error:print(config["name"],"Steam unavailable:",type(error).__name__)
    return rows


def load_json(path,default):
    try:return json.loads(path.read_text(encoding="utf-8"))
    except (OSError,ValueError):return default


def update(seed_only=False):
    now=dt.datetime.now(dt.timezone.utc)
    old=load_json(DATA,{}).get("items",[])
    reviewed=load_json(REVIEWED,[])
    fresh=[]
    if not seed_only:
        with ThreadPoolExecutor(max_workers=6) as pool:
            for group in pool.map(collect_game,WATCHLIST):fresh.extend(group)
    items=selection(reviewed+fresh,old,now=now)
    DATA.parent.mkdir(parents=True,exist_ok=True)
    DATA.write_text(json.dumps({"generatedAt":now.isoformat(),"items":items},indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    print("Gaming digest:",len(items),"dated updates across",len({a["game"] for a in items}),"games")


if __name__=="__main__":
    import sys
    update(seed_only="--seed-only" in sys.argv)
