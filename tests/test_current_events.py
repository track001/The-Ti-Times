import pathlib
import sys
import unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'scripts'))
from current_events import select, classify, parse_feed
import datetime as dt

class CurrentEventsTest(unittest.TestCase):
    def test_domestic_and_international_balance(self):
        def story(region, title, stamp):
            return dict(region=region, title=title, published=stamp, kind='policy', url='https://example.test/'+region+title)
        rows = [story('Europe', 'European negotiations begin', '2026-12-17T10:00:00+00:00'), story('Africa', 'Aid efforts expanded', '2026-12-17T11:00:00+00:00'), story('United States', 'Congress votes on federal funding', '2026-12-16T10:00:00+00:00'), story('Middle East & Gulf', 'Regional diplomacy advances', '2026-12-16T09:00:00+00:00')]
        selected = select(rows)
        self.assertEqual(len(selected), 3)
        self.assertEqual({r['region'] for r in selected}, {'United States', 'Middle East & Gulf', 'Africa'})
    def test_us_vote_is_not_security_alert(self):
        self.assertEqual(classify('Congress votes on federal funding', 'United States')[0], 'policy')
        self.assertIsNone(classify('Celebrity news', 'United States'))

    def test_direct_publisher_details_preferred_over_headline_only(self):
        now=dt.datetime(2026,12,18,tzinfo=dt.timezone.utc)
        raw=b"""<rss><channel><item><title>Congress votes on federal funding</title><link>https://www.bbc.com/news/a</link><pubDate>Thu, 17 Dec 2026 10:00:00 GMT</pubDate><description>The measure extends government operations into January while negotiations continue on spending deadlines.</description></item><item><title>Congress meets on federal policy</title><link>https://www.bbc.com/news/b</link><pubDate>Thu, 17 Dec 2026 21:00:00 GMT</pubDate><description>Congress meets on federal policy BBC</description></item></channel></rss>"""
        rows=parse_feed(raw,'United States',now,direct_source='BBC')
        self.assertEqual(len(rows),2)
        self.assertIn('extends government operations',rows[0]['summary'])
        self.assertEqual(rows[1]['summary'],'')
        self.assertEqual(select(rows)[0]['url'],rows[0]['url'])
