import unittest
from datetime import datetime, timezone
from scripts import perspectives as p


class Perspectives(unittest.TestCase):
    def setUp(self):
        self.now = datetime(2026, 12, 22, tzinfo=timezone.utc)
        self.xml = b"""<rss><channel><item><title>Who pays for AI agents?</title>
        <link>https://www.oneusefulthing.org/p/agents</link>
        <description>&lt;b&gt;Software economics&lt;/b&gt;</description>
        <pubDate>Mon, 21 Dec 2026 14:00:00 GMT</pubDate></item></channel></rss>"""

    def read(self, xml):
        return p.parse("One Useful Thing", xml, self.now)

    def test_rss(self):
        post, = self.read(self.xml)
        self.assertEqual(post["subtitle"], "Software economics")
        post["topics"] = p.features(post["title"], post["intro"])
        story = dict(title="Security oversight of AI agents", url="https://example.org/a")
        self.assertEqual(len(p.match(story, [post, post])), 1)
        for title in ("New AI tools", "Who pays for AI agents?", "Art and music"):
            self.assertFalse(p.match(dict(story, title=title), [post]))
        self.assertFalse(p.match(dict(story, url=post["url"]), [post]))

    def test_invalid_posts(self):
        for old, new in [(b"Dec", b"Oct"), (b"2026", b"2027"), (b"https:", b"http:"),
                         (b"org/p", b"org.bad/p"), (b"pubDate", b"missing")]:
            self.assertFalse(self.read(self.xml.replace(old, new)))
        with self.assertRaises(ValueError):
            self.read(b"<!DOCTYPE rss>" + self.xml)

    def test_atom(self):
        xml = b"""<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Essay</title>
        <published>2026-12-20T00:00:00Z</published><author><name>A Writer</name></author>
        <link rel="self" href="https://example.org/feed"/>
        <link href="https://www.oneusefulthing.org/p/essay"/></entry></feed>"""
        self.assertEqual(self.read(xml)[0]["author"], "A Writer")
