import test from 'node:test';
import assert from 'node:assert/strict';
import {LESSONS,parsePracticeNotes,lessonRange,checkPracticeNote,stepMilliseconds} from '../src/pianoLessons.js';
test('every lesson has valid notes, timing, and fits the visible keyboard',()=>{
 for(const lesson of LESSONS){assert.ok(lesson.steps.length>0);assert.ok(lesson.source.startsWith('https://'));const base=12*(lesson.octave+1);for(const s of lesson.steps){assert.ok(s.beats>0);assert.ok(s.notes.every(n=>Number.isInteger(n)&&n>=base&&n<=base+12*lesson.span));}}
});
test('accepts original note groups and durations',()=>{assert.deepEqual(parsePracticeNotes('C4 F#4 [C4,E4,G4]:2'),[{notes:[60],beats:1},{notes:[66],beats:1},{notes:[60,64,67],beats:2}]);assert.deepEqual(lessonRange(parsePracticeNotes('C4 D5')),{octave:4,span:2});});
test('rejects unsupported notation, wide ranges, duplicate notes, and pathological timing',()=>{for(const n of ['C9','[C4,C4]','C4:999','C4:-1','<html>',''])assert.throws(()=>parsePracticeNotes(n));assert.throws(()=>lessonRange(parsePracticeNotes('C3 B5')));});
test('requires each chord note, permits any order, and rejects wrong notes',()=>{let m=checkPracticeNote([60,64,67],[],64);assert.equal(m.complete,false);assert.equal(checkPracticeNote([60,64,67],m.matched,65).correct,false);m=checkPracticeNote([60,64,67],m.matched,67);assert.equal(checkPracticeNote([60,64,67],m.matched,60).complete,true);});
test('tempo and note duration are represented in milliseconds',()=>{assert.equal(stepMilliseconds(.5,60),500);assert.equal(stepMilliseconds(2,120),1000);});
