import test from 'node:test';
import assert from 'node:assert/strict';
import {scale,frequency,triad,ROOTS,MODES,pitchClass,chordTones} from '../src/pianoTheory.js';
test('standard tuning and familiar scales',()=>{
 assert.equal(frequency(69),440);
 assert.deepEqual(scale('C','major').map(n=>n.name),['C','D','E','F','G','A','B']);
 assert.deepEqual(scale('A','minor').map(n=>n.name),['A','B','C','D','E','F','G']);
 for(const root of ROOTS)for(const mode of Object.keys(MODES))for(const n of scale(root,mode))assert.equal(pitchClass(n.name),n.midi%12);
});
test('diatonic triads and enharmonic spelling',()=>{
 assert.equal(triad('C','major',5).name,'Am');
 assert.equal(triad('C','major',6).name,'Bdim');
 assert.deepEqual(chordTones('D♭','Major').map(x=>x.name),['D♭','F','A♭']);
 assert.deepEqual(chordTones('F♯','Major').map(x=>x.name),['F♯','A♯','C♯']);
});
