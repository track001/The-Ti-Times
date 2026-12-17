import test from 'node:test';
import assert from 'node:assert/strict';
import {flightShareText,dateForText,resolveTripSelection,toggleMapSelection,routeGroups,activeMapFlights,distinctSegments,savedFlightMatches} from '../src/flightShareLogic.js';
const f=(id,from,to,number,departure,arrival,extra={})=>({id,from,to,number,departure,arrival,...extra});
const out=f('f1','DEN','ATL','UA799','2027-02-01T15:00:00Z','2027-02-01T18:20:00Z');
const back=f('f2','ATL','DEN','UA910','2027-02-03T17:00:00Z','2027-02-03T21:05:00Z');
const trip={id:'t1',name:'Private trip name',status:'Booked',traveler:'Private traveler',bookingNote:'Secret confirmation',flights:[back,out]};
const extra={id:'t2',name:'Second trip',status:'Booked',flights:[f('f3','DEN','LAX','UA100','2027-04-01T17:00:00Z','2027-04-01T19:00:00Z')]};
test('copy uses real weekday, airport-local departure and arrival times, and no private record details',()=>{
 const s=flightShareText(trip);
 assert.match(s,/Depart DEN to ATL flight UA799 on 02\/01\/27 \(Mon\), 8:00 AM MST; arrives 1:20 PM EST/);
 assert.match(s,/Return ATL to DEN flight UA910 on 02\/03\/27 \(Wed\), 12:00 PM EST; arrives 2:05 PM MST/);
 assert.ok(!s.includes('Private'));assert.ok(!s.includes('Secret'));
 assert.equal(dateForText('2027-02-02T01:00:00Z','DEN'),'02/01/27 (Mon)');
});
test('overnight arrival and pending trip status are explicit; no placeholder is copied',()=>{
 const s=flightShareText({status:'Awaiting approval',flights:[f('overnight','ATL','FCO','DL123','2027-02-01T23:00:00Z','2027-02-02T10:00:00Z')]});
 assert.match(s,/awaiting approval/);assert.match(s,/arrives 02\/02\/27 \(Tue\), 11:00 AM/);
 assert.equal(flightShareText({flights:[]}), '');
});
test('round trips retain every connection, unrelated travelers are not labeled as return',()=>{
 const r={status:'Booked',flights:[f('a','DEN','ATL','UA101','2027-01-01T15:00:00Z','2027-01-01T19:00:00Z'),f('b','ATL','FCO','UA102','2027-01-01T21:00:00Z','2027-01-02T07:00:00Z'),f('c','FCO','ATL','UA103','2027-01-08T09:00:00Z','2027-01-08T18:00:00Z'),f('d','ATL','DEN','UA104','2027-01-08T20:00:00Z','2027-01-09T00:00:00Z')]};
 const s=flightShareText(r);assert.match(s,/Connect ATL to FCO/);assert.match(s,/Return FCO to ATL/);assert.match(s,/Return connection ATL to DEN/);
 assert.ok(!flightShareText({...trip,flights:[{...out,traveler:'A'},{...back,traveler:'B'}]}).includes('Return ATL'));
});
test('trip mode includes all legs, preserves independently chosen trips and caps three groups',()=>{
 assert.deepEqual(resolveTripSelection(null,trip,[trip,extra]),['t1']);
 assert.deepEqual(resolveTripSelection(['t1','t2'],extra,[trip,extra]),['t1','t2']);
 assert.deepEqual(resolveTripSelection(['t1','missing'],extra,[trip,extra]),['t1']);
 assert.deepEqual(toggleMapSelection(['1','2','3'],'4'),['1','2','3']);
 assert.deepEqual(toggleMapSelection(['1','2','3'],'2'),['1','3']);
 const groups=routeGroups('trips',[trip,extra],['t1','t2'],[]);
 assert.equal(groups.length,2);assert.equal(groups.flatMap(g=>g.flights).length,3);assert.notEqual(groups[0].color,groups[1].color);
 assert.equal(distinctSegments(trip.flights).length,1);
 assert.equal(routeGroups('flights',[trip,extra],[],['f3'])[0].flights[0].number,'UA100');
});
test('live tracking caps at three active verified callsigns across a full trip map',()=>{
 const now=Date.parse('2027-02-01T16:00:00Z');
 const flights=Array.from({length:5},(_,i)=>({...out,id:'f'+i,callsign:'UAL'+(i+1)}));
 flights.push({...back,callsign:'UAL999'});flights.push({...out,id:'dup',callsign:'UAL1'});
 assert.equal(activeMapFlights([{flights}],now).length,3);
 assert.ok(activeMapFlights([{flights}],now).every(f=>f.callsign!=='UAL999'));
});
test('individual flight search only matches saved flights on number, airports and trip name',()=>{
 const now=Date.parse('2027-01-01T00:00:00Z');
 assert.equal(savedFlightMatches([trip,extra],'UA799',now)[0].f.id,'f1');
 assert.equal(savedFlightMatches([trip,extra],'UA 799',now)[0].f.id,'f1');
 assert.equal(savedFlightMatches([trip,extra],'DEN to ATL',now)[0].f.id,'f1');
 assert.equal(savedFlightMatches([trip,extra],'Los Angeles',now)[0].f.id,'f3');
 assert.equal(savedFlightMatches([trip,extra],'Second trip',now)[0].f.id,'f3');
 assert.equal(savedFlightMatches([trip,extra],'not a saved flight',now).length,0);
});
