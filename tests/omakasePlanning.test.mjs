import test from 'node:test'
import assert from 'node:assert/strict'
import {service,distances,milesBetween} from '../src/omakasePlanning.js'
const at=(stamp,hours,promo)=>service(hours,promo,new Date(stamp))
test('Denver time, wrapped weeks, closed weekdays and lunch break',()=>{
 const tue='2026-12-22T23:00Z'
 assert.equal(at(tue,'Wed–Sat 5–10 PM').warning,'Closed today')
 assert.match(at(tue,'Tue–Thu and Sun noon–9 PM · Fri–Sat noon–10 PM').warning,/^$/)
 assert.match(at(tue,'Mon–Fri 11:30 AM–2 PM · Sun–Thu 5–9:30 PM').warning,/5:00 PM/)
 assert.equal(at('2026-12-23T03:00Z','Sun–Thu 4–10 PM').warning,'')
 assert.match(at('2026-12-20T19:00Z','Shop Mon–Sat 11 AM–7 PM. Closed Sun.').warning,/Closed today/)
 assert.equal(at('2026-07-14T22:00Z','Daily 4–10 PM').warning,'')
})
test('offers, holidays and date overrides',()=>{
 const hours='Daily 11 AM–9 PM',promo='Happy hour Mon–Fri 3–5 PM'
 assert.ok(at('2026-12-22T23:00Z',hours,promo).offers[0].active)
 assert.ok(!at('2026-12-23T00:00Z',hours,promo).offers[0].active)
 assert.ok(!at('2026-12-20T23:00Z',hours,promo).offers[0].active)
 assert.match(at('2026-12-25T23:00Z',hours).warning,/Holiday/)
 const result=at('2026-12-22T23:00Z',hours+' · 2026-12-22 Closed',promo)
 assert.match(result.warning,/Closed today/)
 assert.ok(!result.offers[0].active)
 assert.match(at('2026-12-22T23:00Z',hours+' · 2026-12-22 5–8 PM').warning,/5:00 PM/)
})
test('route miles by address, then consistent radius fallback if a route fails',async t=>{
 const rows=[{address:'A'},{address:'B'}],cache=new Map([['A',[0,1]],['B',[0,2]]])
 const run=()=>distances([0,0],rows,cache,new AbortController().signal,()=>{})
 const mock=t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>({distances:[[0,1609.344,3218.688]]})}))
 assert.equal((await run()).miles.get('B'),2)
 mock.mock.mockImplementation(async()=>({ok:false}))
 const result=await run()
 assert.equal(result.mode,'straight line')
 assert.equal(Math.round(result.miles.get('A')),69)
 assert.equal(milesBetween([0,0],[0,0]),0)
})
