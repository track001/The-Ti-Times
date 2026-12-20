import test from 'node:test';
import assert from 'node:assert/strict';
import {writtenPitch,staffStep,ledgerSteps,signatureFor,writtenScale,scoreStep,scoreEntries,scorePages,durationGlyph,meterBeats,SIGNATURES} from '../src/pianoNotation.js';
import {THEORY_COURSE} from '../src/pianoCurriculum.js';
import {scale,scalePattern,chordTones,invertVoicing} from '../src/pianoTheory.js';

test('grand staff uses diatonic positions, not chromatic semitone spacing',()=>{
 assert.equal(staffStep('E4','treble'),0);assert.equal(staffStep('G4','treble'),2);
 assert.equal(staffStep('F5','treble'),8);assert.equal(staffStep('G2','bass'),0);
 assert.equal(staffStep('F3','bass'),6);assert.equal(staffStep('C4','bass'),10);
 assert.equal(staffStep('C4','treble'),-2);assert.deepEqual(ledgerSteps(-4),[-2,-4]);
 assert.deepEqual(ledgerSteps(12),[10,12]);assert.deepEqual(ledgerSteps(9),[]);
 assert.equal(writtenPitch('D♯4').midi,writtenPitch('E♭4').midi);
 assert.notEqual(staffStep('D♯4','treble'),staffStep('E♭4','treble'));
 assert.equal(writtenPitch('B♭♭4').midi,69);
});
test('key signatures and written scales include correct letters and octaves',()=>{
 assert.deepEqual(signatureFor('D','treble').map(a=>a.letter+a.symbol),['F♯','C♯']);
 assert.deepEqual(signatureFor('E♭','bass').map(a=>a.letter+a.symbol),['B♭','E♭','A♭']);
 assert.equal(staffStep(signatureFor('G','treble')[0].pitch,'treble'),8);
 assert.equal(staffStep(signatureFor('G','bass')[0].pitch,'bass'),6);
 for(const [key,count] of SIGNATURES){
  assert.equal(signatureFor(key).length,Math.abs(count));
  const written=writtenScale(key);
  assert.deepEqual(written.map(n=>n.midi),scale(key,'major').map(n=>n.midi));
  assert.equal(new Set(written.map(n=>n.letter)).size,7);
 }
});
test('accidentals persist within a bar, reset at the barline, and follow signatures',()=>{
 const entries=scoreEntries([scoreStep('F♯4'),scoreStep('F♯4'),scoreStep('F4'),scoreStep('F4'),scoreStep('F♯4')],{key:'C',meter:[4,4]});
 assert.deepEqual(entries.map(e=>e.notes[0].accidental),['♯','','♮','','♯']);
 const g=scoreEntries([scoreStep('F♯4'),scoreStep('F4'),scoreStep('F♯4')],{key:'G'});
 assert.deepEqual(g.map(e=>e.notes[0].accidental),['','♮','♯']);
 const grand=scoreEntries([scoreStep(['G2','E4','G4'])],{clef:'grand'});
 assert.deepEqual(grand[0].notes.map(n=>n.staff),['bass','treble','treble']);
});
test('rhythm notation understands dotted notes and compound-meter durations',()=>{
 assert.equal(durationGlyph(.25).flags,2);assert.equal(durationGlyph(.5).flags,1);
 assert.equal(durationGlyph(1.5).dot,true);assert.equal(durationGlyph(2).open,true);
 assert.equal(durationGlyph(4).noStem,true);assert.equal(meterBeats([6,8]),3);
 const entries=scoreEntries([scoreStep('C4',.5),scoreStep('D4',.5),scoreStep('E4',.5),scoreStep('G4',1.5),scoreStep(null,3)],{meter:[6,8]});
 assert.equal(entries[3].barEnd,true);assert.equal(entries[4].measure,1);assert.deepEqual(entries[4].notes,[]);
 assert.equal(scorePages(entries,3).flat().length,entries.length);
});
test('college-level topics provide original valid playable examples and checks',()=>{
 assert.ok(THEORY_COURSE.length>=13);
 assert.equal(new Set(THEORY_COURSE.map(c=>c.id)).size,THEORY_COURSE.length);
 for(const chapter of THEORY_COURSE){
  assert.ok(chapter.concepts.length>=4,chapter.id);assert.ok(chapter.questions.length>=2,chapter.id);
  for(const question of chapter.questions)assert.ok(question.correct>=0&&question.correct<question.options.length&&question.explanation);
  for(const example of chapter.examples){
   assert.ok(example.analysis&&example.steps.length>0);
   for(const step of example.steps){
    assert.ok(step.beats>0&&durationGlyph(step.beats));
    assert.ok(step.notes.every(n=>Number.isInteger(n)&&n>=36&&n<=96));
    assert.deepEqual(step.spellings.map(s=>writtenPitch(s).midi),step.notes);
   }
   if(example.meter)assert.ok(Math.abs(example.steps.reduce((a,s)=>a+s.beats,0)%meterBeats(example.meter))<1e-6,example.title);
   assert.equal(scorePages(scoreEntries(example.steps,{key:example.key,meter:example.meter,clef:example.clef})).flat().length,example.steps.length);
  }
 }
});
test('advanced scales and inversions preserve harmonic spelling',()=>{
 assert.deepEqual(scale('D','dorian').map(n=>n.name),['D','E','F','G','A','B','C']);
 assert.deepEqual(scale('A','harmonic minor').map(n=>n.name),['A','B','C','D','E','F','G♯']);
 assert.ok(scalePattern('harmonic minor').includes('augmented second'));
 assert.deepEqual(chordTones('C','Half-diminished 7').map(n=>n.name),['C','E♭','G♭','B♭']);
 assert.deepEqual(chordTones('C','Diminished 7').map(n=>n.name),['C','E♭','G♭','B♭♭']);
 assert.deepEqual(chordTones('C','Dominant 9').map(n=>n.name),['C','E','G','B♭','D']);
 assert.deepEqual(invertVoicing(chordTones('C','Major'),1).map(n=>n.midi),[64,67,72]);
});
