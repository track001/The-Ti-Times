import {test} from 'node:test';
import assert from 'node:assert/strict';
import {coachEvent,beatRecord} from '../src/blockCoach.js';
test('coach celebrates earned scoring events only',()=>{assert.match(coachEvent({label:'Tetris · four-line clear'}),/Tetris/);assert.match(coachEvent({label:'T-spin'}),/T-spin/);assert.match(coachEvent({label:'2 combo'}),/combo/);assert.match(coachEvent({label:'Perfect clear'}),/Perfect clear/);assert.equal(coachEvent(null),'')});
test('record requires an actual previous positive score and strictly exceeds it',()=>{assert.equal(beatRecord(10,0),false);assert.equal(beatRecord(100,100),false);assert.equal(beatRecord(101,100),true);assert.equal(beatRecord(100,undefined),false)});
