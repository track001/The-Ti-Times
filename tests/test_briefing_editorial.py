import datetime as dt
import pathlib
import sys
import unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "scripts"))
from briefing_editorial import choose, LIMITS
NOW=dt.datetime(2026,12,20,tzinfo=dt.timezone.utc)
def article(title, category="Cyber & Tech", age=1, url=None, source="Publisher", summary=""):
    return {"title":title,"category":category,"published":(NOW-dt.timedelta(days=age)).isoformat(),"url":url or "https://www.bls.gov/news.release/"+title.replace(" ","-"),"source":source,"summary":summary}
class TestEditorial(unittest.TestCase):
    def test_finance_real_economic_release(self):
        a=article("Job Openings and Labor Turnover Survey", "Finance", 24)
        b=article("Termination of enforcement action with bank", "Finance")
        self.assertEqual([x["title"] for x in choose([a,b],"Finance",NOW)],[a["title"]])
    def test_climbing_setting_window_and_job_filter(self):
        a=article("Routesetting clinic advances movement education", "Climbing", 68)
        b=article("Climbing jobs weekly: routesetter wanted", "Climbing")
        c=article("Climber flashes new V14", "Climbing", 32)
        self.assertEqual([x["title"] for x in choose([a,b,c],"Climbing",NOW)],[a["title"]])
    def test_security_data_leak_not_filtered(self):
        a=article("Major healthcare data leak exposes patient records")
        self.assertEqual(choose([a],"Cyber & Tech",NOW)[0]["editorialLane"],"Threat intelligence")
    def test_duplicate_cve(self):
        a=article("Critical CVE-2026-12345 affects server authentication")
        b=article("Researchers report exploitation of CVE-2026-12345")
        self.assertEqual(len(choose([a,b],"Cyber & Tech",NOW)),1)
    def test_source_and_topic_diversity(self):
        a=[article(f"Critical vulnerability CVE-2026-{12300+i} permits remote code execution",source=f"source{i}") for i in range(13)]
        a.extend([article("Linux kernel scheduler improves processor utilization"),article("New post-quantum cryptography standard published"),article("Ransomware group disrupts healthcare networks")])
        out=choose(a,"Cyber & Tech",NOW)
        self.assertLessEqual(len(out),LIMITS["Cyber & Tech"])
        self.assertGreaterEqual(len({x["editorialLane"] for x in out}),4)
    def test_space_mission_updates_are_consolidated(self):
        a=article("SpaceX stacks Starship megarocket ahead of Flight 16 double-catch mission","Space & Aviation")
        b=article("SpaceX launching Starship Flight 16: Watch it live","Space & Aviation")
        self.assertEqual(len(choose([a,b],"Space & Aviation",NOW)),1)
    def test_promotions_and_bank_notices(self):
        self.assertEqual(choose([article("Artline Achieves Platinum Status","Climbing")],"Climbing",NOW),[])
        self.assertEqual(choose([article("Federal Reserve Board announces approval of application by First Bancorp","Finance")],"Finance",NOW),[])
    def test_no_unverified_title_only(self):
        a=article("New ransomware campaign targets enterprise networks",url="https://example.com/news")
        self.assertEqual(choose([a],"Cyber & Tech",NOW),[])
if __name__=="__main__":unittest.main()
