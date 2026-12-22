import test from 'node:test'
import assert from 'node:assert/strict'
import {COURSES,applyQubitGate,probabilityOne} from '../src/learningTracksData.js'
test('every lesson has a correct answer and HTTPS source',()=>{for(const c of Object.values(COURSES))for(const l of c.lessons){assert(l[5][l[6]]);assert(l[7]);assert(l[8].startsWith('https://'))}})
test('H then H restores zero and X flips it',()=>{const h=applyQubitGate([1,0],'H');assert(Math.abs(probabilityOne(h)-.5)<1e-12);assert(probabilityOne(applyQubitGate(h,'H'))<1e-12);assert.equal(probabilityOne(applyQubitGate([1,0],'X')),1);assert(probabilityOne(applyQubitGate(applyQubitGate(h,'Z'),'H'))>.999)})
