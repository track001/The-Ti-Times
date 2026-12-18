import test from 'node:test';
import assert from 'node:assert/strict';
import {COLS,ROWS,newGarden,gardenAction,clearRows,fits,ghostPiece,levelFor} from '../src/blockGarden.js';
const rng=()=>.2;
test('game is still until play, can pause and restart',()=>{
 const s=newGarden(rng);
 assert.equal(s.mode,'idle');
 assert.deepEqual(gardenAction(s,'down',rng),s);
 const start=gardenAction(s,'toggle',rng);
 assert.equal(start.mode,'playing');
 const moved=gardenAction(start,'down',rng);
 assert.equal(moved.active.y,start.active.y+1);
 const paused=gardenAction(moved,'toggle',rng);
 assert.equal(paused.mode,'paused');
 assert.equal(gardenAction(paused,'down',rng),paused);
 assert.equal(gardenAction(paused,'new',rng).score,0);
});
test('moving and rotating stay inside the board',()=>{
 let state=gardenAction(newGarden(rng),'toggle');
 for(let i=0;i<30;i++)state=gardenAction(state,'left');
 assert.ok(fits(state.board,state.active));
 for(let i=0;i<4;i++){state=gardenAction(state,'rotate');assert.ok(fits(state.board,state.active))}
 for(let i=0;i<30;i++)state=gardenAction(state,'right');
 assert.ok(fits(state.board,state.active));
});
test('dropping locks the piece and spawns the next shape',()=>{
 const s=gardenAction(newGarden(rng),'toggle'),ghost=ghostPiece(s);
 assert.ok(ghost.y>0);
 const next=gardenAction(s,'drop',rng);
 assert.equal(next.score,5);assert.equal(next.board.flat().filter(Boolean).length,s.active.cells.length);
 assert.ok(fits(next.board,next.active));
});
test('full rows clear; board remains the same size',()=>{
 const board=Array.from({length:ROWS},()=>Array(COLS).fill(null));
 board[ROWS-1].fill('rose');board[ROWS-2].fill('gold');
 const result=clearRows(board);
 assert.equal(result.lines,2);assert.equal(result.board.length,ROWS);assert.equal(result.board.flat().filter(Boolean).length,0);
 assert.equal(levelFor(5),2);
});
test('completing a row scores and removes it',()=>{
 const s=gardenAction(newGarden(rng),'toggle');
 const board=s.board.map(r=>[...r]);board[ROWS-1].fill('blue');board[ROWS-1][0]=board[ROWS-1][1]=null;
 const n=gardenAction({...s,board,active:{cells:[[0,0],[1,0]],x:0,y:0,color:'gold'}},'drop',rng);
 assert.equal(n.lines,1);assert.equal(n.score,105);assert.ok(n.board[ROWS-1].every(x=>!x));
});
