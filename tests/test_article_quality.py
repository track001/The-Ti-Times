import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from article_quality import usable_summary, excerpt, digest_candidates, recover_missing, trusted_url, Descriptions
from story_tools import cluster_articles

class ArticleQuality(unittest.TestCase):
    def setUp(self):
        self.a=dict(title='Toronto Film Critics Association picks You Can See Everything as best film',source='The Hollywood Reporter',url='https://www.hollywoodreporter.com/a',published='2026-12-14T09:45:00+00:00',category='Entertainment',summary='Toronto Film Critics Association picks You Can See Everything as best film The Hollywood Reporter')
        self.b=dict(title='You Can See Everything sweeps annual TFCA awards',source='Toronto Film Critics Association',url='https://torontofilmcritics.com/a',published='2026-12-13T00:00:00+00:00',category='Entertainment',summary='The documentary received four honors, including direction and supporting actress. It became the first documentary to win best picture.')
    def test_alternate(self):
        self.assertFalse(usable_summary(self.a))
        self.assertTrue(usable_summary(self.b))
        rows=cluster_articles([self.a,self.b])
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]['url'],self.b['url'])
        self.assertEqual(rows[0]['published'],self.b['published'])
        self.assertEqual(rows[0]['sourceCount'],2)
    def test_backfill(self):
        self.assertEqual(digest_candidates([self.a,self.b]),[self.b])
        self.assertEqual(digest_candidates([dict(self.a,priority='critical')])[0]['priority'],'critical')
    def test_metadata(self):
        self.assertTrue(trusted_url(self.a['url']))
        for u in ['https://news.google.com/a','https://hollywoodreporter.com.evil.test/a','https://hollywoodreporter.com:444/a','https://user@hollywoodreporter.com/a','http://hollywoodreporter.com/a']:
            self.assertFalse(trusted_url(u))
        parser=Descriptions();parser.feed('<meta property="og:description" content="Good detail">')
        self.assertEqual(parser.values['og:description'],'Good detail')
        recover_missing([self.a],fetch=lambda a:self.b['summary'])
        self.assertTrue(usable_summary(self.a))
    def test_bad_text(self):
        self.assertFalse(usable_summary(self.a,'Subscribe to our newsletter to receive breaking industry news around the world today.'))
        self.assertLessEqual(len(excerpt(self.b,self.b['summary']+' Additional information on the topic is provided in the original release.').split()),25)
if __name__=='__main__': unittest.main()
