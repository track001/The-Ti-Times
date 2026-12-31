import pathlib
import sys
import unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'scripts'))
from current_events import select, classify, parse_feed, LANES, EVENTS
import datetime as dt

class CurrentEventsTest(unittest.TestCase):
    def test_domestic_and_international_balance(self):
        def story(region, title, stamp):
            return dict(region=region, title=title, published=stamp, kind='policy', url='https://example.test/'+region+title)
        rows = [story('Europe', 'European negotiations begin', '2026-12-17T10:00:00+00:00'), story('Africa', 'Aid efforts expanded', '2026-12-17T11:00:00+00:00'), story('United States', 'Congress votes on federal funding', '2026-12-16T10:00:00+00:00'), story('Middle East & Gulf', 'Regional diplomacy advances', '2026-12-16T09:00:00+00:00')]
        selected = select(rows)
        self.assertEqual(len(selected), 4)
        self.assertEqual({r['region'] for r in selected}, {'United States', 'Middle East & Gulf', 'Africa', 'Europe'})
    def test_us_vote_is_not_security_alert(self):
        self.assertEqual(classify('Congress votes on federal funding', 'United States')[0], 'policy')
        self.assertIsNone(classify('Celebrity news', 'United States'))

    def test_newer_report_wins_even_without_description(self):
        now=dt.datetime(2026,12,18,tzinfo=dt.timezone.utc)
        raw=b"""<rss><channel><item><title>Congress votes on federal funding</title><link>https://www.bbc.com/news/a</link><pubDate>Thu, 17 Dec 2026 10:00:00 GMT</pubDate><description>The measure extends government operations into January while negotiations continue on spending deadlines.</description></item><item><title>Congress votes on federal policy</title><link>https://www.bbc.com/news/b</link><pubDate>Thu, 17 Dec 2026 21:00:00 GMT</pubDate><description>Congress votes on federal policy BBC</description></item></channel></rss>"""
        rows=parse_feed(raw,'United States',now,direct_source='BBC')
        self.assertEqual(len(rows),2)
        self.assertIn('extends government operations',rows[0]['summary'])
        self.assertEqual(rows[1]['summary'],'')
        self.assertEqual(select(rows)[0]['url'],rows[1]['url'])

    def test_urgent_cuba_story_displaces_older_regional_story(self):
        self.assertIn('Cuba', LANES['Americas'])
        self.assertIn('strike', EVENTS)
        self.assertEqual(classify('Trump announces US military strikes on Cuba', 'Americas')[0], 'security')
        rows = [
            dict(region='Americas', title='Aid access in Haiti', published='2026-12-25T12:00:00+00:00', kind='humanitarian', url='https://example.test/old', summary='Detailed report'),
            dict(region='Americas', title='Trump announces US military strikes on Cuba', published='2026-12-28T07:17:35+00:00', kind='security', url='https://example.test/cuba', summary=''),
            dict(region='Europe', title='Ceasefire talks resume', published='2026-12-27T10:00:00+00:00', kind='diplomacy', url='https://example.test/europe', summary='Detailed report')
        ]
        self.assertEqual(select(rows)[0]['url'], 'https://example.test/cuba')
        self.assertNotIn('https://example.test/old', [r['url'] for r in select(rows)])

    def test_priority_topics_all_visible_and_not_capped_by_region(self):
        # A fresh fixture is used instead of depending on tomorrow's live feed.
        titles=[
            ('Americas','Trump announces US military strikes on Cuba'),
            ('Americas','Cuba severs diplomatic relations with US'),
            ('Asia & Pacific','Trump calls Taiwan part of China'),
            ('Asia & Pacific','Singapore charges Megaspeed over Nvidia chips'),
            ('United States','Congress passes AI chip export controls'),
            ('Middle East & Gulf','Iran continues nuclear activities'),
            ('Europe','Vodafone confirms cyberattack')
        ]
        rows=[dict(region=region,title=title,kind=classify(title,region)[0],
                   published='2026-12-28T09:00:00+00:00',url='https://example.test/'+str(i))
              for i,(region,title) in enumerate(titles)]
        rows.append(dict(region='United States',title='Congress meets on federal funding',
                         kind='policy',published='2026-12-28T10:00:00+00:00',url='https://example.test/routine'))
        self.assertEqual(len(select(rows)),7)
        self.assertNotIn('https://example.test/routine',[x['url'] for x in select(rows)])
        self.assertEqual(classify('Vodafone confirms cyberattack','Europe')[0],'cyber')

    def test_civilian_protection_review_is_dated_and_classified(self):
        from current_events import reviewed_reports, FOCUS_LANES
        self.assertIn('Mozambique', FOCUS_LANES['Africa'])
        self.assertEqual(classify('Mozambique confirms attacks on religious communities', 'Africa')[0], 'humanitarian')
        review = reviewed_reports(dt.datetime(2026, 12, 31, tzinfo=dt.timezone.utc))
        self.assertEqual(len(review['stories']), 1)
        self.assertEqual(len(review['history']), 2)
        self.assertEqual(reviewed_reports(dt.datetime(2027, 1, 5, tzinfo=dt.timezone.utc))['stories'], [])

    def test_history_retains_recent_reports_across_editions(self):
        from current_events import story_history
        now=dt.datetime(2026,12,28,18,tzinfo=dt.timezone.utc)
        def row(title, date):
            return dict(title=title,source='Reuters',published=date,url='https://example.test/'+title,summary='Verified source excerpt')
        latest=row('New nuclear report','2026-12-28T12:00:00+00:00')
        earlier=row('Earlier nuclear report','2026-12-21T12:00:00+00:00')
        expired=row('Old report','2026-11-01T12:00:00+00:00')
        self.assertEqual(story_history([latest,earlier,expired,latest],now),[
            dict(region='',kind='',**latest),dict(region='',kind='',**earlier)])
