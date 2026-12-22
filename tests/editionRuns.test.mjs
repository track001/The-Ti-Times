import test from 'node:test';
import assert from 'node:assert/strict';
import {nextEditionRun,editionRunTime,runClock12} from '../src/editionRuns.js';
test('next edition follows fixed UTC schedule, including midnight rollover',()=>{
 for(const [now,next] of [['2026-12-20T00:59:00Z','2026-12-20T01:00:00Z'],['2026-12-20T01:00:00Z','2026-12-20T13:00:00Z'],['2026-12-20T13:00:00Z','2026-12-21T01:00:00Z']])assert.equal(new Date(nextEditionRun(Date.parse(now))).toISOString(),new Date(next).toISOString());
});
test('date and local time reflect Mountain Time with DST',()=>{
 assert.match(editionRunTime('2026-12-20T13:00:00Z'),/Dec 20, 06:00 MST/);
 assert.match(editionRunTime('2026-07-20T13:00:00Z'),/Jul 20, 07:00 MDT/);
 assert.match(editionRunTime('2026-12-21T01:00:00Z'),/Dec 20, 18:00 MST/);
 assert.equal(editionRunTime('bad'),'Not available');
 assert.equal(editionRunTime(null),'Not available');
});

test('midnight and noon in Denver use 24-hour time',()=>{
 assert.match(editionRunTime('2026-12-20T07:00:00Z'),/00:00 MST/);
 assert.match(editionRunTime('2026-12-20T19:00:00Z'),/12:00 MST/);
});

test('AM and PM equivalents on the main feed',()=>{
 assert.equal(runClock12('2026-12-20T07:00:00Z'),'12:00 AM');
 assert.equal(runClock12('2026-12-20T19:00:00Z'),'12:00 PM');
 assert.equal(runClock12('2026-07-21T01:00:00Z'),'7:00 PM');
 assert.equal(runClock12('bad'),'');
});
