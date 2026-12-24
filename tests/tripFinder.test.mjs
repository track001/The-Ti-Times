import {test} from 'node:test';
import assert from 'node:assert/strict';
import {uniqueHotelRows,isPastFlight} from '../src/tripFinderLogic.js';
const hotel=(name,person,own,extra={})=>({kind:'Hotels',entry:{name,...extra},person,start:'2027-02-07',end:'2027-02-19',index:name,t:{id:own?'shared':'private'},own});
test('same traveler and hotel dates display once without deleting either booking',()=>{
 const primary=hotel('Example Hotel','Ti',true,{airport:'CTA',approval:'Confirmed'}),copy=hotel('example hotel','Ti',false,{price:'100',confirmation:'ABC'});
 const result=uniqueHotelRows([copy,primary]);assert.equal(result.length,1);assert.equal(result[0].entry.airport,'CTA');assert.equal(result[0].entry.approval,'Confirmed');assert.equal(result[0].entry.price,'100');assert.equal(result[0].linkedTrips.length,1);assert.equal(copy.entry.airport,undefined);
});
test('distinct travelers, dates, confirmations and pending stops stay separate',()=>{
 const a=hotel('Example','Ti',true,{confirmation:'ABC'});
 const b=hotel('Example','Ti',false,{confirmation:'DEF'});
 assert.equal(uniqueHotelRows([a,b,hotel('Example','Cameron',false),{...a,start:'2027-02-08'},{...a,entry:{...a.entry,key:'pending'}}]).length,5);
});
test('past flight means arrival schedule before now, not confirmed landed',()=>{
 const now=Date.parse('2026-12-24T12:00Z');assert.equal(isPastFlight({kind:'Flights',entry:{arrival:'2026-12-23T22:00Z'}},now),true);assert.equal(isPastFlight({kind:'Flights',entry:{arrival:'2027-01-02T22:00Z'}},now),false);assert.equal(isPastFlight({kind:'Hotels',entry:{}},now),false);
});
