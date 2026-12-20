import test from 'node:test';
import assert from 'node:assert/strict';
import {ADHD_MICRO_LESSONS,dailyADHDLesson,researchBookmark} from '../src/adhdMicroLessons.js';

test('daily lessons rotate through every topic before repeating',()=>{
 const ids=Array.from({length:ADHD_MICRO_LESSONS.length+1},(_,i)=>dailyADHDLesson(new Date(Date.UTC(2026,11,20+i)).toISOString().slice(0,10)).id);
 assert.equal(ids[0],'emotion-regulation');
 assert.equal(new Set(ids.slice(0,-1)).size,ADHD_MICRO_LESSONS.length);
 assert.equal(ids.at(-1),ids[0]);
 assert.equal(dailyADHDLesson('2026-12-19').id,ADHD_MICRO_LESSONS.at(-1).id);
 assert.equal(dailyADHDLesson('invalid').id,ids[0]);
});
test('every lesson has a unique identifier, evidence context, and sourced reading',()=>{
 assert.equal(new Set(ADHD_MICRO_LESSONS.map(i=>i.id)).size,ADHD_MICRO_LESSONS.length);
 for(const item of ADHD_MICRO_LESSONS){
   for(const property of ['id','group','title','level','meaning','example','research','nuance','reflection'])assert.ok(item[property].length>0,property);
   assert.ok(item.sources.length>0);
   for(const s of item.sources){
     assert.equal(new URL(s.url).protocol,'https:');assert.ok(s.scope&&s.type&&s.title&&s.authors);
     const b=researchBookmark(s);assert.equal(b.url,s.url);assert.equal(b.category,'ADHD');assert.equal(b.kind,'article');
   }
 }
});
test('requested concepts and women-focused lessons are explicitly present',()=>{
 for(const id of ['emotion-regulation','rejection','reward-anticipation','anhedonia','cycle','masking','late-diagnosis','relationships','audhd','autistic-masking','audhd-women'])assert.ok(ADHD_MICRO_LESSONS.find(i=>i.id===id));
 assert.ok(ADHD_MICRO_LESSONS.filter(i=>i.group==='ADHD in Women').length>=4);
 assert.match(ADHD_MICRO_LESSONS.find(i=>i.id==='rejection').meaning,/not a standalone recognized diagnosis/);
});
