import test from 'node:test'
import assert from 'node:assert/strict'
import {issueWeek,currentShort} from '../src/weekly.js'
test('unwatched shorts stay put and missed weeks never skip ahead',()=>{
 const week=issueWeek(new Date('2026-12-28T06:59Z'))
 assert.equal(issueWeek(new Date('2026-12-28T07:00Z')),week+1)
 assert.equal(currentShort({index:4},week+7,10).index,4)
 const saved={index:4,watched:week}
 assert.deepEqual(currentShort(saved,week,10),{index:4,done:true})
 assert.deepEqual(currentShort(saved,week+7,10),{index:5,done:false})
 assert.deepEqual(currentShort({index:9,watched:week},week+7,10),{index:9,done:true})
})
