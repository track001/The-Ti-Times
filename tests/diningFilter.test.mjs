import test from 'node:test'
import assert from 'node:assert/strict'
import {diningChoices} from '../src/diningFilter.js'
import {keyFor,rollThree} from '../src/diningPitch.js'
const place={name:'Example',area:'Denver',region:'CO',hours:'Mon–Fri 11 AM–2 PM · Tue–Thu 5–9 PM',address:'A',commute_address:'A',commute_miles:65}
const now=new Date('2026-12-23T00:00Z')
const count=(stamp,extra={})=>diningChoices([{...place,...extra}],{now:new Date(stamp)}).allowed.length
test('check Denver hours on every roll, including break and exact closing minute',()=>{
 assert.equal(count('2026-12-22T20:59Z'),1)
 assert.equal(count('2026-12-22T21:00Z'),0)
 assert.equal(count('2026-12-23T00:00Z'),1)
 assert.equal(count('2026-12-23T04:00Z'),0)
 assert.equal(count('2026-12-20T20:00Z'),0)
 assert.equal(count('2026-12-22T20:00Z',{hours:'Daily 7 AM–4 PM · 2026-12-22 Closed'}),0)
 assert.equal(count('2026-12-25T20:00Z',{hours:'Daily 7 AM–4 PM'}),0)
 assert.equal(count('2026-12-25T20:00Z',{hours:'Daily 7 AM–4 PM · 2026-12-25 noon–2 PM'}),1)
 assert.equal(count('2026-12-22T20:00Z',{hours:''}),0)
})
test('same radius from downtown or a custom start, no substitution for a missing route',()=>{
 const find=(opts)=>diningChoices([place],{now,limit:5,...opts}).allowed.length
 assert.equal(find({}),0)
 assert.equal(find({limit:65}),1)
 assert.equal(find({route:{miles:new Map([['A',5]])}}),1)
 assert.equal(find({route:{miles:new Map()},limit:100}),0)
})
test('both reviews and undated or dated journal visits count, no closed fillers',()=>{
 const pool=[place,{...place,name:'Closed',hours:'Wed 5–6 PM'},{...place,name:'Unknown',hours:null}]
 const picks=opts=>rollThree(diningChoices(pool,{now,include:false,...opts}).allowed)
 assert.equal(picks({}).length,1)
 assert.equal(picks({ratings:[{place_key:keyFor(place),rating:3}]}).length,0)
 for(const flag of [{visit_date:'2026-11-27'},{tried_undated:true},{newspaper_omakase_ratings:[{rating:10}]}]){
  assert.equal(picks({visits:[{...place,...flag}]}).length,0)
  assert.equal(picks({visits:[{...place,...flag}],include:true}).length,1)
 }
})
