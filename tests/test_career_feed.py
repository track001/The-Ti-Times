import unittest
from scripts.career_feed import region, required_years, experience_data, evaluate, select, live_enough
import datetime

class CareerFeedTests(unittest.TestCase):
    def test_remote_location(self):
        self.assertEqual(region('Remote, United States'),'REMOTE')
        self.assertEqual(region('Seattle, WA · Hybrid'),'WA')
        self.assertEqual(region('Keyport, WA','No Remote'),'WA')
        self.assertIsNone(region('Remote, Canada'))
    def test_experience(self):
        self.assertEqual(required_years(['Bachelor’s degree and 5 years or master’s with 2 years']),5)
        self.assertEqual(required_years(['Bachelor’s degree 2+ years','5 years in relevant profession']),5)
        must,preferred=experience_data('<h3>Required Qualifications:</h3><li>2 years of testing</li><h3>Preferred Qualifications:</h3><li>5 years of aerospace experience</li>')
        self.assertEqual(required_years(must),2)
        self.assertEqual(required_years(preferred),5)
    def test_relevance(self):
        self.assertEqual(evaluate(dict(title='Junior Software Developer',experience=['3 years'],skills=['React','TypeScript'],clearance=[]))['fitBand'],'stretch')
        self.assertEqual(evaluate(dict(title='Cyber Analyst',experience=['2 years'],skills=['RMF','STIG','Security+'],clearance=['Active TS/SCI']))['fitBand'],'recommended')
        self.assertEqual(evaluate(dict(title='Information Security Analyst I',experience=['5 years'],skills=['RMF','Security+'],clearance=[]))['fitBand'],'stretch')
        self.assertEqual(evaluate(dict(title='Associate Systems Engineer',experience=['2 years'],skills=['Test & evaluation','Requirements traceability'],clearance=[]))['fitBand'],'recommended')
    def test_expired(self):
        today=datetime.date(2026,12,17)
        self.assertFalse(live_enough(dict(checked='2026-12-17',deadline='2026-12-16'),today))
        self.assertFalse(live_enough(dict(checked='2026-12-01'),today))
        self.assertTrue(live_enough(dict(verified='2026-12-17',deadline='2026-12-19'),today))

if __name__=='__main__': unittest.main()
