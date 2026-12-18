import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DINING_POOL,weeklyDiningPicks} from '../src/diningPicks.js';
import {reservationInfo,restaurantQueries,matchingDiningEvent,mergeDiningMatches,diningSearchWindow,reservationCalendarURL} from '../src/diningBookingLogic.js';

const pick=DINING_POOL.find(p=>p.name==='Guard & Grace');
const event={id:'123',iCalUID:'abc',status:'confirmed',summary:'Dinner at Guard and Grace',start:{dateTime:'2026-12-22T19:00:00-07:00'}};
const now=new Date('2026-12-18T15:00:00Z');
test('all weekly picks have official reservation/contact links and phone fallback',()=>{
 for(const p of DINING_POOL){const info=reservationInfo(p);assert.equal(new URL(info.url).protocol,'https:');assert.match(info.phone,/^\d{10}$/);assert.ok(restaurantQueries(p).length)}
 assert.equal(reservationInfo({name:'Kizaki'}),null);assert.deepEqual(restaurantQueries({name:'Kizaki'}),[]);
});
test('calendar match recognizes names in summary, location or description without exposing raw details',()=>{
 const match=matchingDiningEvent(pick,event,'Shared calendar');
 assert.equal(match.start,event.start.dateTime);assert.equal(match.explicit,false);
 assert.equal(match.calendarName,'Shared calendar');
 assert.equal(Object.hasOwn(match,'summary'),false);
 assert.ok(matchingDiningEvent(pick,{...event,summary:'Dinner',location:'Guard & Grace'},'Shared'));
 assert.ok(matchingDiningEvent(pick,{...event,summary:'Dinner',description:'Guard and Grace'},'Shared'));
 assert.equal(matchingDiningEvent(pick,{...event,summary:'Unrelated event'},'Shared'),null);
 assert.equal(matchingDiningEvent(pick,{...event,summary:'Restaurant reservation: Guard & Grace'},'Shared').explicit,true);
 assert.equal(mergeDiningMatches([match,match]).length,1);
});
test('private, cancelled, and protected surprise events cannot appear in reservations',()=>{
 for(const e of [{...event,visibility:'private'},{...event,visibility:'confidential'},{...event,status:'cancelled'},{...event,description:'Instead of Guard and Grace, Kizaki surprise'}])assert.equal(matchingDiningEvent(pick,e,'Shared'),null);
 assert.equal(matchingDiningEvent({name:'Kizaki'},{...event,summary:'Kizaki'},'Shared'),null);
});
test('calendar template is only available after confirmed booking and valid Mountain Time date and party fields',()=>{
 const input={date:'2026-12-23',time:'19:30',duration:'120',party:'2',confirmed:true};
 const url=new URL(reservationCalendarURL(pick,input,now));
 assert.equal(url.origin,'https://calendar.google.com');
 assert.equal(url.searchParams.get('action'),'TEMPLATE');
 assert.equal(url.searchParams.get('dates'),'20261223T193000/20261223T213000');
 assert.equal(url.searchParams.get('ctz'),'America/Denver');
 assert.equal(url.searchParams.get('location'),pick.address);
 assert.match(url.searchParams.get('details'),/Party of 2/);
 for(const invalid of [{confirmed:false},{date:'2026-02-30'},{date:'2027-02-30'},{time:'24:00'},{time:''},{party:'0'},{duration:'0'}])assert.equal(reservationCalendarURL(pick,{...input,...invalid},now),'');
 assert.equal(reservationCalendarURL({name:'Kizaki'},input,now),'');
 assert.equal(new URL(reservationCalendarURL(pick,{...input,time:'23:30'},now)).searchParams.get('dates'),'20261223T233000/20261224T013000');
});
test('lookup is bounded, opt-in and read only; shared calendar support does not request new scopes',()=>{
 const range=diningSearchWindow(now);assert.equal(Date.parse(range.timeMax)-Date.parse(range.timeMin),90*86400000);
 const file=readFileSync(new URL('../src/DiningReservations.jsx',import.meta.url),'utf8');
 assert.match(file,/minAccessRole:'reader'/);assert.match(file,/calendarName\(c\).trim\(\).toLowerCase\(\)==='camendar'/);
 assert.match(file,/signal:AbortSignal.any/);assert.match(file,/credentials:'omit'/);assert.doesNotMatch(file,/method:\s*['"]POST/);
 assert.doesNotMatch(file,/localStorage|sessionStorage|accountStorage\.setItem/);
 assert.match(file,/Check weekly picks/);assert.match(file,/The restaurant confirmed this reservation/);
 assert.equal(weeklyDiningPicks(now).length,6);
});
