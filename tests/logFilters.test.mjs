import test from 'node:test'
import assert from 'node:assert/strict'
import {localDay,matchesLog} from '../src/logFilters.js'
test('Mountain dates include the entire last day, including the fall clock change',()=>{
 for(const time of ['2026-11-01T06:00:00Z','2026-11-02T06:59:59Z']){
  assert.equal(localDay(time),'2026-11-01')
  assert.ok(matchesLog('alex NOVEMBER bug 2026-11','2026-11-01','2026-11-01',time,['Alex@example.org','Bug','Intro\nNovember issue']))
 }
 assert.equal(matchesLog('','', '2026-11-01','2026-11-02T07:00:00Z',[]),false)
 assert.equal(matchesLog('fix','','',null,['Bug']),false)
})
