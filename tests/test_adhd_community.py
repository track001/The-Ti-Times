import datetime as dt
import pathlib
import sys
import unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "scripts"))
from adhd_community import match_topic, parse_atom, valid_url

class TestADHDCommunity(unittest.TestCase):
    def test_practical_titles(self):
        self.assertEqual(match_topic("Tips for impulse buying and spending habits"), "Impulse spending")
        self.assertEqual(match_topic("How do you start a task?"), "Daily routines")
        self.assertEqual(match_topic("ADHD and OCD: tips for routines"), "ADHD & OCD")
        self.assertIsNone(match_topic("What medication helps with OCD and focus?"))
        self.assertIsNone(match_topic("What dose of Adderall helps with focus?"))
        self.assertIsNone(match_topic("Shopping deals and discounts"))

    def test_restrict_urls_and_freshness(self):
        self.assertFalse(valid_url("https://www.reddit.com/r/other/comments/abc/discussion/"))
        self.assertFalse(valid_url("https://www.reddit.com.evil.example/r/ADHD/comments/abc/discussion/"))
        body = b'''<feed xmlns="http://www.w3.org/2005/Atom">
          <entry><title>How do you start a task?</title><link href="https://www.reddit.com/r/ADHD/comments/abc/discussion/?x=1"/><published>2026-12-15T00:00:00Z</published></entry>
          <entry><title>Tips for impulse spending</title><link href="https://www.reddit.com/r/ADHD/comments/xyz/discussion/"/><published>2026-10-15T00:00:00Z</published></entry>
          <entry><title>What dose helps with focus?</title><link href="https://www.reddit.com/r/ADHD/comments/def/discussion/"/><published>2026-12-16T00:00:00Z</published></entry>
        </feed>'''
        now = dt.datetime(2026, 12, 17, tzinfo=dt.timezone.utc)
        result = parse_atom(body, now)
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["url"], "https://www.reddit.com/r/ADHD/comments/abc/discussion/")
        self.assertNotIn("username", result[0])
