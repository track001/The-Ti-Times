import {test} from 'node:test';
import assert from 'node:assert/strict';
import {currentEventContext,completeExcerpt} from '../src/currentEventContext.js';
test('Cuba has specific implications, a useful question and independent source context',()=>{
 const context=currentEventContext({title:'Trump announces U.S. military strikes on Cuba',kind:'security',region:'Americas',published:'2026-12-28T07:17:35Z'});
 assert.match(context.why,/congressional authorization/);
 assert.match(context.answer,/independent evidence/);
 assert.match(context.sources[0].url,/abcnews\.com/);
});
test('Cuba analysis does not silently carry over to a later event',()=>{
 const context=currentEventContext({title:'Trump announces U.S. military strikes on Cuba',kind:'security',region:'Americas',published:'2027-01-03T07:17:35Z'});
 assert.equal(context.sources.length,0);
});
test('excerpts preserve country abbreviations',()=>{
 assert.equal(completeExcerpt('President Trump announced U.S. military strikes on Cuba. Another sentence.'),'President Trump announced U.S. military strikes on Cuba.');
 assert.equal(completeExcerpt('The U.K. government released an update. More information.'),'The U.K. government released an update.');
});
test('generic current event questions are scoped by story type, not applied to other articles',()=>{
 assert.match(currentEventContext({kind:'humanitarian',region:'Europe',title:'Relief efforts intensify'}).answer,/delivery/);
 assert.equal(currentEventContext({kind:'security',title:'Unrelated'}),null);
});

test('dated verified editorial context takes precedence over generic headline analysis',()=>{
 const item={title:'Congress passes AI chips bill',region:'United States',kind:'policy',editorial:{why:'A 331–0 vote.',question:'What changed?',answer:'Check the effective date.',sources:[{source:'AP',title:'Vote',url:'https://apnews.com/article/test'}]}};
 assert.equal(currentEventContext(item).why,'A 331–0 vote.');
 assert.match(currentEventContext({...item,editorial:undefined}).why,/compliance costs/);
});
