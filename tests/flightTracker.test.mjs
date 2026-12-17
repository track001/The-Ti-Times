import {test} from 'node:test';
import assert from 'node:assert/strict';
import {localToUTC,localTime,emptyDesk,normalizeDesk,countdown,layovers,initialSelection,airportPlan,shoreTime,suggestedFlights,stateFor} from '../src/flightTrackerLogic.js';
const f={id:'1',number:'UA123',from:'COS',to:'ORD',departure:'2028-01-04T16:00:00Z',arrival:'2028-01-04T18:15:00Z',callsign:'UAL123'};
const g={id:'2',number:'UA456',from:'ORD',to:'LHR',departure:'2028-01-04T20:00:00Z',arrival:'2028-01-05T04:00:00Z'};
const trip={id:'test',name:'Test',flights:[f,g]};
test('airport time zones, midnight rollover and DST',()=>{assert.equal(localToUTC('2028-01-04T09:00','COS'),'2028-01-04T16:00:00.000Z');assert.equal(localToUTC('2028-01-05T04:00','LHR'),'2028-01-05T04:00:00.000Z');assert.throws(()=>localToUTC('2028-03-12T02:30','COS'));assert.throws(()=>localToUTC('2028-11-05T01:30','COS'));assert.match(localTime(f.departure,'COS'),/9:00/);});
test('countdown expires after the final arrival',()=>{assert.equal(countdown(trip,Date.parse(f.departure)-60000),'0d 0h 1m');assert.equal(countdown(trip,Date.parse(f.departure)),'Trip in progress');assert.equal(countdown(trip,Date.parse(g.arrival)),null);});
test('layovers and leaving time use UTC, conservative buffers',()=>{const l=layovers(trip.flights)[0];assert.equal(l.minutes,105);assert.equal(shoreTime(l,emptyDesk()),0);assert.equal(airportPlan(f,emptyDesk(),trip).leave,'2028-01-04T12:25:00.000Z');});
test('maximum three selected, active before future; no stale active flight',()=>{const now=Date.parse('2028-01-04T17:00Z');assert.equal(stateFor(f,now),'Scheduled flight window');assert.deepEqual(initialSelection([g,f],now),['1','2']);assert.deepEqual(initialSelection([f,g],Date.parse('2028-01-05T05:00Z')),[]);assert.equal(initialSelection(Array.from({length:5},(_,i)=>({...g,id:String(i)})),now).length,3);});
test('import validation and private trip matches',()=>{const d=normalizeDesk({...emptyDesk(),trips:[trip]});assert.equal(d.trips[0].flights.length,2);assert.equal(suggestedFlights(d.trips[0].flights,{number:'ua123'}).length,1);assert.throws(()=>normalizeDesk({...d,version:2}));assert.throws(()=>normalizeDesk({...d,trips:[{...trip,flights:[{...f,from:'ZZZ'}]}]}));});
test('planning before purchase, travelers, and safe calendar links',async()=>{const {calendarFlightURL,calendarTripURL}=await import('../src/flightTrackerLogic.js');const t=normalizeDesk({...emptyDesk(),trips:[{id:'p',name:'Later trip',traveler:'Luci',startDate:'2028-02-01',endDate:'2028-02-04',status:'Planned',flights:[]}]}).trips[0];assert.equal(t.traveler,'Luci');assert.ok(countdown(t,Date.parse('2028-01-01')));assert.match(calendarTripURL(t),/dates=20280201%2F20280205/);assert.match(calendarFlightURL(f,'Luci'),/20280104T160000Z%2F20280104T181500Z/);assert.throws(()=>normalizeDesk({...emptyDesk(),trips:[{id:'p',flights:[]}]}));});
test('calendar routes can prefill a flight number, ticket-clock hints and airport-local dates',async()=>{
 const {parseTravelHint,hintSaved}=await import('../src/flightDiscovery.js');
 const h=parseTravelHint({id:'calendar-1',summary:'UA98 2235 LAX to 0730 MEL',start:{dateTime:'2027-04-29T04:35:00Z'},end:{dateTime:'2027-04-29T21:30:00Z'}},'calendar');
 assert.equal(h.number,'UA98');assert.equal(h.from,'LAX');assert.equal(h.to,'MEL');assert.equal(h.dep,'2027-04-28T22:35');assert.equal(h.arr,'2027-04-30T07:30');
 assert.equal(hintSaved(h,[{number:'UA98',from:'LAX',to:'MEL',departure:'2027-04-29T05:35:00Z'}]),true);
});
test('route-only calendar and task hints never invent a flight number or treat task due date as departure',async()=>{
 const {parseTravelHint,mergeHints}=await import('../src/flightDiscovery.js');
 const h=parseTravelHint({id:'t',title:'Book flight Denver to Seattle',due:'2027-02-01T00:00:00Z'},'task');
 assert.equal(h.from,'DEN');assert.equal(h.to,'SEA');assert.equal(h.number,'');assert.equal(h.dep,'');assert.equal(h.dateHint,'');
 assert.match(h.timeHint,/reminder/);
 const c=parseTravelHint({id:'e',summary:'COS → SEA',start:{date:'2027-03-01'}},'calendar');
 assert.equal(c.number,'');assert.equal(c.dateHint,'2027-03-01');assert.equal(c.dep,'');
 assert.equal(parseTravelHint({title:'buy groceries',notes:'personal information'},'task'),null);
 assert.equal(mergeHints([h,h,c],[]).length,2);
});
test('overhead classification uses horizontal distance and only estimates close passes',async()=>{
 const {aircraftPass,projectPosition,coarseArea,addObservedTrail}=await import('../src/aircraftSpotterLogic.js');
 const now=Date.now(),center={lat:39.01234,lon:-104.98764};
 assert.deepEqual(coarseArea(center),{lat:39,lon:-105});
 const west=projectPosition(center,270,20);const towards={...west,callsign:'UAL123',track:90,speed:300,observed:now};
 const next=aircraftPass(towards,center,now);assert.equal(next.status,'Passing nearby soon');assert.ok(next.minutes>3&&next.minutes<5);
 assert.equal(aircraftPass({...towards,track:270},center,now).status,'May have just passed');
 assert.equal(aircraftPass({...center,track:180,speed:300,observed:now},center,now).status,'Nearly overhead');
 assert.equal(aircraftPass({...towards,observed:now-200000},center,now),null);
 const far=projectPosition(center,270,52);assert.equal(aircraftPass({...far,track:0,speed:300,observed:now},center,now).status,'Nearby');
 let trail=addObservedTrail({},[towards],now);trail=addObservedTrail(trail,[{...towards,lat:towards.lat+.01,observed:now+60000}],now+60000);assert.equal(trail.UAL123.length,2);
});

