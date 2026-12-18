import unittest
import datetime as dt
import pathlib
import sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'scripts'))
from defense_briefing import select_defense
class DefenseTest(unittest.TestCase):
    def test_distinct_recent_relevant_stories(self):
        now = dt.datetime(2026,12,17,tzinfo=dt.timezone.utc)
        def story(title, days):
            return {'title':title,'url':'https://example.test/'+title,'published':(now-dt.timedelta(days=days)).isoformat()}
        items = [story('Space Force leadership visits site',1),story('CMMC audit lawsuit',8),story('CMMC webinar event details',1),story('CMMC assessment lawsuit',9),story('Pentagon cyber strategy approved',6),story('Air Force cloud breach and zero trust',15),story('Old cyber story',40)]
        result = select_defense(items,now)
        self.assertEqual(len(result),3)
        self.assertEqual(sum('CMMC' in x['title'] for x in result),1)
