import datetime as dt
import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"scripts"))
from neurodiversity_research import curate
from edition_runs import edition_run_metadata

class TestResearch(unittest.TestCase):
    def test_valid_deduplicated_with_dates(self):
        row={"pmid":"123","title":"Study","firstPublicationDate":"2026-12-18","journalTitle":"Journal","pubTypeList":{"pubType":["Review"]}}
        future={**row,"pmid":"456","firstPublicationDate":"2027-01-01"}
        result=curate([("Women",[row,future]),("Overlap",[row])],[],dt.date(2026,12,20))
        self.assertEqual(len(result),1)
        self.assertEqual(result[0]["id"],"123")
    def test_schedule_and_manual(self):
        start=dt.datetime(2026,12,21,1,15,tzinfo=dt.timezone.utc)
        finish=start+dt.timedelta(minutes=5)
        p=edition_run_metadata({},start,finish,"schedule")
        self.assertEqual((p["scheduledRuns"][0]["day"],p["scheduledRuns"][0]["run"]),("2026-12-20",2))
        self.assertEqual(edition_run_metadata(p,finish,finish,"push")["scheduledRuns"],p["scheduledRuns"])
