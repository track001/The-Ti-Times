import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from church_feed import episode_ids,parse_notes,match_recording,merge,references,parse_atom,CHANNEL,prompt_cues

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

    def test_feed_only_accepts_official_channel(self):
        raw=f'<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015"><entry><yt:channelId>{CHANNEL}</yt:channelId><yt:videoId>ABCDEFGHIJK</yt:videoId><title>Official</title></entry><entry><yt:channelId>other</yt:channelId><yt:videoId>12345678901</yt:videoId></entry></feed>'
        self.assertEqual(parse_atom(raw),[{"id":"ABCDEFGHIJK","title":"Official"}])
