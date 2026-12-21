import test from 'node:test';
import assert from 'node:assert/strict';
import {weatherPresets,relativeTime,offsetMinutes,formatClock,weatherLabel,forecastURL,loadForecasts,searchPlaces,localMatches,dayLabel,numberLabel} from '../src/weatherLogic.js';
const winter=new Date('2027-02-19T20:00:00Z'),summer=new Date('2027-07-01T20:00:00Z');
test('both editions include requested cities with Nashville only for Ti and Singapore only for Solafliy',()=>{
 for(const edition of ['ti','solafliy']){const names=weatherPresets(edition).map(p=>p.name);for(const n of ['Colorado Springs','Denver','Larkspur','Monument','Bellevue','Seattle','Catania','Rome','Atlanta'])assert.ok(names.includes(n));assert.equal(names.includes('Nashville'),edition==='ti');assert.equal(names.includes('Singapore'),edition==='solafliy');}
});
test('offsets use IANA DST rules and handle half hours and date changes',()=>{
 assert.equal(relativeTime('Europe/Rome','America/Denver',winter),'8h ahead');
 assert.equal(relativeTime('Asia/Singapore','America/Denver',winter),'15h ahead');
 assert.equal(relativeTime('Asia/Singapore','America/Denver',summer),'14h ahead');
 assert.equal(relativeTime('Europe/Rome','America/Denver',new Date('2027-03-15T12:00:00Z')),'7h ahead');
 assert.equal(relativeTime('America/Los_Angeles','America/Denver',winter),'1h behind');
 assert.equal(relativeTime('America/Chicago','America/Denver',winter),'1h ahead');
 assert.equal(relativeTime('Asia/Kolkata','America/Denver',winter),'12h 30m ahead');
 assert.equal(relativeTime('America/Denver','America/Denver',winter),'Same time');
 assert.match(formatClock('Asia/Singapore',winter),/Feb 20/);
 assert.equal(offsetMinutes('Invalid/Zone',winter),null);
});
test('airport search uses correct airport coordinates and handles lowercase, not partial city names',async()=>{
 const calls=[];const fake=async(url)=>{calls.push(url);return {ok:true,json:async()=>({results:[]})}};
 const fco=await searchPlaces('fco','ti',undefined,fake);assert.equal(fco[0].id,'airport-FCO');assert.equal(fco[0].tz,'Europe/Rome');assert.equal(calls.length,0);
 assert.equal(localMatches('BNA','ti')[0].tz,'America/Chicago');
 await searchPlaces('Rom','ti',undefined,fake);assert.equal(calls.length,1);
});
test('postal search and disambiguated city results use the public geocoder without credentials',async()=>{
 let seen;const found=await searchPlaces('80903','ti',undefined,async(url,opts)=>{seen=new URL(url);assert.equal(opts.credentials,'omit');return {ok:true,json:async()=>({results:[{id:1,name:'Colorado Springs',latitude:38.8,longitude:-104.8,timezone:'America/Denver',admin1:'Colorado',country:'United States'}]})}});
 assert.equal(seen.searchParams.get('name'),'80903');assert.equal(found[0].name,'Colorado Springs');
});
test('forecast batch preserves location order and uses supported units and timezone',async()=>{
 const cities=weatherPresets('ti');const url=new URL(forecastURL(cities));
 assert.equal(url.hostname,'api.open-meteo.com');assert.equal(url.searchParams.get('timezone'),'auto');assert.equal(url.searchParams.get('forecast_days'),'7');assert.equal(url.searchParams.get('latitude').split(',').length,cities.length);
 const rows=await loadForecasts(cities,undefined,async()=>({ok:true,json:async()=>cities.map((p,i)=>({current:{time:'2027-02-19T12:00',temperature_2m:i},daily:{time:['2027-02-19']},timezone:p.tz}))}));
 assert.equal(rows[cities[1].id].current.temperature_2m,1);
 await assert.rejects(loadForecasts(cities,undefined,async()=>({ok:true,json:async()=>[]})),/Incomplete/);
 assert.throws(()=>forecastURL([{lat:100,lon:0}]),/Invalid/);
});
test('weather labels and missing numeric data do not fabricate forecast values',()=>{assert.equal(weatherLabel(71),'Snow');assert.equal(weatherLabel(95),'Thunderstorms');assert.equal(weatherLabel(null),'Conditions unavailable');assert.equal(numberLabel(null,'%'),'Unavailable');assert.match(dayLabel('2027-02-19'),/Fri/);});
