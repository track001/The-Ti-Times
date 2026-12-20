import test from 'node:test';
import assert from 'node:assert/strict';
import {isChurchSunday,churchSchedule,latestSermons,isThisWeek,passageURL,youtubeURL} from '../src/churchLogic.js';

test('Sunday uses Mountain time, including DST and midnight rollover',()=>{
 for(const date of ['2026-12-20T07:00:00Z','2026-12-21T06:59:59Z','2027-07-04T06:00:00Z'])assert.equal(isChurchSunday(new Date(date)),true);
 for(const date of ['2026-12-20T06:59:59Z','2026-12-21T07:00:00Z','2027-07-04T05:59:59Z'])assert.equal(isChurchSunday(new Date(date)),false);
});
test('regular Sunday and dated Christmas service schedule',()=>{
 assert.equal(churchSchedule(new Date('2026-12-20T16:00:00Z')).next.label,'9:30 AM');
 assert.equal(churchSchedule(new Date('2026-12-20T19:00:00Z')).next,null);
 assert.equal(churchSchedule(new Date('2026-12-24T18:00:00Z')).special,true);
 assert.deepEqual(churchSchedule(new Date('2026-12-24T18:00:00Z')).times.map(t=>t.label),['11:00 AM','1:00 PM','3:00 PM','5:00 PM']);
 assert.equal(churchSchedule(new Date('2027-12-24T18:00:00Z')).special,false);
});
test('latest published message excludes future dates and labels stale notes honestly',()=>{
 const now=new Date('2026-12-20T18:00:00Z');
 assert.equal(latestSermons([{id:'1',title:'Old',date:'2026-12-13'},{id:'2',title:'Today',date:'2026-12-20'},{id:'3',title:'Future',date:'2026-12-27'}],now)[0].id,'2');
 assert.equal(isThisWeek('2026-12-13',now),false);
 assert.equal(isThisWeek('2026-12-20',now),true);
 assert.equal(passageURL('LUK.2.22-38'),'https://www.bible.com/bible/111/LUK.2.22-38.NIV');
 assert.equal(passageURL('https://example.com'),null);
 assert.equal(youtubeURL('https://example.com'),null);
});
