import test from 'node:test';
import assert from 'node:assert/strict';
import {frontPagePriority,priorityBriefing,extraPriorityLabel} from '../src/briefPriority.js';
const now=Date.parse('2026-12-28T19:00:00Z');
const story=(title,kind,age=2,index=1)=>({title,kind,source:'Test publisher',published:new Date(now-age*3600000).toISOString(),url:'https://example.com/'+index});
test('consequential news passes, routine coverage does not',()=>{
 assert.equal(frontPagePriority(story('President announces U.S. military strikes on Cuba','security'),now),3);
 assert.equal(frontPagePriority(story('Cuba severs diplomatic ties and expels diplomats','diplomacy'),now),2);
 assert.equal(frontPagePriority(story('Congress passes AI chip export controls','policy'),now),2);
 assert.equal(frontPagePriority(story('Iran says its nuclear activities will continue','security'),now),2);
 assert.equal(frontPagePriority(story('Vodafone confirms cyberattack and customer data exposure','cyber'),now),2);
 assert.equal(frontPagePriority(story('Banks’ new priority: Keeping hackers out','cyber'),now),0);
 assert.equal(frontPagePriority(story('Oil prices edge lower after US military strikes','security'),now),0);
 assert.equal(frontPagePriority(story('What to know about AI chip export controls','policy'),now),0);
 assert.equal(frontPagePriority(story('President announces military strikes','security',49),now),0);
});
test('urgency takes priority, duplicates suppressed, accurate count and quiet feed',()=>{
 const a=story('Congress passes AI chip export controls','policy',1,1);
 const b=story('President announces military strikes','security',3,2);
 const c=story('Cuba expels diplomats','diplomacy',2,3);
 const d=story('Daily market reaction to military strikes','security',1,4);
 const results=priorityBriefing([a,b,c,b,d],now);
 assert.deepEqual(results.map(x=>x.story),[b,a,c]);
 assert.equal(extraPriorityLabel(results.slice(1)),'2 more priority stories');
 assert.equal(extraPriorityLabel([results[0]]),'1 more urgent story');
 assert.deepEqual(priorityBriefing([d],now),[]);
});

test('confirmed violence against religious communities is urgent but expires',()=>{
 const a=story('Mozambique confirms attacks on religious communities','humanitarian',3,8);
 assert.equal(frontPagePriority(a,now),3);
 assert.equal(frontPagePriority({...a,published:new Date(now-49*3600000).toISOString()},now),0);
 assert.equal(frontPagePriority(story('Commentary: faith and religious communities','humanitarian'),now),0);
});

test('report a strike or export restriction without promoting commentary',()=>{
 assert.equal(frontPagePriority(story('US, Israel strike Iran in major escalation','security'),now),3);
 assert.equal(frontPagePriority(story('US restricts access to AI chips','policy'),now),2);
 assert.equal(frontPagePriority(story('What we know about the latest strikes on Iran','security'),now),0);
});
