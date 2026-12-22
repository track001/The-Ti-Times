import {localSun} from '../src/meadowSun.js'
import assert from 'node:assert/strict'
import test from 'node:test'
const co={zone:'America/Denver',lat:38.81,lon:-104.84}
test('Colorado Springs winter daylight and twilight, even without forecast data',()=>{
 const s=localSun(new Date('2026-12-22T14:10Z'),co)
 for(const [time,expected] of [[s.dawn,404],[s.rise,434],[s.set,1001],[s.dusk,1031]])assert.ok(Math.abs(time-expected)<=2)
 assert.equal(s.light,'sunrise')
 assert.equal(s.up,false)
 const forecast={daily:{sunrise:['2026-12-22T07:14'],sunset:['2026-12-22T16:41']}}
 for(const [utc,light,up] of [['13:30','night',false],['14:14','sunrise',true],['19:30','day',true],['23:44','sunset',false],['00:15','night',false]]){
  const result=localSun(new Date('2026-12-22T'+utc+'Z'),co,forecast)
  assert.equal(result.light,light)
  assert.equal(result.up,up)
 }
})
test('uses the selected city date across midnight and DST',()=>{
 const tokyo=localSun(new Date('2026-12-22T18:00Z'),{zone:'Asia/Tokyo',lat:35.68,lon:139.65})
 assert.equal(tokyo.date,'2026-12-23')
 assert.equal(tokyo.light,'night')
 const summer=localSun(new Date('2026-06-22T01:00Z'),co)
 assert.equal(summer.light,'day')
 assert.equal(summer.minute,1140)
})
