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
test('planning checks the entire selected day, with optional closed entries and accent-free search',()=>{
 const cafe={...place,name:'Example Café',hours:'Wed–Sun 8 AM–3 PM',promotion:'Wed 8 AM–10 AM breakfast · Fri 11 AM–1 PM lunch · 2026-12-23 winter menu'}
 const draw=(planDate,includeClosed=false)=>diningChoices([cafe],{now,planDate,includeClosed,query:'cafe'}).allowed
 assert.equal(draw('2026-12-22').length,0)
 const closed=draw('2026-12-22',true)[0]
 assert.equal(closed.status,'Tue · Closed')
 assert.equal(closed.offers.length,0)
 const wed=draw('2026-12-23')[0]
 assert.equal(wed.status,'Wed · 8 AM–3 PM')
 assert.equal(wed.offers.length,2)
 assert.ok(wed.offers.every(o=>!o.active))
 assert.equal(draw('2026-12-30')[0].offers.length,1)
 assert.equal(draw('2027-01-08')[0].offers[0].text,'Fri 11 AM–1 PM lunch')
})
test('morning planning includes dinner and both split shifts, live does not',()=>{
 const early=new Date('2026-12-22T14:00Z')
 const live=diningChoices([place],{now:early,includeClosed:true}).allowed[0]
 assert.match(live.status,/Closed now/)
 const day=diningChoices([place],{now:early,planDate:'2026-12-22'}).allowed[0]
 assert.equal(day.status,'Tue · 11 AM–2 PM · 5–9 PM')
})
