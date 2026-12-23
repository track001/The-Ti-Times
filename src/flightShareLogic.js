import {airport,localDate,localTime,stateFor,tripStart,tripEnd} from './flightTrackerLogic.js';
export const MAP_LIMIT=3;
export const MAP_COLORS=['#f2c980','#96cee3','#b7d4a2'];
export function dateForText(iso,code){
 const date=localDate(iso,code);
 if(!date)return '';
 const weekday=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',weekday:'short'}).format(new Date(date+'T00:00:00Z'));
 return date.slice(5,10).replace('-','/')+'/'+date.slice(2,4)+' ('+weekday+')';
}
export function flightShareText(trip,direction='both'){
 const flights=[...(trip?.flights||[])].filter(f=>airport(f.from)&&airport(f.to)&&f.number&&Number.isFinite(Date.parse(f.departure))&&Number.isFinite(Date.parse(f.arrival))).sort((a,b)=>Date.parse(a.departure)-Date.parse(b.departure));
 if(!flights.length)return '';
 // For a discontinuous or overlapping multi-traveler itinerary, avoid guessing departure and return groups.
 const sequential=flights.every((f,i)=>!i||(flights[i-1].to===f.from&&Date.parse(flights[i-1].arrival)<=Date.parse(f.departure)&&(flights[i-1].traveler||trip.traveler||'')===(f.traveler||trip.traveler||'')));
 let returnAt=-1;
 if(sequential&&flights.length>1&&flights.at(-1).to===flights[0].from){
  if(flights.length===2)returnAt=1;
  else{
   const gaps=flights.slice(1).map((f,i)=>({i:i+1,ms:Date.parse(f.departure)-Date.parse(flights[i].arrival)})).sort((a,b)=>b.ms-a.ms);
   // A meaningful stay, rather than an ordinary connection, distinguishes the return.
   if(gaps[0]?.ms>=12*3600000)returnAt=gaps[0].i;
  }
 }
 const explicit=flights.every(f=>['Outbound','Return'].includes(f.group))
 const group=(f,i)=>explicit?f.group:inferredGroup(i)
 function inferredGroup(i){return returnAt>=0&&i>=returnAt?'Return':'Outbound'}
 const lines=flights.map((f,i)=>{
  if(direction==='return'&&group(f,i)!=='Return'||direction==='departure'&&group(f,i)!=='Outbound')return null
  const gap=i?Date.parse(f.departure)-Date.parse(flights[i-1].arrival):0;
  const label=explicit?(group(f,i)==='Return'?'Return':'Depart'):!sequential?'Flight':i===0?'Depart':i===returnAt?'Return':returnAt>=0&&i>returnAt&&gap<36*3600000?'Return connection':gap>=36*3600000?'Depart':'Connect';
  const departDate=dateForText(f.departure,f.from),arriveDate=dateForText(f.arrival,f.to);
  return '- '+label+' '+f.from+' to '+f.to+' flight '+f.number+' on '+departDate+', '+localTime(f.departure,f.from,false)+'; arrives '+(arriveDate!==departDate?arriveDate+', ':'')+localTime(f.arrival,f.to,false);
 });
 if(!lines.some(Boolean))return ''
 const heading=trip.status==='Planned'?'Planned itinerary (not confirmed, local times):':trip.status==='Awaiting approval'?'Itinerary awaiting approval (local times):':trip.status==='Completed'?'Past itinerary (scheduled local times):':'Scheduled flights (all times local):';
 return [heading,...lines.filter(Boolean),'Check the airline for any schedule changes.'].join('\n');
}
export function sortedMapTrips(trips,now){
 return [...(trips||[])].filter(t=>t.flights?.length).sort((a,b)=>Number(tripEnd(a)<=now||a.status==='Completed')-Number(tripEnd(b)<=now||b.status==='Completed')||tripStart(a)-tripStart(b));
}
export function resolveTripSelection(choices,selectedTrip,trips){
 const valid=new Set((trips||[]).filter(t=>t.flights?.length).map(t=>t.id));
 return [...new Set(choices===null?(selectedTrip?.id?[selectedTrip.id]:[]):choices||[])].filter(id=>valid.has(id)).slice(0,MAP_LIMIT);
}
export function toggleMapSelection(choices,id){
 const base=[...new Set(choices||[])].slice(0,MAP_LIMIT);
 if(base.includes(id))return base.filter(x=>x!==id);
 return base.length<MAP_LIMIT?[...base,id]:base;
}
export function routeGroups(mode,trips,tripIds,flightIds){
 if(mode==='trips')return (tripIds||[]).slice(0,MAP_LIMIT).map((id,i)=>{
  const trip=trips.find(t=>t.id===id);return trip?.flights?.length?{id:trip.id,name:trip.name,color:MAP_COLORS[i],flights:trip.flights}:null;
 }).filter(Boolean);
 const flights=trips.flatMap(t=>t.flights);
 return (flightIds||[]).slice(0,MAP_LIMIT).map((id,i)=>{
  const f=flights.find(f=>f.id===id);return f?{id:f.id,name:f.number,color:MAP_COLORS[i],flights:[f]}:null;
 }).filter(Boolean);
}
export function distinctSegments(flights){
 const seen=new Set();
 return flights.filter(f=>{const key=[f.from,f.to].sort().join('|');if(seen.has(key))return false;seen.add(key);return true});
}
export function activeMapFlights(groups,now){
 const seen=new Set();
 return groups.flatMap(g=>g.flights).filter(f=>{
  if(!f.callsign||seen.has(f.callsign)||stateFor(f,now)!=='Scheduled flight window')return false;
  seen.add(f.callsign);return true;
 }).sort((a,b)=>Date.parse(a.departure)-Date.parse(b.departure)).slice(0,MAP_LIMIT);
}
export function savedFlightMatches(trips,query,now){
 const q=String(query||'').trim().toLowerCase();
 const rows=(trips||[]).flatMap(t=>t.flights.map(f=>({f,trip:t})));
 return rows.filter(({f,trip})=>!q||[f.number,f.from+' to '+f.to,f.from+' '+f.to,f.from,f.to,airport(f.from)?.name,airport(f.to)?.name,f.airline,trip.name,dateForText(f.departure,f.from),localDate(f.departure,f.from)].some(v=>String(v||'').toLowerCase().includes(q))||String(f.number||'').toLowerCase().includes(q.replace(/\s/g,'')))
 .sort((a,b)=>Number(Date.parse(a.f.arrival)<now)-Number(Date.parse(b.f.arrival)<now)||Date.parse(a.f.departure)-Date.parse(b.f.departure));
}
