import test from 'node:test';
import assert from 'node:assert/strict';
import {chipContext,isChipThread,elapsedLabel} from '../src/chipStoryContext.js';
test('reviewed context matches the chip story, not unrelated topics',()=>{
 assert.equal(isChipThread({title:'Congress passes AI chip export controls 331–0'}),true);
 assert.equal(isChipThread({title:'Singapore charges Megaspeed in Nvidia chip diversion investigation'}),true);
 assert.equal(isChipThread({title:'Nvidia releases new gaming GPU'}),false);
 assert.equal(isChipThread({title:'Cuba expels diplomats'}),false);
 assert.equal(chipContext.milestones.length,10);
 assert.ok(chipContext.milestones.every((m,i,a)=>m.url.startsWith('https://')&&(!i||m.anchor>=a[i-1].anchor)));
 assert.ok(chipContext.distinction.includes('followed the congressional vote'));
});
test('ages use calendar dates, not report recency guesses',()=>{
 const now=new Date(2026,11,28,12).getTime();
 assert.equal(elapsedLabel('2026-12-28T09:00:00',now),'Today');
 assert.equal(elapsedLabel('2026-12-27T09:00:00',now),'Yesterday');
 assert.equal(elapsedLabel('2026-12-21T09:00:00',now),'7 days ago');
 assert.equal(elapsedLabel('2022-10-07T09:00:00',now),'4 years ago');
 assert.equal(elapsedLabel('2027-01-01T09:00:00',now),'Upcoming');
});
