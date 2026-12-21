import test from 'node:test';
import assert from 'node:assert/strict';
import {articleInsight} from '../src/articleInsight.js';

test('headline-only publisher summary is not repeated as an insight',()=>{
 const item={category:'DoD · Space & Cyber',title:'Space Force announces new contract award',source:'Space Force',summary:'Space Force announces new contract award Space Force'};
 const insight=articleInsight(item);
 assert.equal(insight.preview,'');
 assert.equal(insight.concept,'Acquisition and contracts');
 assert.equal(insight.contextIsEditorial,true);
 assert.match(insight.context,/acquisition/i);
 assert.match(insight.question,/\?/);
});
test('substantive source preview and specific context stay distinct',()=>{
 const item={category:'Cyber & Tech',title:'New Android malware campaign',summary:'The agency redirected malicious network traffic and displayed warnings to affected device owners. Investigators are still examining the scope of the activity.'};
 const insight=articleInsight(item);
 assert.match(insight.preview,/redirected malicious network traffic/);
 assert.equal(insight.concept,'Threat detection');
 assert.match(insight.question,/\?/);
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
 assert.match(insight.question,/\?/);
});
test('source previews retain full sentences with dotted abbreviations',()=>{
 const insight=articleInsight({category:'Cyber & Tech',title:'CISA warns of VMware flaw',source:'News outlet',summary:'The U.S. Cybersecurity Agency issued an advisory after confirming that attackers were exploiting an authentication flaw in an enterprise system. More reporting follows.'});
 assert.match(insight.preview,/authentication flaw/);
 assert.match(insight.preview,/The U\.S\. Cybersecurity Agency/);
});
test('salutations are not the key insight',()=>{
 const insight=articleInsight({category:'Entertainment',title:'New game launches',summary:'Hello gamers! The title introduces cooperative multiplayer support with a new set of levels for console players.'});
 assert.match(insight.preview,/cooperative multiplayer/);
});

test('same-story alternative has its own attribution and a general reading question',()=>{
 const item={title:'Film wins best picture',summary:'Film wins best picture',source:'News',sources:[{title:'Film wins best picture',summary:'The documentary earned four honors from the critics, recognizing its direction and supporting performance.',source:'Film Critics',url:'https://example.org/award'}]};
 const result=articleInsight(item);
 assert.match(result.preview,/four honors/);
 assert.equal(result.previewSource,'Film Critics');
 assert.equal(result.previewUrl,'https://example.org/award');
 assert.equal(result.alternate,true);
 assert.match(result.question,/\?/);
});
test('empty evidence uses a general question instead of ungrounded supplied interpretation',()=>{
 const result=articleInsight({title:'New announcement',summary:'Subscribe to our newsletter for breaking stories and analysis every day.',question:'What is new?',whyItMatters:'Something important.'});
 assert.equal(result.preview,'');
 assert.equal(result.contextIsEditorial,true);
 assert.notEqual(result.context,'Something important.');
 assert.match(result.question,/\?/);
});
