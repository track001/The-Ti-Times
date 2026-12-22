import {AIRPORTS} from './flightTrackerLogic.js';
export const HOME_ZONE='America/Denver';
const place=(id,name,region,lat,lon,tz,group)=>({id,name,region,lat,lon,tz,group});
const colorado=[
 place('cos-city','Colorado Springs','Colorado',38.8339,-104.8214,HOME_ZONE,'Colorado'),
 place('den-city','Denver','Colorado',39.7392,-104.9903,HOME_ZONE,'Colorado'),
 place('larkspur','Larkspur','Colorado',39.2286,-104.8872,HOME_ZONE,'Colorado'),
 place('monument','Monument','Colorado',39.0917,-104.8728,HOME_ZONE,'Colorado')
];
const washington=[
 place('bellevue','Bellevue','Washington',47.6101,-122.2015,'America/Los_Angeles','Washington'),
 place('seattle','Seattle','Washington',47.6062,-122.3321,'America/Los_Angeles','Washington')
];
const travel=[
 place('catania','Catania','Sicily, Italy',37.5079,15.0830,'Europe/Rome','Travel'),
 place('rome','Rome','Italy',41.9028,12.4964,'Europe/Rome','Travel'),
 place('atlanta','Atlanta','Georgia',33.7490,-84.3880,'America/New_York','Travel')
];
export function weatherPresets(edition){
 return [...colorado,...washington,...travel,...(edition==='solafliy'?[place('singapore','Singapore','Singapore',1.3521,103.8198,'Asia/Singapore','Travel')]:[place('nashville','Nashville','Tennessee',36.1627,-86.7816,'America/Chicago','Additional cities')])];
}
const extraAirports={BNA:{code:'BNA',name:'Nashville International',country:'US',tz:'America/Chicago',lat:36.1245,lon:-86.6782}};
export const WEATHER_AIRPORTS={...AIRPORTS,...extraAirports};
const findAirport=(a)=>place('airport-'+a.code,a.name+' ('+a.code+')',a.country,a.lat,a.lon,a.tz,'Airport');
export function localMatches(input,edition){
 const q=String(input||'').trim().toLowerCase();if(!q)return [];
 const airports=Object.values(WEATHER_AIRPORTS);
 const exact=airports.find(a=>a.code.toLowerCase()===q);
 if(exact)return [findAirport(exact)];
 const city=weatherPresets(edition).filter(p=>p.name.toLowerCase()===q||[p.name,p.region].join(', ').toLowerCase()===q);
 const matched=q.length>=3?airports.filter(a=>(a.name.toLowerCase().includes(q)||('airport '+a.code).toLowerCase().includes(q))).slice(0,6).map(findAirport):[];
 return [...city,...matched];
}
export function formatClock(zone,date=new Date()){
 try{return new Intl.DateTimeFormat('en-US',{timeZone:zone,weekday:'short',month:'short',day:'numeric',hour:'2-digit',hourCycle:'h23',minute:'2-digit',timeZoneName:'short'}).format(date)}catch{return 'Time unavailable'}
}
export function offsetMinutes(zone,date=new Date()){
 try{const parts=new Intl.DateTimeFormat('en-US',{timeZone:zone,timeZoneName:'longOffset'}).formatToParts(date);
 const value=parts.find(p=>p.type==='timeZoneName')?.value;
 if(value==='GMT'||value==='UTC')return 0;const m=/^GMT([+-])(\d{1,2}):?(\d{2})?$/.exec(value||'');return m?(m[1]==='-'?-1:1)*(Number(m[2])*60+Number(m[3]||0)):null;
 }catch{return null}
}
export function relativeTime(zone,base=HOME_ZONE,date=new Date()){
 const a=offsetMinutes(zone,date),b=offsetMinutes(base,date);if(a===null||b===null)return 'Difference unavailable';
 const d=a-b,abs=Math.abs(d);if(!d)return 'Same time';
 const h=Math.floor(abs/60),m=abs%60;return [h?h+'h':'',m?m+'m':'',d>0?'ahead':'behind'].filter(Boolean).join(' ');
}
export function weatherLabel(code){
 if(code===0)return 'Clear';if(code===1)return 'Mostly clear';if(code===2)return 'Partly cloudy';if(code===3)return 'Overcast';
 if([45,48].includes(code))return 'Fog';if([51,53,55].includes(code))return 'Drizzle';if([56,57,66,67].includes(code))return 'Freezing rain';
 if([61,63,65,80,81,82].includes(code))return 'Rain';if([71,73,75,77,85,86].includes(code))return 'Snow';
 if([95,96,99].includes(code))return 'Thunderstorms';return 'Conditions unavailable';
}
export function weatherKind(code){const label=weatherLabel(code);return label==='Clear'||label==='Mostly clear'?'clear':label==='Snow'?'snow':label==='Thunderstorms'?'storm':label.includes('rain')||label==='Rain'||label==='Drizzle'?'rain':label==='Fog'?'fog':'cloud'}
export function forecastURL(places){
 if(!Array.isArray(places)||!places.length||places.length>12||places.some(p=>!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||Math.abs(p.lat)>90||Math.abs(p.lon)>180))throw Error('Invalid locations.');
 const query=new URLSearchParams({latitude:places.map(p=>p.lat).join(','),longitude:places.map(p=>p.lon).join(','),timezone:'auto',temperature_unit:'fahrenheit',wind_speed_unit:'mph',precipitation_unit:'inch',forecast_days:'7',current:'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_gusts_10m,is_day',daily:'snowfall_sum,weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,wind_gusts_10m_max'});
 return 'https://api.open-meteo.com/v1/forecast?'+query;
}
async function fetchJSON(url,signal,fetcher){
 const r=await fetcher(url,{signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000),credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
 if(!r.ok)throw Error('Weather service unavailable ('+r.status+').');return r.json();
}
export async function loadForecasts(places,signal,fetcher=fetch){
 const result=await fetchJSON(forecastURL(places),signal,fetcher),rows=Array.isArray(result)?result:[result];
 if(rows.length!==places.length)throw Error('Incomplete weather response.');
 return Object.fromEntries(places.map((p,i)=>[p.id,rows[i]&&typeof rows[i].current?.time==='string'&&Array.isArray(rows[i].daily?.time)?rows[i]:null]));
}
export async function searchPlaces(input,edition,signal,fetcher=fetch){
 const q=String(input||'').trim().slice(0,100);if(q.length<2)return [];
 const known=localMatches(q,edition);
 if(/^[a-z]{3}$/i.test(q)&&Object.hasOwn(WEATHER_AIRPORTS,q.toUpperCase()))return known;
 try{
 const data=await fetchJSON('https://geocoding-api.open-meteo.com/v1/search?'+new URLSearchParams({name:q,count:'10',language:'en',format:'json'}),signal,fetcher);
 const matches=(Array.isArray(data.results)?data.results:[]).filter(r=>Number.isFinite(r.latitude)&&Number.isFinite(r.longitude)&&typeof r.name==='string'&&typeof r.timezone==='string'&&offsetMinutes(r.timezone)!==null).map(r=>place('geo-'+r.id,r.name,[r.admin1,r.country].filter((x,i,a)=>x&&x!==r.name&&a.indexOf(x)===i).join(', '),r.latitude,r.longitude,r.timezone,'Search'));
 return [...known,...matches.filter(m=>!known.some(p=>p.name===m.name&&Math.abs(p.lat-m.lat)<.1&&Math.abs(p.lon-m.lon)<.1))].slice(0,12);
 }catch(e){if(known.length&&!signal?.aborted)return known;throw e}
}
export function dayLabel(date){if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return 'Unknown';return new Intl.DateTimeFormat('en-US',{timeZone:'UTC',weekday:'short',month:'short',day:'numeric'}).format(new Date(date+'T12:00:00Z'))}
export const numberLabel=(value,suffix='')=>Number.isFinite(value)?Math.round(value)+suffix:'Unavailable';

