import test from 'node:test';
import assert from 'node:assert/strict';
import {parseFAA,parseState} from '../supabase/functions/newspaper-flight-alerts/sources.mjs';
import {tripDates,tripAlerts} from '../src/flightAlertLogic.js';
const now=Date.parse('2027-01-01T16:00:00Z'),stamp=new Date(now).toISOString();
const trip={flights:[{from:'SEA',to:'HND',departure:'2027-01-02T01:00:00Z',arrival:'2027-01-02T13:00:00Z'},{from:'HND',to:'SEA',departure:'2027-01-15T02:00:00Z',arrival:'2027-01-15T14:00:00Z'}]};
const faaXML=(reason='Ground Stop Programs',airport='SEA',date=new Date(now).toUTCString())=>'<AIRPORT_STATUS_INFORMATION><Update_Time>'+date+'</Update_Time><Delay_type><Name>'+reason+'</Name><Ground_Stop_List><Program><ARPT>'+airport+'</ARPT><Reason>Weather &amp; equipment</Reason><End_Time>18:00 UTC</End_Time></Program></Ground_Stop_List></Delay_type></AIRPORT_STATUS_INFORMATION>';
const state=(level=2)=>({ok:true,checkedAt:stamp,rows:[{country:'Japan',level,levelText:'Level '+level,date:'01/01/2027',url:'https://travel.state.gov/'}]});
test('date range uses airport local dates and inclusive calendar-day count',()=>{assert.deepEqual(tripDates(trip),{start:'2027-01-01',end:'2027-01-15',days:15,label:'01/01 (Fri) to 01/15 (Fri)'});assert.equal(tripDates({startDate:'2026-12-31',endDate:'2027-01-01',flights:[]}).label,'12/31/26 (Thu) to 01/01/27 (Fri)')});
test('FAA matches route airports and not unrelated stop notices',()=>{const f=parseFAA(faaXML(),now);assert.equal(f.rows[0].reason,'Weather & equipment');assert.equal(tripAlerts(trip,{faa:f,state:state()},now).faa.status,'red');assert.equal(tripAlerts(trip,{faa:parseFAA(faaXML('Ground Stop Programs','ORD'),now),state:state()},now).faa.status,'green');assert.equal(tripAlerts(trip,{faa:parseFAA(faaXML('Ground Delay Programs'),now)},now).faa.status,'yellow')});
test('stale, missing and malformed FAA feeds never appear green',()=>{assert.throws(()=>parseFAA(faaXML('Ground Stops','SEA',new Date(now-3600000).toUTCString()),now));assert.throws(()=>parseFAA('<html>error</html>',now));assert.equal(tripAlerts(trip,null,now).faa.status,'yellow');assert.equal(tripAlerts(trip,{faa:{ok:true,checkedAt:stamp,publishedAt:'bad',rows:[]}},now).faa.status,'yellow');assert.equal(tripAlerts(trip,{faa:parseFAA(faaXML(),now)},now+21*60000).faa.status,'yellow')});
test('country advisory levels are explicit and incomplete matches are never green',()=>{for(const [level,expected] of [[1,'green'],[2,'yellow'],[3,'red'],[4,'red']])assert.equal(tripAlerts(trip,{state:state(level)},now).advisory.status,expected);assert.equal(tripAlerts(trip,{state:{ok:true,checkedAt:stamp,rows:[]}},now).advisory.status,'yellow');assert.equal(tripAlerts(trip,{state:state(1)},now+16*60000).advisory.status,'yellow')});
test('State Department parser requires full table and validated links',()=>{const row=(i)=>'<tr><td><a href="/en/international-travel/country-information/country-'+i+'.html">Country '+i+'</a></td><td>Level 2: Exercise increased caution</td><td>CRIME (C)</td><td>01/01/2027</td></tr>';const html='<table>'+Array.from({length:110},(_,i)=>row(i)).join('')+'</table>';assert.equal(parseState(html,now).rows.length,110);const liveLayout=html.replaceAll('<td><a href','<th scope="row" data-label="Destination"><a href').replaceAll('</a></td>','</a></th>');assert.equal(parseState(liveLayout,now).rows.length,110);assert.throws(()=>parseState(row(1),now));assert.throws(()=>parseState(html.replaceAll('href="/','href="https://evil.example/'),now))});

test('matches the official UK destination name',()=>{const uk={flights:[{from:'SEA',to:'LHR'}]};assert.equal(tripAlerts(uk,{state:{ok:true,checkedAt:stamp,rows:[{country:'United Kingdom of Great Britain and Northern Ireland',level:2}]}},now).advisory.rows[0].level,2)});

test('Italy Level 2 fallback is dated, route-specific and superseded by live advisories',()=>{
 const italy={flights:[{from:'ATL',to:'FCO'},{from:'FCO',to:'CTA'}]};
 const fallback=tripAlerts(italy,null,now).advisory;
 assert.equal(fallback.status,'yellow');
 assert.match(fallback.headline,/Italy.*Level 2.*last verified/);
 assert.equal(fallback.rows.length,1);
 assert.equal(fallback.rows[0].snapshot,true);
 assert.equal(fallback.rows[0].date,'September 10, 2026');
 assert.equal(fallback.rows[0].verifiedOn,'December 17, 2026');
 assert.equal(fallback.checked,null);
 assert.equal(tripAlerts(trip,null,now).advisory.rows[0].snapshot,undefined);
 const current=level=>({state:{ok:true,checkedAt:stamp,rows:[{country:'Italy',level,levelText:'Level '+level,date:'January 1, 2027',url:'https://travel.state.gov/'}]}});
 for(const [level,status] of [[1,'green'],[2,'yellow'],[3,'red'],[4,'red']]){
  const result=tripAlerts(italy,current(level),now).advisory;
  assert.equal(result.status,status);
  assert.equal(result.rows[0].snapshot,undefined);
  assert.equal(result.rows[0].level,level);
 }
 assert.equal(tripAlerts(italy,current(1),now+16*60000).advisory.rows[0].snapshot,true);
 assert.equal(tripAlerts(italy,{state:state()},now).advisory.rows[0].snapshot,true);
});
