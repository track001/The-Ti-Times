// Single authority for newspaper account state; tokens never go into localStorage.
const URL='https://txlqcasoytjcczckmcps.supabase.co',KEY='sb_publishable_LSUjkUHmaKMVrkNej6wHdA_941AJc_z',SITE='ti',STORE='newspaper-session:'+SITE;
const valid=k=>k.startsWith('ti-');
const scopes='https://www.googleapis.com/auth/calendar.events.readonly https://www.googleapis.com/auth/calendar.calendarlist.readonly https://www.googleapis.com/auth/tasks';
let session=null,cache=new Map(),queue=Promise.resolve(),refreshJob=null,timer=null,epoch=0;
let snapshot={state:'signed-out',user:null,googleConnected:false,message:''};
const listeners=new Set();
export const subscribeAccount=fn=>{listeners.add(fn);return()=>listeners.delete(fn)};
export const getAccountSnapshot=()=>snapshot;
function publish(state,message=''){
 snapshot={state,user:state==='signed-in'?{id:session?.user?.id,email:session?.user?.email}:null,googleConnected:state==='signed-in'&&session?.google_services===true&&!!session?.provider_token,message};
 for(const fn of listeners)fn();
}
function status(s){window.dispatchEvent(new CustomEvent('desk-status',{detail:s}))}
function persist(){try{if(session)sessionStorage.setItem(STORE,JSON.stringify(session));else sessionStorage.removeItem(STORE)}catch{}}
function expiry(token){try{const part=token.split('.')[1];return Number(JSON.parse(atob(part.replace(/-/g,'+').replace(/_/g,'/'))).exp)*1000}catch{return 0}}
function schedule(delay){clearTimeout(timer);if(session)timer=setTimeout(()=>{ensureSession().catch(()=>{})},Math.max(1000,delay??(expiry(session.access_token)-Date.now()-60000)))}
function clearAccount(message=''){epoch++;clearTimeout(timer);session=null;cache.clear();persist();publish('signed-out',message)}
const oauth=new URLSearchParams(location.hash.slice(1));
export const returningFromOAuth=oauth.has('access_token');
const WHITEBOARD_RETURN=STORE+':whiteboard-return';
export const returningFromWhiteboardOAuth=(()=>{try{const at=Number(sessionStorage.getItem(WHITEBOARD_RETURN));const returning=returningFromOAuth||oauth.has('error')||oauth.has('error_description');if(returning)sessionStorage.removeItem(WHITEBOARD_RETURN);return returning&&at>0&&Date.now()-at<15*60*1000}catch{return false}})();
export function signInForWhiteboard(){try{sessionStorage.setItem(WHITEBOARD_RETURN,String(Date.now()))}catch{}signIn()}

