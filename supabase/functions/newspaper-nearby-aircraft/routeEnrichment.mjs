// Only enrich aircraft already returned by the public commercial-aircraft filter.
function cleanAirport(raw){
 if(!raw||!Number.isFinite(raw.lat)||!Number.isFinite(raw.lon)||Math.abs(raw.lat)>90||Math.abs(raw.lon)>180)return null;
 const iata=String(raw.iata||'').toUpperCase(),icao=String(raw.icao||'').toUpperCase();
 const code=/^[A-Z0-9]{3}$/.test(iata)?iata:/^[A-Z0-9]{4}$/.test(icao)?icao:'';
 if(!code)return null;
 const str=x=>typeof x==='string'?x.trim().slice(0,120):'';
 return {code,name:str(raw.name)||code,city:str(raw.location),lat:raw.lat,lon:raw.lon};
}
export function matchPublicRoutes(aircraft,rows){
 if(!Array.isArray(rows))return aircraft;
 const allowed=new Set(aircraft.map(a=>a.callsign)),matches=new Map(),ambiguous=new Set();
 for(const row of rows){
  const callsign=String(row?.callsign||'').toUpperCase().trim();
  if(!allowed.has(callsign)||!(row.plausible===true||row.plausible===1)||!Array.isArray(row._airports)||row._airports.length<2||row._airports.length>6)continue;
  const airports=row._airports.map(cleanAirport);
  if(airports.some(a=>!a)||new Set(airports.map(a=>a.code)).size<2)continue;
  const key=airports.map(a=>a.code).join('-');
  if(matches.has(callsign)&&matches.get(callsign).key!==key){ambiguous.add(callsign);continue}
  matches.set(callsign,{key,airports});
 }
 return aircraft.map(a=>matches.has(a.callsign)&&!ambiguous.has(a.callsign)?{...a,route:{airports:matches.get(a.callsign).airports,source:'ADSB.lol route match'}}:a);
}