import {tripOverview} from '../src/flightTrackerLogic.js';
import {matchPublicRoutes} from '../supabase/functions/newspaper-nearby-aircraft/routeEnrichment.mjs';
test('countdown identifies outbound long stay instead of a misleading round-trip loop',()=>{
 const trip={flights:[{from:'COS',to:'ATL',departure:'2027-01-01T10:00:00Z',arrival:'2027-01-01T13:00:00Z'},{from:'ATL',to:'CTA',departure:'2027-01-01T15:00:00Z',arrival:'2027-01-02T03:00:00Z'},{from:'CTA',to:'COS',departure:'2027-01-10T07:00:00Z',arrival:'2027-01-10T22:00:00Z'}]};
 assert.deepEqual(tripOverview(trip),{from:'COS',to:'CTA',departure:trip.flights[0].departure,mainStop:true});
 assert.equal(tripOverview({flights:[trip.flights[0]]}).to,'ATL');
 assert.equal(tripOverview({flights:[]}),null);
});
test('route enrichment only attaches plausible unique matches to filtered aircraft',()=>{
 const flights=[{callsign:'UAL123',lat:39,lon:-104},{callsign:'DAL456',lat:39,lon:-105}];
 const airport=(iata,lat,lon)=>({iata,lat,lon,name:iata+' Airport',location:iata});
 const valid={callsign:'UAL123',_airports:[airport('DEN',39,-104),airport('SEA',47,-122)],plausible:true};
 const notPlausible={...valid,callsign:'DAL456',plausible:false};
 const other={...valid,callsign:'PRIVATE1'};
 const enlivened=matchPublicRoutes(flights,[valid,notPlausible,other]);
 assert.equal(enlivened[0].route.airports[1].code,'SEA');
 assert.equal(enlivened[1].route,undefined);
 assert.equal(enlivened.length,2);
 assert.equal(matchPublicRoutes(flights,[valid,{...valid,_airports:[airport('DEN',39,-104),airport('COS',38,-104)]}])[0].route,undefined);
 assert.equal(matchPublicRoutes(flights,[{...valid,_airports:[airport('DEN',39,-104),airport('SEA',999,-122)]}])[0].route,undefined);
 assert.deepEqual(matchPublicRoutes(flights,null),flights);
});
