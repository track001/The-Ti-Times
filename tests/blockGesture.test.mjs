import {test} from 'node:test';
import assert from 'node:assert/strict';
import {beginGesture,moveGesture,holdGesture,endGesture,HOLD_MS} from '../src/blockGesture.js';
test('tap rotates once and small jitter is still a tap',()=>{let g=beginGesture(50,50,20);g=moveGesture(g,54,52).gesture;assert.deepEqual(endGesture(g),['cw'])});
test('drag tracks each column in both directions, never rotates on release',()=>{let g=beginGesture(100,100,20);let n=moveGesture(g,151,102);assert.deepEqual(n.actions,['right','right','right']);n=moveGesture(n.gesture,79,102);assert.deepEqual(n.actions,['left','left','left','left']);assert.deepEqual(endGesture(n.gesture),[])});
test('long press holds exactly once, subsequent motion or release cannot rotate',()=>{assert.ok(HOLD_MS>=350);let h=holdGesture(beginGesture(0,0,20));assert.deepEqual(h.actions,['hold']);assert.deepEqual(holdGesture(h.gesture).actions,[]);assert.deepEqual(moveGesture(h.gesture,100,0).actions,[]);assert.deepEqual(endGesture(h.gesture),[])});
test('downward swipe soft drops and upward swipe cancels, moving never holds',()=>{let g=beginGesture(0,0,20);let n=moveGesture(g,1,61);assert.deepEqual(n.actions,['soft','soft','soft']);assert.deepEqual(holdGesture(n.gesture).actions,[]);assert.deepEqual(endGesture(n.gesture),[]);assert.deepEqual(endGesture(moveGesture(g,0,-50).gesture),[])});
