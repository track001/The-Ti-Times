import {test} from 'node:test';
import assert from 'node:assert/strict';
import {learningHintCopy as hint} from '../src/learningHintCopy.js';

test('editorial controls explain the effect, not just the name',()=>{
 assert.match(hint('Why it matters'),/reported facts/);
 assert.match(hint('Learning sections · this article'),/default for other articles/);
 assert.match(hint('Mark as read'),/restore/);
 assert.match(hint('Show read & dismissed (3)'),/revisit or restore/);
});
test('specific learning controls describe their pedagogical value',()=>{
 assert.match(hint('H gate'),/Hadamard/);
 assert.match(hint('Z gate'),/phase flip/);
 assert.match(hint('Sampling rate: 100 Hz'),/aliasing/);
 assert.match(hint('Analyze position',{context:'chess'}),/Stockfish/);
 assert.match(hint('Start reverse',{context:'rail'}),/opposite order/);
 assert.match(hint('Bass / inversion',{context:'piano'}),/voicing/);
});
test('ambiguous buttons are explained only with a relevant context',()=>{
 assert.equal(hint('Next'),'');
 assert.match(hint('Next',{context:'cube'}),/one move/);
 assert.match(hint('Next',{context:'chess'}),/recorded game/);
 assert.equal(hint('An unfamiliar control'),'');
 assert.equal(hint('A. Sample response',{context:'quiz',kind:'button'}),'');
});
