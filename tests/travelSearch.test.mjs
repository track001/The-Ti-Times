import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseTravelText,searchTravel,searchReference} from '../src/travelSearch.js';
import {normalizeTicket,suggestedTicket} from '../src/ticketNotes.js';
import {normalizeDesk,emptyDesk} from '../src/flightTrackerLogic.js';
const sample='DELTA AIRLINES\nUsername: fictional@example.test\nSkyMiles: TEST-ACCOUNT\nHint: fictional clue\nPASSPORT INFORMATION\nName: Example Person\nExpiration: 1 Jan 2030\nIssued: 1 Jan 2020\nPRIORITY PASS LOGIN\nMember ID: SAMPLE-ID';
test('search finds program synonyms, private labels and dates',()=>{
 const blocks=parseTravelText(sample);
 assert.equal(searchTravel(blocks,'delta username').length,1);
 assert.match(searchTravel(blocks,'skymiles')[0].lines.join(' '),/TEST-ACCOUNT/);
 assert.match(searchTravel(blocks,'passport expiration')[0].lines.join(' '),/2030/);
 assert.match(searchTravel(blocks,'passport issuance')[0].lines.join(' '),/2020/);
 assert.equal(searchTravel(blocks,'priority pass').length,1);
 assert.deepEqual(searchTravel(blocks,''),[]);
 assert.deepEqual(searchTravel(blocks,'missing'),[]);
 assert.equal(searchTravel(parseTravelText('PASSPORT INFORMATION\nDriver’s License: EXAMPLE\nExpiration: 2030'),'drivers license')[0].title,'Driver’s license');
});
test('search filters official directory using all query words',()=>{
 const refs=[{search:'Delta SkyMiles username'},{search:'United MileagePlus username'}];
 assert.deepEqual(searchReference(refs,'delta username'),[refs[0]]);
});
test('airline and fare suggestions are conditional, not confirmation',()=>{
 assert.match(suggestedTicket({number:'XZ123'},'Basic / Light').bags,/underseat/);
 assert.match(suggestedTicket({number:'AF123'},'Basic / Light').requirements,/Codeshare/);
 assert.match(suggestedTicket({number:'SQ123'}).bags,/7 kg/);
 assert.equal(normalizeTicket({confirmed:true}).confirmed,false);
 assert.equal(normalizeTicket({fare:'Economy / Main',bags:'One 23 kg bag',confirmed:true}).confirmed,true);
 assert.equal(normalizeTicket({fare:'invalid',bags:'x'.repeat(400)}).bags.length,240);
});
test('ticket notes round trip through itinerary normalization',()=>{
 const f={id:'mock',number:'DL90',from:'COS',to:'ATL',departure:'2027-01-02T12:00:00Z',arrival:'2027-01-02T15:00:00Z',ticket:{fare:'Economy / Main',bags:'1 bag',requirements:'Check transfer',confirmed:true}};
 const desk=normalizeDesk({...emptyDesk(),trips:[{id:'sample',flights:[f]}]});
 assert.deepEqual(desk.trips[0].flights[0].ticket,f.ticket);
});
test('private document text, passphrase, query and results are not sent to persistence or API',()=>{
 const s=readFileSync(new URL('../src/TravelDesk.jsx',import.meta.url),'utf8');
 assert.match(s,/privateIndex=\{owner,blocks\}/);
 assert.match(s,/a\.state!==\x27signed-in\x27\|\|\(privateIndex\.owner&&a\.user\?\.id!==privateIndex\.owner\)/);
 assert.match(s,/function clear\(\)\{privateIndex=\{owner:null,blocks:\[\]\}/);
 assert.doesNotMatch(s,/\b(?:fetch|localStorage\.setItem|sessionStorage\.setItem|indexedDB)\s*\(/);
 const writes=[...s.matchAll(/accountStorage\.setItem\(([^)]+)\)/g)].map(m=>m[1]);
 assert.match(s,/const encrypted=await sealTravelVault\(text,secret,owner,vaultKey\)/);
 assert.deepEqual(writes, ['key,next',"key,''",'vaultKey,encrypted',"vaultKey,''"]);
});

test('person-specific passport and vehicle searches keep dates and plates together',()=>{const text='PASSPORT INFORMATION\nExample One’s Passport Document Number: FICTIONAL-1\nDate of Issuance: 2020\nExpiration Date: 2030\nExample Two’s Passport Document Number: FICTIONAL-2\nDate of Issuance: 2021\nExpiration Date: 2031\nVEHICLE INFORMATION\nExample One’s Vehicle: Sample car\nLicense Plate: MOCK-ONE\nExample Two’s Vehicle: Sample car\nLicense Plate: MOCK-TWO';const b=parseTravelText(text);assert.match(searchTravel(b,'example two passport expiration')[0].lines.join(' '),/2031/);assert.equal(searchTravel(b,'example two license plate').length,1);assert.match(searchTravel(b,'example two license plate')[0].lines.join(' '),/MOCK-TWO/);assert.doesNotMatch(searchTravel(b,'example two license plate')[0].lines.join(' '),/MOCK-ONE/)});

import {travelFieldHref} from '../src/travelFields.js';
test('travel login labels link to official providers without linking sensitive fields',()=>{
 assert.equal(travelFieldHref('Login provider','Login.gov'),'https://secure.login.gov/');
 assert.equal(travelFieldHref('Website','https://ttp.dhs.gov/'),'https://ttp.dhs.gov/');
 assert.equal(travelFieldHref('Login provider','javascript:alert(1)'),'');
 assert.equal(travelFieldHref('Login provider','https://example.test/?token=private'),'');
 assert.equal(travelFieldHref('Password hint','https://example.test/'),'');
 assert.equal(travelFieldHref('Username','Login.gov'),'');
});
