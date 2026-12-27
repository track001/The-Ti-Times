import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from church_feed import episode_ids,parse_notes,match_recording,merge,references,parse_atom,CHANNEL,prompt_cues,player_from_iframes,exact_episode

class ChurchFeedTests(unittest.TestCase):
    def setUp(self):
        self.sermon={"id":"809978","date":"2026-12-20","title":"Part 4 - God With Us","noteTitle":"In the Waiting","speaker":"Justin Terry","scriptures":[{"reference":"Luke 2:22-38","code":"LUK.2.22-38"}]}

    def test_discovery_only_official_episode_links(self):
        self.assertEqual(episode_ids(["/episodes/809978/notes?return_to_episode=true","/episodes/805463","/episodes/809978?episode_time_id=1","https://example.com/episodes/999","/channels/27740"]),["809978","805463"])

    def test_notes_metadata_no_private_or_scripture_text(self):
        body="Home\nPart 4 - God With Us\nDecember 20, 2026 • Justin Terry\nNotes\nLog in to take notes\nGod With Us\nPart 4 - In the Waiting\nDecember 20, 2026\nLuke 2:22–38 - Scripture text not copied."
        self.assertEqual(parse_notes("809978","Part 4 - God With Us - Journey Church Colorado",body),self.sermon)
        self.assertIsNone(parse_notes("809978","Church Center","Please enable JavaScript"))

    def test_all_books_and_unique_references(self):
        self.assertEqual(references("1 John 4:19; Psalm 23:1–6; 1 John 4:19"),[{"reference":"1 John 4:19","code":"1JN.4.19"},{"reference":"Psalm 23:1-6","code":"PSA.23.1-6"}])

    def test_date_and_part_match(self):
        good={"title":"God With Us - Part 4 - December 20, 2026 - Justin Terry - Journey Church","id":"ABCDEFGHIJK"}
        wrong_day={**good,"title":good["title"].replace("20,","13,")}
        wrong_part={**good,"title":good["title"].replace("Part 4","Part 3")}
        self.assertEqual(match_recording(self.sermon,[good,wrong_day,wrong_part]),good["id"])
        self.assertIsNone(match_recording(self.sermon,[wrong_day,wrong_part]))
        self.assertIsNone(match_recording(self.sermon,[good,{**good,"id":"12345678901"}]))

    def test_failures_preserve_records(self):
        old={**self.sermon,"videoId":"ABCDEFGHIJK"}
        self.assertEqual(merge([old],[{"id":"809978","date":old["date"],"title":old["title"],"scriptures":[]}],[]),[old])

    def test_blank_cues_are_ordered_and_word_limited(self):
        fields=[{"before":"Private words before the blank","after":"more quoted words should not be reproduced"} for _ in range(10)]
        result=prompt_cues(fields)
        self.assertEqual([r["id"] for r in result],[f"blank-{i}" for i in range(1,11)])
        self.assertTrue(all("____" in r["cue"] for r in result))
        total=sum(len(r["cue"].replace("…","").replace("____","").split()) for r in result)
        self.assertLessEqual(total,18)
        self.assertNotIn("Private"," ".join(r["cue"] for r in result))

    def test_verified_episode_player_ids_only(self):
        self.assertEqual(player_from_iframes(["https://www.youtube.com/embed/meT5XdoK33I?origin=https%3A%2F%2Fjourneycolorado.churchcenter.com"]),{"videoId":"meT5XdoK33I","videoSource":"church-center"})
        self.assertEqual(player_from_iframes(["https://www.youtube-nocookie.com/embed/Lob0z8eSrks"]),{"videoId":"Lob0z8eSrks","videoSource":"church-center"})
        self.assertEqual(player_from_iframes(["https://www.youtube.com/embed/meT5XdoK33I","https://www.youtube.com/embed/Lob0z8eSrks"]),{})
        self.assertEqual(player_from_iframes(["https://www.youtube.com.evil.test/embed/meT5XdoK33I","http://www.youtube.com/embed/meT5XdoK33I","https://user@www.youtube.com/embed/meT5XdoK33I"]),{})
        resi="https://control.resi.io/webplayer/video.html?autoplay=1&id=2a71382e-8978-4dca-8ab0-ebb0fa4b8868"
        self.assertEqual(player_from_iframes([resi],True),{"livePlayerId":"2a71382e-8978-4dca-8ab0-ebb0fa4b8868"})
        self.assertEqual(player_from_iframes([resi]),{})
        self.assertTrue(exact_episode("https://journeycolorado.churchcenter.com/episodes/805463?media_intent=video","805463"))
        self.assertFalse(exact_episode("https://other.test/episodes/805463","805463"))
        self.assertFalse(exact_episode("https://journeycolorado.churchcenter.com/episodes/801046","805463"))

    def test_official_episode_embed_takes_priority_over_feed_match(self):
        direct={**self.sermon,"videoId":"ABCDEFGHIJK","videoSource":"church-center"}
        conflicting={"title":"God With Us - Part 4 - December 20, 2026 - Justin Terry - Journey Church","id":"12345678901"}
        self.assertEqual(merge([direct],[],[conflicting])[0]["videoId"],"ABCDEFGHIJK")

    def test_feed_only_accepts_official_channel(self):
        raw=f'<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015"><entry><yt:channelId>{CHANNEL}</yt:channelId><yt:videoId>ABCDEFGHIJK</yt:videoId><title>Official</title></entry><entry><yt:channelId>other</yt:channelId><yt:videoId>12345678901</yt:videoId></entry></feed>'
        self.assertEqual(parse_atom(raw),[{"id":"ABCDEFGHIJK","title":"Official"}])

