import test from 'node:test'
import assert from 'node:assert/strict'
import {parsePractice,chordMatches} from '../src/practiceNotes.js'
test('practice note spelling, inversions, bounds and unsupported inputs',()=>{
 assert.deepEqual(parsePractice('Gb3 Bb3 Db4'),[54,58,61])
 assert.ok(chordMatches([61,54,58,66]).some(n=>n.endsWith(' Major')))
 assert.deepEqual(chordMatches([60,64]),[])
 for(const text of ['C0','C#8','C4 '.repeat(65),'xyz'])assert.throws(()=>parsePractice(text))
})
