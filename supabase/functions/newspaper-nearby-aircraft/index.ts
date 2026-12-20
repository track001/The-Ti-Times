import {authorizeBudget} from './accountBudget.mjs';
// Coarse area lookup of recent public commercial passenger aircraft only.
// No account location records, registrations, ICAO hex strings, or private-aircraft searches.
import {matchPublicRoutes} from './routeEnrichment.mjs';
const origin='https://track001.github.io';
const airlines=new Set('AAL DAL UAL SWA FFT JBU ASA SKW RPA EDV ENY PDT JIA ASH QXE GJS NKS AAY HAL ACA WJA BAW VIR AFR KLM DLH SWR AUA IBE TAP SAS FIN ICE RYR EZY EJU VLG ITY AEZ UAE QTR THY SIA CPA ANA JAL EVA CAL KAL AAR THA QFA ANZ JTA CCA CES CSN HDA GFA ETD LOT EIN AZU LAN TAM CMP AMX VOI AVA TSC TUI TOM JST SVA PAL PIA MAS AXM XAX SXS BEL RJA'.split(' '));
const recent=new Map<string,number>();
const cache=new Map<string,{until:number,result:unknown}>();
Deno.serve(async req=>{
 const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS','Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
 const out=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST'||req.headers.get('origin')!==origin)return out({error:'Request not permitted'},403);
 const authorization=req.headers.get('authorization')||'',apikey=req.headers.get('apikey')||'',base=Deno.env.get('SUPABASE_URL');
 if(!authorization.startsWith('Bearer ')||!apikey||!base)return out({error:'Sign in required'},401);
 try{
  const auth=await fetch(base+'/auth/v1/user',{headers:{authorization,apikey},signal:AbortSignal.timeout(5000)});
  if(!auth.ok)return out({error:'Sign in required'},401);
  const user=await auth.json();if(!user.id)return out({error:'Sign in required'},401);
  const admission=await authorizeBudget(base,apikey,authorization,'newspaper-nearby-aircraft');if(admission!==200)return out({error:admission===429?'Please wait before refreshing.':'Account access unavailable.'},admission);
  if(Number(req.headers.get('content-length')||0)>240)return out({error:'Invalid area'},400);
  const raw=await req.text();if(raw.length>240)return out({error:'Invalid area'},400);
  const data=JSON.parse(raw);
  if(typeof data.lat!=='number'||typeof data.lon!=='number'||!Number.isFinite(data.lat)||!Number.isFinite(data.lon)||Math.abs(data.lat)>90||Math.abs(data.lon)>180)return out({error:'Invalid area'},400);
  const lat=Math.round(data.lat*10)/10,lon=Math.round(data.lon*10)/10,now=Date.now(),key=lat.toFixed(1)+','+lon.toFixed(1);
  if((recent.get(user.id)||0)>now-60000)return out({error:'Please wait before refreshing'},429);
  if(recent.size>1000)recent.clear();recent.set(user.id,now);
  const cached=cache.get(key);if(cached&&cached.until>now)return out(cached.result);
  const response=await fetch('https://api.adsb.lol/v2/point/'+lat.toFixed(1)+'/'+lon.toFixed(1)+'/60',{headers:{Accept:'application/json'},signal:AbortSignal.timeout(8000)});
  if(!response.ok)return out({error:'Nearby aircraft feed temporarily unavailable'},503);
  const result=await response.json();
  if(!Array.isArray(result.ac))return out({error:'No live feed response'},503);
  const aircraft=result.ac.flatMap((a:any)=>{
   const callsign=String(a.flight||'').trim().toUpperCase();
   if(!/^[A-Z]{3}[0-9][A-Z0-9]{0,4}$/.test(callsign)||!airlines.has(callsign.slice(0,3))||(Number(a.dbFlags||0)&13)!==0||
      !Number.isFinite(a.lat)||!Number.isFinite(a.lon)||Math.abs(a.lat)>90||Math.abs(a.lon)>180||
      !Number.isFinite(a.seen_pos)||a.seen_pos<0||a.seen_pos>100||a.alt_baro==='ground'||!Number.isFinite(a.gs)||a.gs<70||(!Number.isFinite(a.alt_baro)&&!Number.isFinite(a.alt_geom)))return [];
   return [{callsign,lat:a.lat,lon:a.lon,observed:Date.now()-Math.round(a.seen_pos*1000),altitude:Number.isFinite(a.alt_baro)?a.alt_baro:a.alt_geom,speed:a.gs,track:Number.isFinite(a.track)&&a.track>=0&&a.track<360?a.track:null,type:typeof a.t==='string'&&/^[A-Z0-9]{2,5}$/.test(a.t)?a.t:''}];
  }).sort((a:any,b:any)=>((a.lat-lat)**2+(a.lon-lon)**2)-((b.lat-lat)**2+(b.lon-lon)**2)).slice(0,50);
  // Route lookups use only the existing filtered aircraft coordinates, never observer coordinates.
  // Position-only results remain available when route data is missing or the optional request fails.
  let enriched=aircraft;
  if(aircraft.length){
   try{
    const routes=await fetch('https://api.adsb.lol/api/0/routeset',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({planes:aircraft.map((a:any)=>({callsign:a.callsign,lat:a.lat,lng:a.lon}))}),signal:AbortSignal.timeout(4500)});
    if(routes.ok)enriched=matchPublicRoutes(aircraft,await routes.json());
   }catch{/* do not interrupt public position updates */}
  }
  const output={aircraft:enriched,source:'ADSB.lol',checkedAt:Date.now()};
  if(cache.size>100)cache.clear();cache.set(key,{until:now+60000,result:output});return out(output);
 }catch{return out({error:'Nearby aircraft unavailable'},503)}
});

