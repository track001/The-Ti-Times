import test from 'node:test'
import assert from 'node:assert/strict'
import {ordered} from '../src/adminOrder.js'
test('admin sorts and filters labels before paging',()=>{
 const rows=['Idea','Bug','Question','Dev note'].map((category,i)=>({id:i,category,message:i===1?'[Critical] Crash':i===2?'Password reset':'Example',section:'Testing',created_at:'2026-01-0'+(i+1)}))
 const ids=(sort,filter='')=>ordered(rows,sort,filter,{3:['Security']}).map(x=>x.id)
 assert.deepEqual(ids('Newest'),[3,2,1,0])
 assert.deepEqual(ids('Oldest'),[0,1,2,3])
 assert.deepEqual(ids('Critical'),[1,3,2,0])
 assert.deepEqual(ids('Newest','Security'),[3,2])
 assert.deepEqual(ids('Newest','Bug'),[1])
 assert.deepEqual(ids('Newest','Feature request'),[0])
})
