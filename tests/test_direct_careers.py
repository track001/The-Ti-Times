import unittest
from unittest.mock import patch
from scripts import direct_careers as d


@patch.object(d.time, "sleep", lambda seconds: None)
class TestDirect(unittest.TestCase):
    def test_partial_paging(self):
        data = {'total': 25, 'jobPostings': [
            dict(title='Analyst', externalPath='/job/Denver/1', locationsText='Denver, CO'),
            dict(title='Analyst', externalPath='/job/Denver/1', locationsText='Denver, CO')]}
        with patch.object(d, 'fetch', side_effect=[data, TimeoutError()]):
            source, jobs = d.collect('CrowdStrike')
        self.assertEqual(source['status'], 'partial')
        self.assertEqual(len(jobs), 1)
        self.assertIn('Colorado', jobs[0]['location'])

    def test_directory(self):
        with patch.object(d, 'fetch', return_value='<a href="/jobs/search/remote">Remote</a><h3><a href="/jobs/test">R&amp;D</a></h3><ul><li>Longmont, Colorado</li></ul><a href="/jobs/test">Read more</a>Displaying 1 - 1 of 1'):
            source, jobs = d.collect('Redwire')
        self.assertEqual(source['status'], 'collected')
        self.assertEqual(jobs[0]['title'], 'R&D')
        self.assertEqual(jobs[0]['location'], 'Longmont, Colorado')

    def test_wrong_origin(self):
        with patch.object(d, 'fetch', return_value=[dict(categories={}, text='Analyst', hostedUrl='https://example.org/')]):
            self.assertEqual(d.collect('Palantir')[0]['status'], 'unavailable')

    def test_empty_and_failure(self):
        with patch.object(d, 'fetch', side_effect=[{'jobs': []}, TimeoutError()]):
            self.assertEqual(d.collect('Shield AI')[0]['status'], 'empty')
            self.assertEqual(d.collect('Lunar Outpost')[0]['status'], 'unavailable')

    def test_redwire_overlap(self):
        def listing(page, key):
            return f'<a href="/jobs/{key}">{key}</a>Displaying {page} - {page} of 3'
        pages = [listing(1, 'A'), listing(2, 'A'), listing(3, 'C'),
                 listing(1, 'A'), listing(2, 'B'), listing(3, 'C')]
        with patch.object(d, 'fetch', side_effect=pages):
            source, jobs = d.collect('Redwire')
        self.assertEqual(source['status'], 'collected')
        self.assertEqual(len(jobs), 3)

    def test_incomplete_workday_row(self):
        with patch.object(d, 'fetch', return_value={'total': 2, 'jobPostings': [
                {'title':'Incomplete'}, {'title':'Engineer','externalPath':'/job/CO/1'}]}):
            source, jobs = d.collect('CrowdStrike')
        self.assertEqual(source['status'], 'partial')
        self.assertEqual(len(jobs), 1)