const readIntent=key=>{try{const v=JSON.parse(sessionStorage.getItem(key)||'null');return v&&Date.now()-v.at<10*60*1000?v:null}catch{return null}};
const callback=returningFromOAuth||oauth.has('error')||oauth.has('error_description');
const GOOGLE_CONNECT=STORE+':google-connect-intent',ACCOUNT_RETURN=STORE+':account-return';
const googleConnectIntent=callback?readIntent(GOOGLE_CONNECT):null;
export const returningAccountTab=callback?readIntent(ACCOUNT_RETURN)?.tab:null;
const ACCOUNT_TAB=STORE+':account-tab';
export function rememberAccountTab(tab){try{sessionStorage.setItem(ACCOUNT_TAB,tab)}catch{}}
function clearIntent(key){try{sessionStorage.removeItem(key)}catch{}}
function stripCallback(){history.replaceState(null,'',location.pathname+location.search)}
function oauthSession(){
 const connected=!!googleConnectIntent;
 return {access_token:oauth.get('access_token'),refresh_token:oauth.get('refresh_token'),provider_token:connected?oauth.get('provider_token'):null,google_services:connected};
}
function discardOAuth(){for(const k of ['access_token','refresh_token','provider_token','provider_refresh_token'])oauth.delete(k)}
export function signIn(connect=false,{returnToTab=false}={}){
 clearIntent(GOOGLE_CONNECT);clearIntent(ACCOUNT_RETURN);
 try{
  if(connect)sessionStorage.setItem(GOOGLE_CONNECT,JSON.stringify({at:Date.now()}));
  if(returnToTab)sessionStorage.setItem(ACCOUNT_RETURN,JSON.stringify({at:Date.now(),tab:sessionStorage.getItem(ACCOUNT_TAB)||'Feed'}));
 }catch{}
 const p=new URLSearchParams({provider:'google',redirect_to:location.origin+import.meta.env.BASE_URL});
 if(connect){p.set('scopes',scopes);p.set('prompt','consent')}
 location.assign(URL+'/auth/v1/authorize?'+p);
}
async function raw(path,method='GET',body,token){
 const r=await fetch(URL+path,{redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000),method,headers:{apikey:KEY,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(method==='POST'&&path.startsWith('/rest/v1/newspaper_desk')?{Prefer:'resolution=merge-duplicates,return=minimal'}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 if(!r.ok){const err=new Error('Account request failed ('+r.status+')');err.status=r.status;throw err}
 const t=await r.text();return t?JSON.parse(t):null;
}
const terminal=e=>[400,401,403,422].includes(e?.status);
async function hydrate(s,generation,importLegacy=false){
 const rows=await raw('/rest/v1/newspaper_desk?newspaper=eq.'+SITE+'&select=item_key,payload','GET',undefined,s.access_token);
 if(generation!==epoch)throw Error('Session changed');
 cache.clear();
 for(const row of rows||[])if(valid(row.item_key)&&typeof row.payload?.value==='string')cache.set(row.item_key,row.payload.value);
 if(importLegacy){
 const legacy=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&valid(k)&&!k.startsWith('ti-whiteboard:')&&!cache.has(k))legacy.push(k)}
 if(legacy.length&&confirm('Import existing browser progress into '+s.user.email+'? Existing account records will not be replaced.')){
 const records=legacy.map(k=>({user_id:s.user.id,newspaper:SITE,item_key:k,payload:{value:localStorage.getItem(k)},updated_at:new Date().toISOString()}));
 await raw('/rest/v1/newspaper_desk','POST',records,s.access_token);
 if(generation!==epoch)throw Error('Session changed');
 for(const row of records){cache.set(row.item_key,row.payload.value);localStorage.removeItem(row.item_key)}
 }}
}
async function ensureSession(force=false){
 if(!session)throw Error('Sign in to continue.');
 if(refreshJob)return refreshJob;
 if(!force&&snapshot.state==='signed-in'&&expiry(session.access_token)>Date.now()+60000)return session;
 const prior=session,generation=epoch;
 refreshJob=(async()=>{
 try{
 let next=prior;
 if(force||expiry(prior.access_token)<=Date.now()+60000){
 if(!prior.refresh_token){
 if(!force&&expiry(prior.access_token)>Date.now()){schedule(expiry(prior.access_token)-Date.now());return prior}
 clearAccount('Your session expired. Sign in once to enable automatic renewal.');throw Error('Session expired');
 }
 const data=await raw('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:prior.refresh_token});
 if(generation!==epoch)throw Error('Session changed');
 if(!data?.access_token||!data?.refresh_token||!data?.user?.id){clearAccount('Session could not be renewed. Sign in again.');throw Error('Invalid refresh response')}
 if(prior.user?.id&&prior.user.id!==data.user.id){clearAccount('Account changed. Sign in again.');throw Error('Account changed')}
 next={access_token:data.access_token,refresh_token:data.refresh_token,provider_token:session?.provider_token||null,google_services:session?.google_services===true,user:data.user};
 session=next;persist();
 }
 if(snapshot.state!=='signed-in'){
 const user=await raw('/auth/v1/user','GET',undefined,next.access_token);
 if(generation!==epoch)throw Error('Session changed');
 next={...next,user};session=next;persist();await hydrate(next,generation);
 }
 if(generation!==epoch)throw Error('Session changed');
 publish('signed-in');schedule();return session;
 }catch(e){
 if(generation!==epoch)throw e;
 if(terminal(e)){clearAccount('Your session is no longer valid. Sign in again.')}
 else if(expiry(session?.access_token||'')<=Date.now()||snapshot.state!=='signed-in'){cache.clear();publish('unavailable','Account connection unavailable. Retrying automatically; sign in again if needed.');schedule(15000)}
 else schedule(15000);
 throw e;
 }
 })();
 try{return await refreshJob}finally{refreshJob=null}
}
async function request(path,method='GET',body){
 const s=await ensureSession(),generation=epoch;
 try{return await raw(path,method,body,s.access_token)}
 catch(e){
 if(generation!==epoch)throw Error('Session changed');
 if(e.status!==401)throw e;
 // A concurrent request may already have rotated the token.
 const next=session?.access_token!==s.access_token?await ensureSession():await ensureSession(true);
 if(generation!==epoch)throw Error('Session changed');
 try{return await raw(path,method,body,next.access_token)}catch(err){if(err.status===401&&generation===epoch)clearAccount('Your session is no longer valid. Sign in again.');throw err}
 }
}
export const accountReady=()=>snapshot.state==='signed-in'&&!!session&&expiry(session.access_token)>Date.now();
export function requireAccount(){
 if(accountReady())return true;
 if(snapshot.state==='unavailable'){alert('Account connection unavailable. Please retry or sign in again.');return false}
 if(session){ensureSession().catch(()=>{});alert('Renewing your session. Please try again shortly.');return false}
 window.dispatchEvent(new Event('ti-account-request'));return false;
}
export const accountStorage={
 getItem(k){return accountReady()&&valid(k)?cache.get(k)??null:null},
 setItem(k,v){
 if(!valid(k)||!accountReady())return Promise.resolve(false);v=String(v);
 const generation=epoch;
 if(cache.get(k)===v)return queue.then(()=>generation===epoch&&cache.get(k)===v);
 const previous=cache.get(k);cache.set(k,v);status('Saving to account…');
 const row={user_id:session.user.id,newspaper:SITE,item_key:k,payload:{value:v},updated_at:new Date().toISOString()};
 queue=queue.catch(()=>{}).then(()=>{if(generation!==epoch)throw Error('Session changed');return request('/rest/v1/newspaper_desk','POST',[row])}).then(()=>{if(generation!==epoch)return false;status('Saved to account');return true}).catch(()=>{if(generation!==epoch)return false;if(cache.get(k)===v){if(previous===undefined)cache.delete(k);else cache.set(k,previous)}status('Unable to save. Refresh and retry.');return false});
 return queue;
 }};
export async function googleAccessToken(){const s=await ensureSession();if(s.google_services!==true||!s.provider_token)throw Error('Connect Google Calendar and Tasks to continue.');return s.provider_token}
export function clearGoogleAccess(token){if(session?.provider_token===token){session={...session,provider_token:null,google_services:false};persist();if(snapshot.state==='signed-in')publish('signed-in')}}
export async function signOut(){
 const current=session;clearAccount();
 if(current?.access_token){try{await raw('/auth/v1/logout?scope=local','POST',undefined,current.access_token)}catch{publish('signed-out','Signed out on this tab. Server session revocation could not be confirmed.')}}
}
export async function initializeAccount(){
 if(callback){stripCallback();clearIntent(GOOGLE_CONNECT);clearIntent(ACCOUNT_RETURN)}
 const oauthError=oauth.has('error')||oauth.has('error_description');
 const connectionCancelled=oauthError&&!!googleConnectIntent;
 if(oauthError&&!connectionCancelled){clearAccount('Google sign-in was not completed. Try again.');return}
 try{
 if(returningFromOAuth&&!oauthError){session=oauthSession();discardOAuth();persist()}
 else {try{session=JSON.parse(sessionStorage.getItem(STORE)||'null')}catch{session=null}}
 if(!session?.access_token){clearAccount();return}
 if(expiry(session.access_token)<=Date.now()+60000&&session.refresh_token){await ensureSession();return}
 const generation=epoch;
 try{
 const user=await raw('/auth/v1/user','GET',undefined,session.access_token);
 if(generation!==epoch)return;
 session={...session,user};persist();await hydrate(session,generation,true);publish('signed-in',connectionCancelled?'Google services connection was cancelled. Your newspaper account is still signed in.':'');schedule();
 }catch(e){if(generation!==epoch)return;if(e.status===401&&session?.refresh_token){await ensureSession(true);return}if(terminal(e)){clearAccount('Your session expired or was revoked. Sign in again.');return}throw e}
 }catch(e){if(session){cache.clear();publish('unavailable','Account connection unavailable. Retrying automatically; sign in again if needed.');schedule(15000)}}
}
function check(){if(session&&(snapshot.state==='unavailable'||expiry(session.access_token)<=Date.now()+60000))ensureSession().catch(()=>{})}
window.addEventListener('focus',check);window.addEventListener('online',check);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check()});

