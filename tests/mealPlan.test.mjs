import test from 'node:test'
import assert from 'node:assert/strict'
import {diningChoices} from '../src/diningFilter.js'
import {calendarURL,mealDetails} from '../src/mealPlan.js'
import {service} from '../src/omakasePlanning.js'
const date='2027-02-10'
const cafe={name:'Sample café',hours:'Wed–Sun 8 AM–3 PM',address:'Example Street',promotion:'Wed 10 AM–noon brunch',food_note:'Crêpes',notes:'private reviewer',commute_address:'private origin'}
test('date alone includes lunch, 6 pm removes it in both views',()=>{
 const pick=(planTime,includeClosed=false)=>diningChoices([cafe],{planDate:date,planTime,includeClosed}).allowed
 assert.equal(pick('').length,1)
 assert.equal(pick('14:59').length,1)
 assert.equal(pick('15:00').length,0)
 assert.equal(pick('18:00').length,0)
 assert.equal(pick('18:00',true)[0].eligible,false)
 assert.equal(service(cafe.hours,'',new Date(),date,'18:00').open,false)
 assert.equal(service('Wed 11 AM–2 PM · Wed 5–9 PM','',new Date(),date,'18:00').open,true)
})
test('meal details respect the selected time and omit private data',()=>{
 const text=mealDetails(cafe,date,'11:45')
 assert.match(text,/Crêpes/)
 assert.match(text,/brunch/)
 assert.doesNotMatch(text,/private/)
 assert.doesNotMatch(mealDetails(cafe,date,'12:00'),/brunch/)
 assert.match(mealDetails(cafe,date,'18:00'),/Outside confirmed/)
})
test('Google template carries event details, Mountain time and overnight duration',()=>{
 const p={title:'Soup & sushi',location:'Example St',details:'Menu\nhttps://example.com',plan_date:date,plan_time:'23:30',minutes:90}
 const u=new URL(calendarURL(p))
 assert.equal(u.hostname,'calendar.google.com')
 for(const [k,v] of Object.entries({text:p.title,details:p.details,location:p.location,ctz:'America/Denver',dates:'20270210T233000/20270211T010000'}))assert.equal(u.searchParams.get(k),v)
 assert.equal(calendarURL({...p,plan_time:null}),'')
})
test('seating-only dinner times and late offers use the selected clock time',()=>{
 const seat='Nightly at 5, 7:15, and 9:30 PM'
 assert.equal(service(seat,'',new Date(),date,'18:00').open,false)
 assert.equal(service(seat,'',new Date(),date,'19:15').open,true)
 const late=t=>service('Daily 4–10 PM','Daily from 8:30 PM to close',new Date(),date,t).matchingOffers.length
 assert.equal(late('18:00'),0)
 assert.equal(late('21:00'),1)
})
