import {matchesPreferences} from './preferences.mjs';
export const BOARDS={
 ti:[['andurilindustries','Anduril'],['palantir','Palantir'],['rocketlab','Rocket Lab'],['trueanomaly','True Anomaly'],['redwire','Redwire'],['sierraware','Sierra Space'],['shieldai','Shield AI'],['lunaroutpost','Lunar Outpost'],['bluestaq','Bluestaq'],['cloudflare','Cloudflare'],['huntress','Huntress'],['tenable','Tenable'],['crowdstrike','CrowdStrike']],
 solafliy:[['andurilindustries','Anduril'],['palantir','Palantir'],['rocketlab','Rocket Lab'],['trueanomaly','True Anomaly'],['redwire','Redwire'],['sierraware','Sierra Space'],['shieldai','Shield AI'],['lunaroutpost','Lunar Outpost'],['bluestaq','Bluestaq'],['spacex','SpaceX'],['astranis','Astranis'],['relativity','Relativity Space'],['ionq','IonQ']]
};
export const SITES={ti:'The-Ti-Times',solafliy:'The-Solafliy-Times'};
export function validSubscription(input){
 if(!input||typeof input.endpoint!=='string'||input.endpoint.length>1800)return null;
 let url;try{url=new URL(input.endpoint)}catch{return null}
 const h=url.hostname;
 if(url.protocol!=='https:'||url.port||url.username||url.password||url.hash||!(h==='fcm.googleapis.com'||h==='updates.push.services.mozilla.com'||h==='web.push.apple.com'||h.endsWith('.push.apple.com')||h.endsWith('.notify.windows.com')))return null;
 const p=input.keys?.p256dh,a=input.keys?.auth;
 if(typeof p!=='string'||typeof a!=='string'||!/^[A-Za-z0-9_-]{87}$/.test(p)||!/^[A-Za-z0-9_-]{22}$/.test(a))return null;
 try{if(atob(p.replaceAll('-','+').replaceAll('_','/')).charCodeAt(0)!==4)return null}catch{return null}
 return {endpoint:url.href,keys:{p256dh:p,auth:a}};
}
export function matches(job,q,location){
 const s=[job.title,job.company,job.location,job.track,job.workplace].filter(Boolean).join(' ').toLowerCase();
 return [q,location].every(t=>String(t).toLowerCase().trim().split(/\s+/).every(w=>s.includes(w)));
}
export function canonical(value){
 try{
  const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password)return null;
  u.hash='';for(const k of [...u.searchParams.keys()])if(k.toLowerCase().startsWith('utm_'))u.searchParams.delete(k);
  return u.href;
 }catch{return null}
}
// Two independent 32-bit hashes are compact non-secret listing identities.
export function listingID(url){let a=2166136261,b=0x9e3779b9;for(let i=0;i<url.length;i++){const c=url.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519)}return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0')}
export function reconcile(previous,sources,q,location,preferences=null){
 const seen={...previous},known=new Set(Object.values(previous).flat()),newIDs=new Set();
 let reached=0,broad=0;
 for(const [source,rows] of Object.entries(sources)){
  if(!Array.isArray(rows))continue;
  reached++;
  const ids=new Set();for(const j of rows){if(!j?.title||!(preferences?matchesPreferences(j,preferences):matches(j,q,location)))continue;const url=canonical(j.url);if(url)ids.add(listingID(url))}
  if(ids.size>1500){broad++;continue}
  // First successful scan of each source is a silent baseline. Failed sources keep their baseline.
  if(Object.hasOwn(previous,source))for(const id of ids)if(!known.has(id))newIDs.add(id);
  // Keep the current matches plus a bounded history of recently disappeared listings.
  seen[source]=[...ids,...(previous[source]||[]).filter(id=>!ids.has(id))].slice(0,1500);
 }
 return {seen,count:newIDs.size,newIDs:[...newIDs],reached,broad};
}
