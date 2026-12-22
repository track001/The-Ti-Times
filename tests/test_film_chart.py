import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from film_chart import parse_chart
class FilmChartTests(unittest.TestCase):
    def test_table_rows(self):
        html="""<table><tr><th>Rank</th><th>LW</th><th>Release</th><th>Gross</th><th>%</th><th>Theaters</th></tr><tr><td>1</td><td>-</td><td><a>Test &amp; Film</a></td><td>$123</td><td>-</td><td>4,020</td></tr><tr><td>2</td><td>1</td><td>Second</td><td>$100</td><td>-</td><td>300</td></tr></table>"""
        self.assertEqual(parse_chart(html),[{"rank":1,"title":"Test & Film","theaters":4020},{"rank":2,"title":"Second","theaters":300}])
    def test_missing_chart(self):
        self.assertEqual(parse_chart("<html><p>Unavailable</p></html>"),[])
