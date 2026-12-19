import test from 'node:test';
import assert from 'node:assert/strict';
import {privateDocURL,tripAirports,tripCarriers,connectionAdvice,LOUNGES,AIRLINES} from '../src/travelDeskData.js';
test('only canonical HTTPS Google Docs links accepted',()=>{
 const id='fictional_test_doc_id_0123';
 assert.equal(privateDocURL('https://docs.google.com/document/d/'+id+'/edit?usp=sharing#foo'),'https://docs.google.com/document/d/'+id+'/edit');
 for(const url of ['javascript:alert(1)','https://evil.test/document/d/'+id,'http://docs.google.com/document/d/'+id,'https://docs.google.com@evil.test/document/d/'+id,'https://docs.google.com/document/d/'+id+'/pub','https://docs.google.com/document/d/e/'+id+'/pub','https://user:password@docs.google.com/document/d/'+id])assert.equal(privateDocURL(url),'');
});
test('airports and priority carriers follow the selected itinerary',()=>{
 const trip={flights:[{number:'AF123',from:'AAA',to:'BBB'},{number:'XZ999',from:'BBB',to:'CCC'}]};
 assert.deepEqual(tripAirports(trip),['AAA','BBB','CCC']);
 assert.deepEqual(tripCarriers(trip).filter(a=>a.priority).map(a=>a.code),['DL','AF','AZ','XZ']);
 assert.deepEqual(tripCarriers({flights:[{number:'SQ123'}]}).filter(a=>a.priority).map(a=>a.code),['SQ']);
 assert.equal(tripCarriers(null).some(a=>a.priority),false);
});
test('connection risk uses elapsed timestamps and ignores unrelated trips',()=>{
 const prev={from:'AAA',to:'BBB',arrival:'2027-01-01T10:00:00Z'};
 assert.equal(connectionAdvice(prev,{from:'BBB',departure:'2027-01-01T11:30:00Z'}).level,'Tight');
 assert.equal(connectionAdvice(prev,{from:'BBB',departure:'2027-01-02T06:00:00Z'}).level,'Extended connection');
 assert.equal(connectionAdvice(prev,{from:'CCC',departure:'2027-01-01T11:30:00Z'}),null);
 assert.equal(connectionAdvice(prev,{from:'BBB',departure:'2027-01-04T11:30:00Z'}),null);
});
test('all reference links use HTTPS',()=>{
 for(const l of Object.values(LOUNGES).flat())assert.equal(new URL(l.url).protocol,'https:');
 for(const a of AIRLINES)assert.equal(new URL(a.site).protocol,'https:');
});
