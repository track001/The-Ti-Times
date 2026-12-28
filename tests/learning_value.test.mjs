import {test} from 'node:test';
import assert from 'node:assert/strict';
import {currentEventContext} from '../src/currentEventContext.js';
test('Iran: explain the verification and diplomatic dilemma rather than repeating the headline',()=>{
 const data=currentEventContext({region:'Middle East',kind:'security',title:'Iranian nuclear agency chief says work will continue',editorial:{why:'Existing reported context',question:'Old prompt',answer:'Old answer',sources:[{source:'Reuters',title:'Original report',url:'https://www.reuters.com/example'}]}});
 assert.match(data.question,/negotiations/);
 assert.match(data.answer,/safeguards conclusion/);
 assert.match(data.answer,/restoring verification/);
 assert.equal(data.why,'Existing reported context');
 assert.ok(data.sources.some(s=>s.source.startsWith('IAEA')));
 assert.ok(data.sources.some(s=>s.source==='Reuters'));
});