class ServiceNoticeTests(unittest.TestCase):
    def test_dated_service_notice(self):
        from church_feed import parse_service_notices, retain_service_notices
        body = "No In-Person Services\nSunday, December 27, 2026\nWatch online at 8:00 am, 9:30 am and 11:15 am.\nOur normal in-person services will resume Sunday, January 3, 2027."
        notices=parse_service_notices(body,"2026-12-22")
        self.assertEqual(len(notices),1)
        self.assertEqual(notices[0]["date"],"2026-12-27")
        self.assertEqual(notices[0]["resume"],"2027-01-03")
        self.assertEqual([t["minute"] for t in notices[0]["times"]],[480,570,675])
        self.assertEqual(retain_service_notices(notices,[],"2026-12-26"),notices)
        self.assertEqual(retain_service_notices(notices,[],"2026-12-28"),[])
        self.assertEqual(parse_service_notices(body,"2026-12-28"),[])
        self.assertEqual(parse_service_notices("Watch online at 8:00 am", "2026-12-22"),[])

class CollectionPreservationTests(unittest.TestCase):
    def test_collector_keeps_whole_previous_document_when_sources_fail(self):
        import json
        from unittest.mock import MagicMock, patch
        import church_feed
        existing = {"sermons":[{"id":"809978","videoSource":"church-center","videoId":"ABCDEFGHIJK"}],
                    "serviceNotices":[{"date":"2099-12-27","source":church_feed.LOCATIONS,"mode":"online-only"}],
                    "schemaVersion":1}
        page = MagicMock()
        page.goto.side_effect = TimeoutError("fixture source unavailable")
        with patch.object(church_feed,"official_video_feed",return_value=[]), \
             patch.object(church_feed,"DATA") as data, \
             patch.dict(sys.modules, {"playwright": MagicMock(), "playwright.sync_api": MagicMock()}):
            data.read_text.return_value = json.dumps(existing)
            pw = sys.modules["playwright.sync_api"].sync_playwright
            browser = pw.return_value.__enter__.return_value.chromium.launch.return_value
            browser.new_context.return_value.new_page.return_value = page
            previous, discovered, videos, notices = church_feed.collect()
        self.assertEqual(previous, existing)
        self.assertEqual(discovered, [])
        self.assertEqual(videos, [])
        self.assertEqual(notices, existing["serviceNotices"])
