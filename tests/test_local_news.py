import datetime as dt
import pathlib
import sys
import unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "scripts"))
from local_news import significance, parse, select
NOW=dt.datetime(2026,12,30,22,tzinfo=dt.timezone.utc)

class LocalNewsTests(unittest.TestCase):
    def test_criteria(self):
        self.assertIsNotNone(significance("SUV crashes into Hobby Lobby in Wheat Ridge"))
        self.assertIsNotNone(significance("I-25 closed near Colorado Springs"))
        self.assertIsNotNone(significance("Mandatory evacuation in Colorado"))
        self.assertIsNone(significance("Denver restaurant review"))
        self.assertIsNone(significance("Colorado weekend events"))
        self.assertIsNone(significance("SUV crashes into store in New York"))
    def test_dedup_expiry_and_cap(self):
        def row(title,n,age=1):
            return dict(title=title,source="Local",rank=3,url="https://example.com/"+str(n),published=(NOW-dt.timedelta(days=age)).isoformat())
        self.assertEqual(select([],NOW),[])
        a=row("SUV crashes into Wheat Ridge Hobby Lobby",1)
        b=row("3 injured after vehicle crashes into Wheat Ridge store",2)
        stale=row("Colorado major power outage",3,4)
        self.assertEqual(len(select([a,b,stale],NOW)),1)
        self.assertEqual(len(select([row("unique event "+str(i),i) for i in range(8)],NOW)),3)
    def test_source_allowlist(self):
        xml=b"""<rss><channel><item><title>Mandatory evacuation in Colorado - Denver7</title><link>https://news.google.com/article/1</link><source url="https://denver7.com">Denver7</source><pubDate>Wed, 30 Dec 2026 18:00:00 GMT</pubDate></item><item><title>Mandatory evacuation in Colorado</title><link>https://unknown.example/a</link><source url="https://unknown.example">Unknown</source><pubDate>Wed, 30 Dec 2026 18:00:00 GMT</pubDate></item></channel></rss>"""
        self.assertEqual(len(parse(xml,NOW)),1)

if __name__=="__main__": unittest.main()
