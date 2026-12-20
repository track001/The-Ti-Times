import webpush from 'npm:web-push@3.6.7';
import {BOARDS,SITES,validSubscription,reconcile} from './logic.mjs';
import {normalizePreferences,queueDigest} from './preferences.mjs';
const ORIGIN='https://track001.github.io';
const BASE=Deno.env.get('SUPABASE_URL')!, SERVICE=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, ANON=Deno.env.get('SUPABASE_ANON_KEY')!;
const cors={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:cors});
const table='/rest/v1/newspaper_jobwatch_devices';
const authHeaders={apikey:SERVICE,Authorization:'Bearer '+SERVICE,'Content-Type':'application/json'};
async function db(path:string,method='GET',body?:unknown,prefer='return=representation'){
 const r=await fetch(BASE+path,{method,headers:{...authHeaders,Prefer:prefer},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error('Database request failed');
 const t=await r.text();return t?JSON.parse(t):null;
}
const rpc=(name:string,body:unknown={})=>db('/rest/v1/rpc/'+name,'POST',body);
const config=()=>rpc('newspaper_jobwatch_config');
const getID=async (s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('');
function same(a:string,b:string){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let x=0;for(let i=0;i<a.length;i++)x|=a.charCodeAt(i)^b.charCodeAt(i);return x===0}
async function verified(req:Request){
 const token=req.headers.get('authorization');if(!token?.startsWith('Bearer '))return null;
 const headers={apikey:ANON,Authorization:token,'Content-Type':'application/json'};
 const u=await fetch(BASE+'/auth/v1/user',{headers,signal:AbortSignal.timeout(6000)});if(!u.ok)return null;
 const user=await u.json();if(!user?.id||user.is_anonymous)return null;
 const m=await fetch(BASE+'/rest/v1/rpc/newspaper_account_access',{method:'POST',headers,body:'{}',signal:AbortSignal.timeout(6000)});
 return m.ok&&await m.json()===true?user.id:null;
}
async function boundedJSON(url:string,limit=7000000){
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{Accept:'application/json'}});
 if(!r.ok||!r.body)throw Error('Provider unavailable');
 const reader=r.body.getReader(),d=new TextDecoder();let bytes=0,text='';
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>limit){await reader.cancel();throw Error('Provider response too large')}text+=d.decode(value,{stream:true})}return JSON.parse(text+d.decode())}finally{reader.releaseLock()}
}
async function fetchSources(devices:any[]){
 const needed=new Map<string,()=>Promise<any[]>>();
 for(const d of devices){const site=d.newspaper;
  needed.set('edition:'+site,async()=>{const base=await boundedJSON(ORIGIN+'/'+SITES[site]+'/data/'+(site==='ti'?'careers.json':'edition.json'));const jobs=site==='ti'?base.jobs:base.careerFeed?.jobs;if(!Array.isArray(jobs))throw Error('Edition unavailable');return jobs});
  if(d.live)for(const [id,company] of BOARDS[site])needed.set('board:'+id,async()=>{const data=await boundedJSON('https://boards-api.greenhouse.io/v1/boards/'+id+'/jobs');if(!Array.isArray(data.jobs))throw Error('Board unavailable');return data.jobs.map((j:any)=>({title:j.title,company,location:j.location?.name||'',url:j.absolute_url}))});
 }
 const entries=await Promise.all([...needed].map(async ([key,load])=>{try{return [key,await load()]}catch{return [key,null]}}));
 return Object.fromEntries(entries);
}
function selectSources(cache:any,d:any){
 const keys=['edition:'+d.newspaper,...(d.live?BOARDS[d.newspaper].map(([id])=>'board:'+id):[])];return Object.fromEntries(keys.map(k=>[k,cache[k]]));
}
const filter=(row:any)=>'?endpoint_id=eq.'+row.endpoint_id+'&user_id=eq.'+row.user_id+'&revision=eq.'+row.revision;
async function ping(row:any,cfg:any,count:number,test=false){
 const name=row.newspaper==='ti'?'The Ti Times':'The Solafliy Times';
 const payload={title:name+' Job Watch',body:test?'Background notifications are working.':count+' new matching '+(count===1?'job':'jobs')+' found. Open Job Watch to review.',test};
 try{
  await webpush.sendNotification(row.subscription,JSON.stringify(payload),{vapidDetails:{subject:'https://track001.github.io/'+SITES[row.newspaper]+'/',publicKey:cfg.newspaper_jobwatch_public,privateKey:cfg.newspaper_jobwatch_private},TTL:3600,urgency:'normal',timeout:10000});
  return 'sent';
 }catch(e:any){if(e.statusCode===404||e.statusCode===410){await db(table+filter(row),'DELETE');return 'expired'}return 'retry'}
}
async function scheduled(cfg:any){
 const devices=await db(table+'?select=*&limit=50');
 if(!devices?.length)return {checked:0,notified:0};
 // Enforce a single scheduled run per 15-minute slot via a service-side timestamp claim.
 const active=[];
 for(const d of devices){
  if(!await rpc('newspaper_jobwatch_member',{p_user:d.user_id})){await db(table+filter(d),'DELETE');continue}
  active.push(d);
 }
 if(!active.length)return {checked:0,notified:0};
 const cache=await fetchSources(active);
 let checked=0,notified=0;
 for(const row of active){
  try{
   const now=new Date().toISOString();
   if(row.last_checked&&Date.now()-Date.parse(row.last_checked)<8*60000)continue;
   const preferences=normalizePreferences(row.preferences);
   const next=reconcile(row.seen,selectSources(cache,row),row.q,row.location,preferences);
   const interval=preferences?.interval??15;
   const queue=queueDigest(row.pending,row.pending_since,next.newIDs,interval,row.last_sent,now);
   const status=next.reached===0?'Sources unavailable; retrying':next.broad?'Search too broad for one or more feeds; narrow your search':'Checked '+next.reached+' sources';
   // Persist the new baseline and digest queue before delivery, so failed pushes or source outages
   // cannot lose discovered matches. Revision and previous-check filters guard concurrent edits.
   const claim=await db(table+filter(row)+(row.last_checked?'&last_checked=eq.'+encodeURIComponent(row.last_checked):'&last_checked=is.null'),'PATCH',{last_checked:now,status,seen:next.seen,pending:queue.ids,pending_since:queue.since});
   if(!claim?.length)continue;
   checked++;
   if(queue.due){
    const result=await ping(row,cfg,queue.ids.length);
    if(result==='expired')continue;
    if(result==='retry'){await db(table+filter(row),'PATCH',{status:'Notification delivery will retry'});continue}
    notified++;
    await db(table+filter(row),'PATCH',{pending:[],pending_since:null,last_sent:now});
   }
  }catch{/* Continue with other devices; never log subscription URLs or search terms. */}
 }
 return {checked,notified};
}
Deno.serve(async(req:Request)=>{
 if(req.headers.get('origin')&&req.headers.get('origin')!==ORIGIN)return reply({},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(req.method!=='POST')return reply({},405);
 try{
  const cron=req.headers.get('x-jobwatch-cron');
  if(cron){if(cron.length!==64)return reply({},403);const cfg=await config();if(!same(cron,cfg.newspaper_jobwatch_cron))return reply({},403);return reply(await scheduled(cfg))}
  const owner=await verified(req);if(!owner)return reply({error:'Sign in to manage notifications.'},401);
  const reader=req.body?.getReader();if(!reader)return reply({},400);
  let n=0,raw='';const decoder=new TextDecoder();while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>7000){await reader.cancel();return reply({},413)}raw+=decoder.decode(value,{stream:true})}
  const body=JSON.parse(raw+decoder.decode()),site=body.newspaper;if(!Object.hasOwn(SITES,site))return reply({},400);
  if(body.action==='key'){const cfg=await config();return reply({publicKey:cfg.newspaper_jobwatch_public})}
  const sub=validSubscription(body.subscription);if(!sub)return reply({error:'Unsupported push subscription.'},400);
  const endpoint_id=await getID(sub.endpoint);
  const path=table+'?endpoint_id=eq.'+endpoint_id;
  const found=await db(path);
  const row=found?.[0];
  if(row&&(row.user_id!==owner||row.newspaper!==site))return reply({error:'This browser subscription belongs to a different account. Disable it on that account first.'},409);
  if(body.action==='status')return reply({enabled:!!row,...(row?{q:row.q,location:row.location,live:row.live,lastChecked:row.last_checked,lastSent:row.last_sent,status:row.status,preferences:row.preferences,pendingCount:row.pending?.length??0,pendingSince:row.pending_since}:{})});
  if(body.action==='disable'){if(row)await db(table+filter(row),'DELETE');return reply({enabled:false})}
  if(body.action==='test'){
   if(!row)return reply({error:'Enable background notifications first.'},400);
   if(row.last_test&&Date.now()-Date.parse(row.last_test)<60000)return reply({error:'Wait one minute before sending another test.'},429);
   const claim=await db(table+filter(row)+(row.last_test?'&last_test=eq.'+encodeURIComponent(row.last_test):'&last_test=is.null'),'PATCH',{last_test:new Date().toISOString()});
   if(!claim?.length)return reply({error:'A test is already in progress.'},429);
   const result=await ping(row,await config(),0,true);
   return result==='sent'?reply({ok:true}):reply({error:'Push provider did not accept the test; try re-enabling notifications.'},502);
  }
  if(body.action!=='enable')return reply({},400);
  // Preserve compatibility for devices created by the previous newspaper release, but never
  // allow an old client to overwrite an existing structured preference profile.
  const prefs=body.preferences===undefined?null:normalizePreferences(body.preferences);
  if(body.preferences!==undefined&&!prefs)return reply({error:'Choose one or more roles and locations, and a valid alert frequency.'},400);
  if(row?.preferences&&!prefs)return reply({error:'Refresh the newspaper to update your saved alert preferences.'},409);
  const q=prefs?prefs.roles[0]:typeof body.q==='string'?body.q.trim():'';
  const location=prefs?prefs.locations[0]:typeof body.location==='string'?body.location.trim():'',live=body.live===true;
  if(q.length<2||q.length>100||location.length>100)return reply({error:'Enter a role keyword of 2 to 100 characters.'},400);
  if(!row){const count=await db(table+'?user_id=eq.'+owner+'&select=endpoint_id&limit=8');if(count.length>=8)return reply({error:'Device limit reached. Disable notifications on an older device.'},429)}
  const fingerprint=(p:any)=>p?JSON.stringify({roles:p.roles.map((x:string)=>x.toLowerCase()).sort(),locations:p.locations.map((x:string)=>x.toLowerCase()).sort(),exclude:p.exclude.map((x:string)=>x.toLowerCase()).sort()}):null;
  const changed=!row||fingerprint(prefs)!==fingerprint(row.preferences)||(!prefs&&(q!==row.q||location!==row.location))||live!==row.live;
  const data={q,location,live,preferences:prefs,subscription:sub,revision:crypto.randomUUID(),updated_at:new Date().toISOString(),...(changed?{seen:{},pending:[],pending_since:null,last_checked:null,status:'Waiting for first check'}:{})};
  if(row){const updated=await db(table+filter(row),'PATCH',data);if(!updated?.length)return reply({error:'Preferences changed on another device. Reload and retry.'},409)}
  else await db(table,'POST',{...data,user_id:owner,newspaper:site,endpoint_id});
  return reply({enabled:true,q,location,live,preferences:prefs,pendingCount:changed?0:(row.pending?.length??0),pendingSince:changed?null:row.pending_since,status:changed?'Waiting for first check':row.status,lastChecked:changed?null:row.last_checked,lastSent:row?.last_sent});
 }catch{return reply({error:'Job notification service temporarily unavailable.'},503)}
});
