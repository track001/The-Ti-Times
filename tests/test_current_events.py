import pathlib
import sys
import unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'scripts'))
from current_events import select, classify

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
