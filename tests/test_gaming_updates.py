import datetime as dt
import json
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from gaming_updates import WATCHLIST,BY_NAME,selection,parse_steam,parse_google,canonical,REVIEWED

NOW=dt.datetime(2026,12,18,tzinfo=dt.timezone.utc)
def row(title,game="Hadean Tactics",official=False,url="https://example.test/story",published="2026-12-17"):
    return {"title":title,"game":game,"official":official,"published":published,"url":url,"source":"Publisher"}

class GamingUpdatesTests(unittest.TestCase):
    def test_specific_watchlist_and_reviewed_coverage(self):
        items=selection(json.loads(REVIEWED.read_text()),now=NOW)
        self.assertEqual({x["game"] for x in items},{g["name"] for g in WATCHLIST})
        self.assertEqual(BY_NAME["Hadean Tactics"]["steamApp"],1260590)
    def test_reject_generic_and_unsafe_or_undated(self):
        rows=[row("New game update"),row("Hadean Tactics rumored release"),row("Hadean Tactics update",url="http://example.test"),row("Hadean Tactics update",published=""),row("Hadean Tactics update",url="https://u:p@example.test"),row("Hadean Tactics update",published="2027-01-01")]
        self.assertEqual(selection(rows,now=NOW),[])
    def test_official_steam_patch_title_needs_no_game_name(self):
        items=parse_steam(BY_NAME["Hadean Tactics"],json.dumps({"appnews":{"newsitems":[{"title":"Patch 3.1.2","url":"https://steamcommunity.com/example","date":1796457600,"feedname":"steam_community_announcements","contents":"Added compact interface controls and several new balance adjustments."},{"title":"Generic external post","url":"https://example.test","date":1796457600,"feedname":"external"}]}}))
        self.assertEqual(len(items),1)
        self.assertEqual(len(selection(items,now=NOW)),1)
        self.assertTrue(items[0]["official"])
    def test_google_titles_and_publisher(self):
        items=parse_google(BY_NAME["Spyro"],b"<rss><channel><item><title>Spyro release date announced - Publisher</title><source>Publisher</source><link>https://example.test/news</link><pubDate>Wed, 16 Dec 2026 12:00:00 GMT</pubDate></item></channel></rss>")
        self.assertEqual(items[0]["title"],"Spyro release date announced")
        self.assertEqual(len(selection(items,now=NOW)),1)
    def test_bounded_and_old_official_fallback(self):
        rows=[row(f"Hadean Tactics update {i}",url=f"https://example.test/{i}") for i in range(12)]
        self.assertEqual(len(selection(rows,now=NOW)),6)
        older=row("Patch 1",official=True,published="2026-02-01")
        self.assertEqual(len(selection([], [older], now=NOW)),1)
        self.assertEqual(canonical("https://example.test/article?utm_source=x&x=y#top"),"https://example.test/article?x=y")

if __name__=="__main__":unittest.main()
