import unittest
from scripts.career_feed import region, required_years, experience_data, evaluate, select, live_enough, gym_detail, make, regions_for, track, job_order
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
        self.assertEqual(evaluate(dict(title='Cyber Analyst',experience=['2 years'],skills=['RMF','STIG','Security+'],clearance=['Active Secret']))['fitBand'],'recommended')
        self.assertEqual(evaluate(dict(title='Information Security Analyst I',experience=['5 years'],skills=['RMF','Security+'],clearance=[]))['fitBand'],'stretch')
        self.assertEqual(evaluate(dict(title='Associate Systems Engineer',experience=['2 years'],skills=['Test & evaluation','Requirements traceability'],clearance=[]))['fitBand'],'recommended')
    def test_top_ten_category_pools(self):
        rows=[]
        for state,loc in [('COS','Colorado Springs, CO'),('DEN','Denver, CO'),('WA','Seattle, WA'),('IL','Chicago, IL'),('REMOTE','Remote, US')]:
            for cat,title in [('Cybersecurity / InfoSec','Cyber Analyst'),('Technical documentation','Technical Writer')]:
                for i in range(15):
                    rows.append(dict(title=title+' '+str(i),company='Company '+str(i),state=state,location=loc,url='https://example.com/'+state+'/'+cat.replace(' ','')+'/'+str(i),track=cat,skills=['RMF','Technical writing'],experience=['2 years'],clearance=[]))
        result=select(rows)
        for state in ('COS','DEN','WA','IL','REMOTE'):
            for cat in ('Cybersecurity / InfoSec','Technical documentation'):
                self.assertEqual(sum(j['state']==state and j['track']==cat for j in result),12)
        self.assertEqual(len(select(rows+[dict(rows[0],leadType='directory')])),120)
    def test_gym_posting_and_hourly_pay(self):
        page='''<h1>Route Setter</h1><div class="company">Example Gym</div><div class="location">Broomfield, CO</div><p>Closes: December 29, 2026</p><p>Qualifications and responsibilities. $24.50/hour. Apply online.</p>'''
        j=gym_detail(page,'https://climbingbusinessjournal.com/job/route-setter-15/',title_hint='Route Setter')
        self.assertEqual(j['track'],'Climbing industry')
        self.assertEqual(j['salary'],'$24.50/hour')
        self.assertEqual(j['deadline'],'2026-12-29')
        self.assertIsNone(gym_detail('<h1>Route Setter</h1><p>This job has been filled.</p>','https://example.com/job/route-setter','Gym','Chicago, IL','Route Setter'))
    def test_location_and_fit_guardrails(self):
        self.assertIsNone(region('Peoria, IL'))
        self.assertIsNone(region('Spokane, WA'))
        self.assertEqual(evaluate(dict(title='Cyber Analyst',experience=['2 years'],skills=['RMF','STIG','Security+'],clearance=['Active TS/SCI']))['fitBand'],'verify')
        self.assertEqual(evaluate(dict(title='Associate Systems Engineer',about='Must have completed their degree within the last 12 months.',skills=['Requirements traceability']))['fitBand'],'stretch')
    def test_profile_and_geography(self):
        self.assertEqual(region('Colorado Springs, CO'),'COS')
        self.assertEqual(region('Aurora, CO'),'DEN')
        self.assertEqual(region('Aurora, IL'),'IL')
        self.assertIsNone(region('Fort Collins, CO'))
        self.assertEqual(regions_for('Chicago, IL · Seattle, WA · Denver, CO'),['DEN','WA','IL'])
        self.assertIsNone(track('Technical Recruiter'))
        self.assertIsNone(track('Software Engineer, Target Tracking'))
        self.assertEqual(required_years(['0 to 2 years of experience']),0)
        self.assertEqual(required_years(['Bachelor’s in English or related field and 2+ years, or 4 years without degree']),2)
        j=evaluate(dict(title='Junior Frontend Developer',experience=['0–2 years'],skills=['React','TypeScript','Git'],clearance=[]))
        self.assertEqual(j['pathway'],'Development transition')
        self.assertEqual(j['projectMatches'],['React','TypeScript'])
        self.assertNotIn('React',j['professionalMatches'])
        self.assertEqual(evaluate(dict(title='Systems Engineer',experience=['2 years'],skills=['DOORS','Cameo','Requirements traceability']))['fitBand'],'verify')
    def test_expired(self):
        today=datetime.date(2026,12,17)
        self.assertFalse(live_enough(dict(checked='2026-12-17',deadline='2026-12-16'),today))
        self.assertFalse(live_enough(dict(checked='2026-12-01'),today))
        self.assertTrue(live_enough(dict(verified='2026-12-17',deadline='2026-12-19'),today))

if __name__=='__main__': unittest.main()