// Signed-in commercial flight telemetry; the edge function verifies ownership and the scheduled window.
export const lookupAircraft=callsigns=>request('/functions/v1/newspaper-flight-positions','POST',{callsigns});

// Signed-in nearby passenger aircraft lookup, using only a coarse observer area.
export const lookupNearbyAircraft=area=>request('/functions/v1/newspaper-nearby-aircraft','POST',area);

// Global official alert feeds; no itinerary or location details are transmitted.
export const lookupFlightAlerts=()=>request('/functions/v1/newspaper-flight-alerts','POST',{});


// Whiteboard gallery: separate immutable snapshots, never hydrated with ordinary desk data.
function galleryFilter(owner){
 if(snapshot.user?.id!==owner||!owner)throw Error('Sign in to your gallery.');
 return '/rest/v1/newspaper_whiteboard_gallery?user_id=eq.'+encodeURIComponent(owner)+'&newspaper=eq.'+SITE;
}
async function galleryCall(owner,path,method='GET',body){
 const generation=epoch;
 if(snapshot.user?.id!==owner||!owner)throw Error('Account changed');
 const result=await request(path,method,body);
 if(generation!==epoch||snapshot.user?.id!==owner)throw Error('Account changed');
 return result;
}
export const listWhiteboardGallery=(owner,offset=0,limit=13)=>galleryCall(owner,galleryFilter(owner)+'&select=id,created_at,thumbnail&order=created_at.desc,id.desc&limit='+Math.min(13,Math.max(1,Math.floor(limit)))+'&offset='+Math.max(0,Math.floor(offset)));
export const saveWhiteboardDrawing=(owner,{image_png,thumbnail})=>{galleryFilter(owner);return galleryCall(owner,'/rest/v1/newspaper_whiteboard_gallery','POST',{user_id:owner,newspaper:SITE,image_png,thumbnail})};
export const loadWhiteboardDrawing=async(owner,id)=>(await galleryCall(owner,galleryFilter(owner)+'&id=eq.'+encodeURIComponent(id)+'&select=id,created_at,image_png&limit=1'))?.[0]||null;
export const deleteWhiteboardDrawing=(owner,id)=>galleryCall(owner,galleryFilter(owner)+'&id=eq.'+encodeURIComponent(id),'DELETE');

// A dedicated, RLS-protected shared wishlist; never change private desk policies.
export async function loadDiningAccess(){
  return (await request('/rest/v1/rpc/newspaper_dining_access','POST',{}))===true;
}
export function loadSharedRestaurants(){
  return request('/rest/v1/newspaper_dining_wishlist?select=restaurant_key,created_at&order=created_at.desc');
}
export async function writeSharedRestaurant(key,saved){
  if(saved){
    try{await request('/rest/v1/newspaper_dining_wishlist','POST',{restaurant_key:key})}
    catch(e){if(e.status!==409)throw e}
  }else await request('/rest/v1/newspaper_dining_wishlist?restaurant_key=eq.'+encodeURIComponent(key),'DELETE');
}

// Strip private query and fragment data before resolving a public bookmark title.
export async function lookupBookmarkTitle(url){
 const u=new globalThis.URL(url);if(u.protocol!=='https:'||u.username||u.password||u.port)return null;u.search='';u.hash='';
 const data=await request('/functions/v1/newspaper-bookmark-title','POST',{url:u.href});return typeof data?.title==='string'?data.title:null;
}
