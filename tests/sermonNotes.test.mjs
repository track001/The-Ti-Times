import test from 'node:test';
import assert from 'node:assert/strict';
import {readNote,setupNote,noteFingerprint,discordText,discordParts,noteHasContent,noteKey} from '../src/sermonNotesLogic.js';
const sermon={id:'809978',date:'2026-12-20',title:'God With Us - Part 4',noteTitle:'In the Waiting',speaker:'Justin Terry',scriptures:[{reference:'Luke 2:22-38',code:'LUK.2.22-38'}],prompts:[{id:'blank-1',cue:'A ____ in the journey'}]};
test('note entry binds date, speaker, scripture, and individual blank answers',()=>{
 const n=setupNote(sermon);
 n.answers[0].answer='hope';
 n.answers.push({id:'custom-1',cue:'My prompt',answer:'Patience'});
 n.notes='A personal note';
 n.reflection='My reflection';
 assert.equal(noteKey(n.id),'ti-church-note:809978');
 const text=discordText(n);
 for(const val of ['Sunday, December 20, 2026','Justin Terry','In the Waiting','Luke 2:22-38','A **hope** in the journey','My prompt: Patience','A personal note','My reflection'])assert.ok(text.includes(val),val);
 assert.equal(noteHasContent(n),true);
 assert.deepEqual(readNote(JSON.stringify(n)),n);
});
test('new public cues do not erase answers or a user-entered speaker',()=>{
 const n=setupNote(sermon);n.answers[0].answer='My answer';n.answers[0].customCue='My wording ____';n.speaker='My correction';n.answers.push({id:'custom-1',cue:'Own prompt',answer:'Own answer'});
 const updated=setupNote({...sermon,prompts:[{id:'blank-1',cue:'New short cue ____'},{id:'blank-2',cue:'____'}]},n);
 assert.equal(updated.speaker,'My correction');
 assert.equal(updated.answers[0].answer,'My answer');
 assert.equal(updated.answers[0].customCue,'My wording ____');
 assert.ok(discordText(updated).includes('My wording **My answer**'));
 assert.equal(updated.answers[1].id,'blank-2');
 assert.equal(updated.answers[2].answer,'Own answer');
 assert.equal(noteFingerprint({...updated,updatedAt:'2026-12-21'}),noteFingerprint(updated));
 assert.equal(readNote('invalid'),null);
});
test('Discord pieces retain all text without exceeding the conservative length',()=>{
 const value=('Long note with a sentence.\n').repeat(100)+'🎵';
 const chunks=discordParts(value,100);
 assert.ok(chunks.length>1);
 assert.ok(chunks.every(p=>p.length<=100));
 assert.equal(chunks.join(''),value);
});

test('saved archive retains a verified video ID for playback after feed rotation',()=>{
 const note=setupNote({...sermon,videoId:'meT5XdoK33I'});
 assert.equal(readNote(JSON.stringify(note)).videoId,'meT5XdoK33I');
 assert.equal(setupNote(sermon,note).videoId,'meT5XdoK33I');
 assert.equal(setupNote({...sermon,videoId:'https://example.test'}).videoId,undefined);
});
