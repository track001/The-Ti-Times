import test from 'node:test';
import assert from 'node:assert/strict';
import {nextEditionRun,editionRunTime} from '../src/editionRuns.js';
test('next edition follows fixed UTC schedule, including midnight rollover',()=>{
 for(const [now,next] of [['2026-12-20T00:59:00Z','2026-12-20T01:00:00Z'],['2026-12-20T01:00:00Z','2026-12-20T13:00:00Z'],['2026-12-20T13:00:00Z','2026-12-21T01:00:00Z']])assert.equal(new Date(nextEditionRun(Date.parse(now))).toISOString(),new Date(next).toISOString());
});
test('date and local time reflect Mountain Time with DST',()=>{
 assert.match(editionRunTime('2026-12-20T13:00:00Z'),/Dec 20, 6:00 AM MST/);
 assert.match(editionRunTime('2026-07-20T13:00:00Z'),/Jul 20, 7:00 AM MDT/);
 assert.match(editionRunTime('2026-12-21T01:00:00Z'),/Dec 20, 6:00 PM MST/);
 assert.equal(editionRunTime('bad'),'Not available');
 assert.equal(editionRunTime(null),'Not available');
});

test('midnight and noon in Denver use explicit day periods',()=>{
 assert.match(editionRunTime('2026-12-20T07:00:00Z'),/12:00 AM MST/);
 assert.match(editionRunTime('2026-12-20T19:00:00Z'),/12:00 PM MST/);
});
