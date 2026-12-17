import test from 'node:test';
import assert from 'node:assert/strict';
import {articleInsight} from '../src/articleInsight.js';

test('headline-only publisher summary is not repeated as an insight',()=>{
 const item={category:'DoD · Space & Cyber',title:'Space Force announces new contract award',source:'Space Force',summary:'Space Force announces new contract award Space Force'};
 const insight=articleInsight(item);
 assert.equal(insight.preview,'');
 assert.equal(insight.concept,'Acquisition and contracts');
 assert.match(insight.context,/not the same as delivery/);
});
test('substantive source preview and specific context stay distinct',()=>{
 const item={category:'Cyber & Tech',title:'New Android malware campaign',summary:'The agency redirected malicious network traffic and displayed warnings to affected device owners. Investigators are still examining the scope of the activity.'};
 const insight=articleInsight(item);
 assert.match(insight.preview,/redirected malicious network traffic/);
 assert.equal(insight.concept,'Threat detection');
 assert.match(insight.question,/log source/);
});
test('research uses author-reported abstract result rather than introducing a new finding',()=>{
 const item={title:'A GPU inference experiment',summary:'A longer article abstract reports the method and outcomes.',bullets:['Author-reported result: The experiment found numerical differences between the tested hardware configurations.']};
 const insight=articleInsight(item,'Research');
 assert.equal(insight.result,true);
 assert.match(insight.preview,/The experiment found numerical differences/);
 assert.equal(insight.concept,'Systems and numerical precision');
});
test('finance context explains a release rather than prescribing a trade',()=>{
 const insight=articleInsight({title:'Federal Reserve issues enforcement action',category:'Finance'});
 assert.equal(insight.concept,'Financial regulation');
 assert.ok(insight.question);
});
