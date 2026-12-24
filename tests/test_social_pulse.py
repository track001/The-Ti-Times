import datetime as dt
import pathlib,sys,unittest
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'scripts'))
from social_pulse import parse_news,parse_searches,select
NOW=dt.datetime(2026,12,24,12,tzinfo=dt.timezone.utc)
def item(title,host='https://thewrap.com',source='TheWrap',day='Thu, 24 Dec 2026 06:00:00 GMT',url='https://news.google.com/rss/articles/example'):
    return f'<item><title>{title} - {source}</title><source url="{host}">{source}</source><link>{url}</link><pubDate>{day}</pubDate></item>'
def rss(*items):return ('<rss><channel>'+''.join(items)+'</channel></rss>').encode()
class SocialPulseTest(unittest.TestCase):
    def test_only_explicit_reported_discussion_and_trusted_source(self):
        rows=parse_news(rss(item('Marvel fans debate a viral trailer'),item('Ordinary studio announcement'),item('Online backlash about an event','https://thewrap.com.evil.invalid'),item('Viral rumor about a new movie'),item('Viral film commentary',day='Fri, 11 Dec 2026 06:00:00 GMT')), 'Culture & entertainment',NOW)
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]['evidence'],'Reported online discussion')
    def test_distinct_rss_search_signal_requires_reporting(self):
        xml=b'<rss xmlns:ht="https://trends.google.com/trending/rss"><channel><item><title>holiday travel</title><pubDate>Thu, 24 Dec 2026 06:00:00 GMT</pubDate><ht:approx_traffic>2000+</ht:approx_traffic><ht:news_item><ht:news_item_title>Holiday travel updates</ht:news_item_title><ht:news_item_url>https://apnews.com/travel</ht:news_item_url></ht:news_item></item><item><title>random</title><pubDate>Thu, 24 Dec 2026 06:00:00 GMT</pubDate></item></channel></rss>'
        rows=parse_searches(xml,NOW)
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]['source'],'Google Trends (US)')
        self.assertEqual(rows[0]['traffic'],'2000+')
        self.assertEqual(rows[0]['related'][0]['source'],'Associated Press')
    def test_diversity_and_duplicate_suppression(self):
        a={'title':'Marvel director comments about Avengers movie fans debate','url':'https://thewrap.com/story','source':'TheWrap','lane':'Culture & entertainment','published':NOW.isoformat(),'summary':'Reviewed context'}
        b={**a,'url':'https://people.com/story','source':'People','title':'Marvel director comments about Avengers movie backlash','summary':''}
        c={**a,'title':'Online debate about technology privacy controls','lane':'Technology & AI','url':'https://wired.com/story','source':'Wired'}
        stale={**a,'title':'Old viral story','url':'https://thewrap.com/old','published':'2026-12-10T00:00:00+00:00'}
        picks=select([a,b,c,stale],NOW)
        self.assertEqual(len(picks),2)
        self.assertEqual(picks[0]['related'][0]['source'],'People')
        self.assertEqual({x['lane'] for x in picks},{'Culture & entertainment','Technology & AI'})
if __name__=='__main__':unittest.main()
