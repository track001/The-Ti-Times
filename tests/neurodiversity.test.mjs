import test from 'node:test';
import assert from 'node:assert/strict';
import {SCREENERS,screeningScore} from '../src/neurodiversityLogic.js';
import {editionSlots} from '../src/editionRuns.js';
import {curateBriefing} from '../src/briefingCuration.js';
test('original instrument response scoring and incomplete state',()=>{
 assert.equal(screeningScore('aq',Array(10).fill('Definitely agree')),4);
 assert.equal(screeningScore('aq',['Definitely agree','Definitely disagree','Definitely disagree','Definitely disagree','Definitely disagree','Definitely disagree','Definitely agree','Definitely agree','Definitely disagree','Definitely agree']),10);
 assert.equal(screeningScore('asrs',Array(6).fill('Sometimes')),3);
 assert.equal(screeningScore('asrs',Array(6).fill('Often')),6);
 assert.equal(screeningScore('aq',Array(10).fill('')),null);
});
test('Denver local time and accurate status on both sides of DST',()=>{
 const winter=editionSlots(Date.parse('2026-12-20T14:00:00Z'));
 assert.match(winter[0].time,/6:00 AM MST/);assert.equal(winter[0].status,'Awaiting publication');assert.equal(winter[1].status,'Upcoming');
 const summer=editionSlots(Date.parse('2026-07-01T15:00:00Z'));
 assert.match(summer[0].time,/7:00 AM MDT/);assert.match(summer[1].time,/7:00 PM MDT/);
 const record={day:winter[0].day,run:1,scheduledAt:new Date(winter[0].at).toISOString(),completedAt:'2026-12-20T13:10:00Z'};
 assert.equal(editionSlots(Date.parse('2026-12-20T14:00:00Z'),[record])[0].status,'Published');
});
test('retain substantive articles from collector, reject routine noise, deduplicate URL',()=>{
 const stamp='2026-12-20T12:00:00Z';
 const base={category:'Cyber & Tech',published:stamp};
 const rows=[{...base,url:'https://example.com/1',title:'A new cryptography research approach'},{...base,url:'https://example.com/2',title:'Patch notes for an app'},{...base,url:'https://example.com/1',title:'Repeated item'}];
 assert.equal(curateBriefing(rows,Date.parse(stamp)).length,1);
});
