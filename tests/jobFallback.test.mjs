import assert from 'node:assert/strict'
import test from 'node:test'
import {loadBoards} from '../src/toolbelt/boards.js'
test('separate primary and fallback, reject invalid data, stop at coverage target',async()=>{
 const called=[]
 const d=await loadBoards([['a','A'],['b','B'],['c','C']],[['b','B'],['d','D'],['e','E'],['f','F']],async url=>{
 const id=url.split('/').at(-2);called.push(id)
 if(id==='a')throw Error('offline')
 if(id==='c')return {}
 return {jobs:[{title:'Engineer',absolute_url:'https://example.org/'+id}]}
 })
 assert.deepEqual(d.direct,['B'])
 assert.deepEqual(d.backup,['D','E'])
 assert.deepEqual(d.missing,['A','C'])
 assert.deepEqual(called,['a','b','c','d','e'])
 assert.equal(d.jobs.length,3)
})
test('successful boards do not trigger extra requests',async()=>{
 const d=await loadBoards([['a','A']],[['b','B']],async()=>({jobs:[]}))
 assert.deepEqual(d.backup,[])
 assert.deepEqual(d.direct,['A'])
})