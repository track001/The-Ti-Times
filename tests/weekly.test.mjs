import test from 'node:test'
import assert from 'node:assert/strict'
import {currentShort,markWatched,shorts} from '../src/weekly.js'
test('advance one per click and preserve the next unwatched short across reloads',()=>{
 const count=shorts.length
 let state=currentShort(null,count)
 for(let index=0;index<count;index++){
  assert.deepEqual(state,{index,done:false})
  state=currentShort(JSON.parse(JSON.stringify(markWatched(index,count))),count)
 }
 assert.deepEqual(state,{index:count-1,done:true})
})
test('a watched short saved by the weekly player advances exactly once',()=>{
 assert.deepEqual(currentShort({index:4,watched:2970},10),{index:5,done:false})
 assert.deepEqual(currentShort({index:4,watched:null},10),{index:4,done:false})
 assert.deepEqual(currentShort({index:9,watched:2970},10),{index:9,done:true})
})
