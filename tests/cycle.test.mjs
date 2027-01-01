import test from 'node:test'
import assert from 'node:assert/strict'
import {grid,monthStep,anniversary,runs,shift} from '../src/cycleDates.js'
test('period spans years, excludes spotting and unknown days',()=>{
 const days={'2024-12-30':{flow:'Period'},'2024-12-31':{flow:'Medium'},'2025-01-01':{flow:'Light'},'2025-01-02':{flow:'Spotting'},'2025-01-04':{flow:'Heavy'}}
 assert.deepEqual(runs(days).map(r=>r.length),[1,3])
 assert.equal(monthStep('2025-01',-1),'2024-12')
 assert.ok(grid('2025-01').includes('2024-12-31'))
 assert.equal(shift('2024-03-10',1),'2024-03-11')
 assert.equal(anniversary('2024-02-29',5),'2029-02-28')
})
