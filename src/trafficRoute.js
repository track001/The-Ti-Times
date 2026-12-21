// Private traffic tools. Public camera catalogs are fetched without route coordinates.
// Addresses and route coordinates go to providers only after an explicit user action.
export const GEO='https://photon.komoot.io/api/';
export const ROUTER='https://routing.openstreetmap.de/routed-car/route/v1/driving/';
export const CO='https://api-511x-co.carsprogram.org/cameras/map-features';
export const WA='https://data.wsdot.wa.gov/arcgis/rest/services/TravelInformation/TravelInfoCamerasWeather/FeatureServer/0/query';
export const validPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let lastGeo=0,geoQueue=Promise.resolve(),lastRoute=0;
async function json(url,signal){const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(18000)]):AbortSignal.timeout(18000),headers:{Accept:'application/json'}});if(!res.ok)throw Error('Provider replied '+res.status);return res.json()}
const stateName={CO:'Colorado',WA:'Washington'};
function normalizeState(s){return Object.keys(stateName).find(k=>s===k||s===stateName[k])||''}
export function candidate(f){const p=f?.properties||{},point=f?.geometry?.coordinates;if(!validPoint(point)||p.countrycode!=='US')return null;const region=normalizeState(p.state);if(!region)return null;const street=[p.housenumber,p.street].filter(Boolean).join(' '),label=[street||p.name,p.city||p.town||p.locality||p.county,region,p.postcode].filter(Boolean).join(', ');return label?{label,point,region,number:p.housenumber||'',street:p.street||''}:null}
export async function geocode(q,region,signal){
 const u=new URL(GEO);u.searchParams.set('q',q.trim());u.searchParams.set('limit','7');u.searchParams.set('lang','en');
 const bbox=region==='WA'?'-125,45.5,-116.8,49.1':'-109.1,36.9,-102,41.1';u.searchParams.set('bbox',bbox);
 const work=async()=>{await delay(Math.max(0,1100-(Date.now()-lastGeo)));if(signal?.aborted)throw new DOMException('Cancelled','AbortError');lastGeo=Date.now();const d=await json(u,signal);return (d.features||[]).map(candidate).filter(c=>c&&c.region===region)};
 const pending=geoQueue.catch(()=>{}).then(work);geoQueue=pending.catch(()=>{});return pending
}
const clean=s=>String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\b(road|rd|street|st|avenue|ave|way|drive|dr|boulevard|blvd|lane|ln|court|ct|place|pl|north|n|south|s|east|e|west|w)\b/g,' ').replace(/\s+/g,' ').trim();
export function exactCandidate(address,results){const num=String(address).trim().match(/^\d+[a-z]?\b/i)?.[0];if(!num)return null;const street=clean(address.split(',')[0].replace(/^\d+[a-z]?\s*/i,''));const found=results.filter(x=>x.number.toLowerCase()===num.toLowerCase()&&clean(x.street)&&street.includes(clean(x.street)));return found.length===1?found[0]:null}
export async function routeBetween(a,b,signal){if(!validPoint(a)||!validPoint(b))throw Error('Select both addresses first.');await delay(Math.max(0,1100-(Date.now()-lastRoute)));if(signal?.aborted)throw new DOMException('Cancelled','AbortError');lastRoute=Date.now();const u=ROUTER+a.join(',')+';'+b.join(',')+'?overview=full&geometries=geojson&steps=false&generate_hints=false';const d=await json(u,signal),r=d.routes?.[0];if(d.code!=='Ok'||!r?.geometry?.coordinates?.every(validPoint)||r.geometry.coordinates.length<2)throw Error('No drivable route found.');return {line:r.geometry.coordinates,distance:r.distance,duration:r.duration}}
const https=s=>{try{const u=new URL(s);return u.protocol==='https:'?u.href:''}catch{return ''}};
export function normalizeCamera(f,region){const p=f?.properties||{},point=f?.geometry?.coordinates;if(!validPoint(point))return null;if(region==='CO'){if(p.public===false)return null;const view=(p.views||[]).find(v=>!v.broken&&https(v.videoPreviewUrl||v.url));const image=https(view?.videoPreviewUrl||(/\.(png|jpe?g)(\?|$)/i.test(view?.url||'')?view.url:''));return {id:'co-'+p.id,name:p.name||p.tooltip||'Colorado camera',road:p.route||p.location?.routeId||'',point,image,source:'CDOT COtrip',link:'https://www.cotrip.org/',updated:view?.imageTimestamp||null}}return {id:'wa-'+p.OBJECTID,name:p.CameraTitle||'Washington camera',road:p.CompassDirection||'',point,image:https(p.ImageURL),source:'WSDOT',link:'https://wsdot.com/travel/real-time/cameras',updated:null}}
const cache=new Map();
export async function camerasFor(region,signal){const old=cache.get(region);if(old&&Date.now()-old.at<5*60e3)return old.cameras;let list=[];if(region==='CO'){const d=await json(CO,signal);list=(d.features||[]).map(f=>normalizeCamera(f,region)).filter(Boolean)}else if(region==='WA'){for(let offset=0;offset<6000;offset+=1000){const u=new URL(WA);for(const [k,v] of Object.entries({where:'1=1',outFields:'OBJECTID,CameraTitle,ImageURL,CompassDirection',returnGeometry:'true',outSR:'4326',f:'geojson',resultOffset:String(offset),resultRecordCount:'1000',orderByFields:'OBJECTID'}))u.searchParams.set(k,v);const d=await json(u,signal);if(d.error)throw Error('WSDOT camera catalog unavailable');const features=d.features||[];list.push(...features.map(f=>normalizeCamera(f,region)).filter(Boolean));if(features.length<1000)break}}
 if(!list.length)throw Error('Camera provider returned no camera locations.');cache.set(region,{at:Date.now(),cameras:list});return list}
const rad=Math.PI/180;
export function matchCameras(line,cameras,maxDistance=350){
 if(line.length<2)return [];const lat0=line[0][1]*rad,xf=111320*Math.cos(lat0),yf=110540;const project=p=>[p[0]*xf,p[1]*yf];const pts=line.map(project);
 const segments=[];let traveled=0;
 for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(!len)continue;segments.push({a,b,dx,dy,len,start:traveled});traveled+=len}
 const matches=[];const minX=Math.min(...pts.map(p=>p[0]))-maxDistance,maxX=Math.max(...pts.map(p=>p[0]))+maxDistance,minY=Math.min(...pts.map(p=>p[1]))-maxDistance,maxY=Math.max(...pts.map(p=>p[1]))+maxDistance;
 for(const camera of cameras){if(!validPoint(camera.point))continue;const [x,y]=project(camera.point);if(x<minX||x>maxX||y<minY||y>maxY)continue;let dist=Infinity,along=0;for(const s of segments){if(x<Math.min(s.a[0],s.b[0])-maxDistance||x>Math.max(s.a[0],s.b[0])+maxDistance||y<Math.min(s.a[1],s.b[1])-maxDistance||y>Math.max(s.a[1],s.b[1])+maxDistance)continue;const t=Math.max(0,Math.min(1,((x-s.a[0])*s.dx+(y-s.a[1])*s.dy)/(s.len*s.len)));const d=Math.hypot(x-s.a[0]-t*s.dx,y-s.a[1]-t*s.dy);if(d<dist){dist=d;along=s.start+s.len*t}}if(dist<=maxDistance)matches.push({...camera,offset:dist,along})}
 return matches.sort((a,b)=>a.along-b.along||a.offset-b.offset).filter((c,i,a)=>a.findIndex(v=>v.id===c.id)===i)
}
