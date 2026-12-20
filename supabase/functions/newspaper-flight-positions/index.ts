import {authorizeBudget} from './accountBudget.mjs';
// Read only the caller's existing private desk rows under RLS. No service role.
const origins=new Set(['https://track001.github.io']);
const carriers=new Set('AAL DAL UAL SWA FFT JBU ASA SKW RPA EDV ENY PDT JIA ASH QXE GJS NKS AAY HAL ACA WJA BAW VIR AFR KLM DLH SWR AUA IBE TAP SAS FIN ICE RYR EZY EJU VLG ITY AEZ UAE QTR THY SIA CPA ANA JAL EVA CAL KAL AAR THA QFA ANZ JTA ACI CCA CES CSN HDA GFA ETD LOT EIN AZU LAN TAM CMP AMX VOI AVA TSC TUI TOM JST SCO SVA PAL PIA MAS AXM XAX SXS BEL RJA MGL UAL'.split(' '));
const rate=new Map<string,number>();
const cache=new Map<string,{until:number,value:unknown}>();
Deno.serve(async req=>{
 const origin=req.headers.get('origin')||'';
 const headers={'Access-Control-Allow-Origin':origins.has(origin)?origin:'https://track001.github.io','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS','Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
 const out=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST'||!origins.has(origin))return out({error:'Request not permitted'},403);
 const authorization=req.headers.get('authorization')||'',apikey=req.headers.get('apikey')||'';
 if(!authorization.startsWith('Bearer ')||!apikey)return out({error:'Sign in required'},401);
 const base=Deno.env.get('SUPABASE_URL');
 if(!base)return out({error:'Service unavailable'},503);
 const authHeaders={authorization,apikey};
 try{
  const auth=await fetch(base+'/auth/v1/user',{headers:authHeaders,signal:AbortSignal.timeout(5000)});
  if(!auth.ok)return out({error:'Sign in required'},401);
  const user=await auth.json();if(!user.id)return out({error:'Sign in required'},401);
  const admission=await authorizeBudget(base,apikey,authorization,'newspaper-flight-positions');if(admission!==200)return out({error:admission===429?'Please wait before refreshing.':'Account access unavailable.'},admission);
  if(Number(req.headers.get('content-length')||0)>1000)return out({error:'Invalid input'},400);
  const raw=await req.text();if(raw.length>1000)return out({error:'Invalid input'},400);
  const {callsigns}=JSON.parse(raw);
  if(!Array.isArray(callsigns)||!callsigns.length||callsigns.length>3||callsigns.some(c=>typeof c!=='string'||!(/^[A-Z]{3}[0-9]{1,5}[A-Z]?$/.test(c))||!carriers.has(c.slice(0,3))))return out({error:'Only supported commercial airline callsigns are available'},400);
  const now=Date.now();if((rate.get(user.id)||0)>now-60000)return out({error:'Please wait before refreshing'},429);
  if(rate.size>1000)rate.clear();rate.set(user.id,now);
  const rows=await fetch(base+'/rest/v1/newspaper_desk?select=payload&item_key=in.(ti-flight-tracker,solafliy%3Aflight-tracker)',{headers:authHeaders,signal:AbortSignal.timeout(5000)});
  if(!rows.ok)return out({error:'Private desk unavailable'},503);
  const allowed=new Set<string>();
  for(const row of await rows.json()){
   try{const data=JSON.parse(row.payload.value);for(const trip of data.trips||[])for(const f of trip.flights||[])if(Date.parse(f.departure)<=now&&Date.parse(f.arrival)>=now&&typeof f.callsign==='string')allowed.add(f.callsign)}catch{/* Ignore invalid records */}
  }
  const requests=[...new Set<string>(callsigns)].filter(c=>allowed.has(c));
  const positions:Record<string,unknown>={};
  await Promise.all(requests.map(async code=>{
   const hit=cache.get(code);if(hit&&hit.until>now){if(hit.value)positions[code]=hit.value;return}
   try{
    const res=await fetch('https://api.adsb.lol/v2/callsign/'+encodeURIComponent(code),{headers:{Accept:'application/json'},signal:AbortSignal.timeout(8000)});
    if(!res.ok)return;
    const data=await res.json();const ac=(data.ac||[]).filter((a:any)=>String(a.flight||'').trim()===code&&Number.isFinite(a.lat)&&Number.isFinite(a.lon)&&Math.abs(a.lat)<=90&&Math.abs(a.lon)<=180&&Number.isFinite(a.seen_pos)&&a.seen_pos>=0&&a.seen_pos<120&&a.alt_baro!=='ground').sort((a:any,b:any)=>a.seen_pos-b.seen_pos)[0];
    const value=ac?{lat:ac.lat,lon:ac.lon,observed:Date.now()-Math.round(ac.seen_pos*1000),altitude:Number.isFinite(ac.alt_baro)?ac.alt_baro:null,speed:Number.isFinite(ac.gs)?ac.gs:null}:null;
    if(cache.size>300)cache.clear();cache.set(code,{until:now+60000,value});if(value)positions[code]=value;
   }catch{/* Provider failure never invents a position */}
  }));
  return out({positions,source:'ADSB.lol',checkedAt:now});
 }catch{return out({error:'Flight positions unavailable'},503)}
});

