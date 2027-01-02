// Single authority for newspaper account state; tokens never go into localStorage.
const URL='https://txlqcasoytjcczckmcps.supabase.co',KEY='sb_publishable_LSUjkUHmaKMVrkNej6wHdA_941AJc_z',SITE='ti',STORE='newspaper-session:'+SITE;
const valid=k=>typeof k==='string'&&k.startsWith('ti-');
// Reject accidental plaintext writes to the versioned encrypted-vault storage slot.
const validPayload=(k,v)=>{if((!k.endsWith('-travel-vault')&&k!=='ti-address-history-vault'&&!k.startsWith('ti-private-diary-'))||v==='')return true;try{const x=JSON.parse(v);return Object.keys(x).sort().join(',')==='ciphertext,iterations,iv,kdf,salt,v'&&x.v===1&&x.kdf==='PBKDF2-SHA256'&&x.iterations===600000&&/^[A-Za-z0-9+/]{22}==$/.test(x.salt)&&/^[A-Za-z0-9+/]{16}$/.test(x.iv)&&typeof x.ciphertext==='string'&&x.ciphertext.length>=24&&x.ciphertext.length<=666688&&/^[A-Za-z0-9+/]+={0,2}$/.test(x.ciphertext)}catch{return false}};
const scopes='https://www.googleapis.com/auth/calendar.events.readonly https://www.googleapis.com/auth/calendar.calendarlist.readonly https://www.googleapis.com/auth/tasks';
let session=null,cache=new Map(),queue=Promise.resolve(),refreshJob=null,timer=null,epoch=0;
let snapshot={state:'signed-out',user:null,canSignOut:false,googleConnected:false,message:''};
const listeners=new Set();
export const subscribeAccount=fn=>{listeners.add(fn);return()=>listeners.delete(fn)};
export const getAccountSnapshot=()=>snapshot;
function publish(state,message='',signInHref=''){
 snapshot={state,canSignOut:!!session,user:state==='signed-in'?{id:session?.user?.id,email:session?.user?.email}:null,diningOnly:state==='signed-in'&&diningOnly,googleConnected:state==='signed-in'&&!diningOnly&&session?.google_services===true&&!!session?.provider_token,message,signInHref};
 for(const fn of listeners)fn();
}
function status(s){window.dispatchEvent(new CustomEvent('desk-status',{detail:s}))}
function persist(){if(session&&!session.paperStart)session.paperStart=Date.now();try{if(session)sessionStorage.setItem(STORE,JSON.stringify(session));else sessionStorage.removeItem(STORE)}catch{}}
function expiry(token){try{const part=token.split('.')[1];return Number(JSON.parse(atob(part.replace(/-/g,'+').replace(/_/g,'/'))).exp)*1000}catch{return 0}}
function schedule(delay){clearTimeout(timer);if(session)timer=setTimeout(()=>{ensureSession().catch(()=>{})},Math.max(1000,delay??(expiry(session.access_token)-Date.now()-60000)))}
function clearAccount(message=''){forgetDevice(session);epoch++;clearTimeout(timer);session=null;cache.clear();persist();publish('signed-out',message)}
// Supabase OAuth code flow with PKCE S256; never accept bearer tokens from the URL.
const PKCE=STORE+':pkce',WHITEBOARD_RETURN=STORE+':whiteboard-return';
const GOOGLE_CONNECT=STORE+':google-connect-intent',ACCOUNT_RETURN=STORE+':account-return';
const readIntent=(key,storage=sessionStorage)=>{try{const v=JSON.parse(storage.getItem(key)||'null');const age=Date.now()-v?.at;return v&&Number.isFinite(age)&&age>=0&&age<10*60*1000?v:null}catch{return null}};
const clearIntent=(key,storage=sessionStorage)=>{try{storage.removeItem(key)}catch{}};
const query=new URLSearchParams(location.search),fragment=new URLSearchParams(location.hash.slice(1));
const oauthCode=query.get('code'),oauthError=query.has('error')||query.has('error_description')||fragment.has('error')||fragment.has('error_description');
const legacy=['access_token','refresh_token','id_token','provider_token','provider_refresh_token'].some(k=>fragment.has(k)||query.has(k));
const callback=!!(oauthCode||oauthError||legacy);
const proof=callback?readIntent(PKCE):null;
const validProof=p=>!!p&&/^[A-Za-z0-9_-]{43}$/.test(p.verifier)&&['signin','connect','arcade','popup'].includes(p.mode);
export const returningFromOAuth=!!oauthCode&&validProof(proof)&&!legacy;
const googleConnectIntent=proof?.mode==='connect'&&validProof(proof)?proof:null;
export let returningTravel=returningFromOAuth&&proof?.mode==='connect'&&proof?.travelDocs===true;
export function consumeTravelReturn(owner){
 if(!returningTravel||snapshot.user?.id!==owner)return false;
 returningTravel=false;return true
}
export const returningAccountTab=returningFromOAuth||oauthError&&validProof(proof)?readIntent(ACCOUNT_RETURN)?.tab:null;
export const returningFromWhiteboardOAuth=(()=>{try{const at=Number(sessionStorage.getItem(WHITEBOARD_RETURN));if(callback)clearIntent(WHITEBOARD_RETURN);return (returningFromOAuth||oauthError&&validProof(proof))&&at>0&&Date.now()-at<15*60*1000}catch{return false}})();
export function signInForWhiteboard(){try{sessionStorage.setItem(WHITEBOARD_RETURN,String(Date.now()))}catch{}return signIn()}
function stripCallback(){const clean=new URLSearchParams(location.search);for(const k of ['code','error','error_code','error_description','access_token','refresh_token','provider_token','provider_refresh_token'])clean.delete(k);history.replaceState(null,'',location.pathname+(clean.size?'?'+clean:''))}
const base64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function createProof(mode,owner=null){const verifier=base64url(crypto.getRandomValues(new Uint8Array(32)));const challenge=base64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));const topic=typeof document==='undefined'?null:document.querySelector?.('main[data-topic]')?.dataset?.topic;
  const section=["Feed","Church","Current Events","Flight Tracker","Weather","Cyber & Tech","AI & Emerging Technology","DoD · Space & Cyber","Space & Aviation","Climbing","Learning","Daily Games","Wellbeing","Finance","Restaurants of the Week","Entertainment","Streaming","Whiteboard","Piano","Art Gallery","Career","Systems Engineering","Technical Overview","Overview","Digital Signal Processing","Electrical Engineering","Quantitative Finance","Chess","Speedcubing","Competition Climbing","Gaming","The Garage","Career Opportunities","The Human Element","Ti’s Café","My Desk","Other section","Saved","Personal workspace","MRT-C","ENGR 3040"].includes(topic)?topic:'Other section';
  return {at:Date.now(),mode,owner,verifier,challenge,section}}
function authURL(p,connect=false){const params=new URLSearchParams({provider:'google',redirect_to:location.origin+import.meta.env.BASE_URL,code_challenge:p.challenge,code_challenge_method:'s256'});if(connect){params.set('scopes',scopes+(p.travelDocs?' https://www.googleapis.com/auth/documents.readonly':'')+(p.travelDrive?' https://www.googleapis.com/auth/drive.readonly':'')+(p.petSheets?' https://www.googleapis.com/auth/spreadsheets.readonly':''));params.set('include_granted_scopes','true');params.set('prompt','select_account consent')}else params.set('prompt','select_account');return URL+'/auth/v1/authorize?'+params}
async function exchangeCode(code,p){if(!validProof(p)||typeof code!=='string'||!code||code.length>512)throw Error('Invalid sign-in callback');const data=await raw('/auth/v1/token?grant_type=pkce','POST',{auth_code:code,code_verifier:p.verifier});if(!data?.access_token||!data?.refresh_token||expiry(data.access_token)<=Date.now())throw Error('Invalid sign-in response');const connected=p.mode==='connect'&&typeof data.provider_token==='string'&&!!data.provider_token;return {access_token:data.access_token,refresh_token:data.refresh_token,provider_token:connected?data.provider_token:null,google_services:connected}}
const ACCOUNT_TAB=STORE+':account-tab';
export function rememberAccountTab(tab){try{sessionStorage.setItem(ACCOUNT_TAB,tab)}catch{}}
export async function signIn(connect=false,{returnToTab=false,travelDocs=false,travelDrive=false,petSheets=false}={}){
 clearIntent(GOOGLE_CONNECT);clearIntent(ACCOUNT_RETURN);clearIntent(PKCE);
 publish(snapshot.state,'Preparing secure Google sign-in…');
 try{
  const optional=connect===true&&snapshot.state==='signed-in'&&!!snapshot.user?.id;
  const p=await createProof(optional?'connect':'signin',optional?snapshot.user.id:null);if(optional&&travelDocs)p.travelDocs=true;if(optional&&travelDrive)p.travelDrive=true;if(optional&&petSheets)p.petSheets=true;
  sessionStorage.setItem(PKCE,JSON.stringify(p));
  if(returnToTab)sessionStorage.setItem(ACCOUNT_RETURN,JSON.stringify({at:Date.now(),tab:sessionStorage.getItem(ACCOUNT_TAB)||'Feed'}));
  const destination=authURL(p,optional);
  publish(snapshot.state,'Opening Google. If nothing happens, use Continue to Google below.',destination);
  location.assign(destination);return true;
 }catch{clearIntent(PKCE);publish(snapshot.state,'Unable to start secure Google sign-in. Open the newspaper directly in Safari or Chrome and retry.');return false}
}
async function raw(path,method='GET',body,token){
 const r=await fetch(URL+path,{redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000),method,headers:{apikey:KEY,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(method==='PATCH'&&(path.startsWith('/rest/v1/paper_private_dialogue')||path.startsWith('/rest/v1/paper_home')||path.startsWith('/rest/v1/newspaper_shared_competitions')||path.startsWith('/rest/v1/newspaper_shared_grocery')||path.startsWith('/rest/v1/newspaper_shared_recipes?')||path.startsWith('/rest/v1/newspaper_stream_watch?')||path.startsWith('/rest/v1/newspaper_omakase_visits')||path.startsWith('/rest/v1/newspaper_omakase_ratings')||path.startsWith('/rest/v1/newspaper_desk?')&&path.includes('item_key=eq.ti-address-history-vault'))?{Prefer:'return=representation'}:{}),...(method==='POST'&&path.startsWith('/rest/v1/newspaper_omakase_ratings?')?{Prefer:'resolution=merge-duplicates,return=representation'}:{}),...(method==='POST'&&path.startsWith('/rest/v1/newspaper_dining_ratings')?{Prefer:'resolution=merge-duplicates,return=minimal'}:{}),...(method==='POST'&&path.startsWith('/rest/v1/newspaper_desk')?{Prefer:path==='/rest/v1/newspaper_desk?select=item_key'?'return=minimal':'resolution=merge-duplicates,return=minimal'}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 if(!r.ok){const err=new Error('Account request failed ('+r.status+')');err.status=r.status;throw err}
 const t=await r.text();return t?JSON.parse(t):null;
}
const terminal=e=>[400,401,403,422].includes(e?.status);
let diningOnly=false;
async function verifyAccountMember(token){
 diningOnly=false;
 if(await raw('/rest/v1/rpc/newspaper_account_access','POST',{},token)!==true){
  const pending=await raw('/rest/v1/rpc/manage_households','POST',{op:'pending',args:{}},token).catch(()=>null)
  let waiting=false
  if(pending?.id&&pending.label&&window.confirm('Join '+pending.label+'? Shared lists, meals, and bills will be visible to both members. Your personal desk stays private. Only accept a household you recognize.')){
   if(await raw('/rest/v1/rpc/manage_households','POST',{op:'accept',args:{id:pending.id,revision:pending.revision}},token)===true)return
   waiting=true
  }
  const link=await raw('/rest/v1/rpc/family_travel_document','POST',{},token).catch(()=>'')
  if(typeof link==='string'&&link.startsWith('https://')){diningOnly=true;return}
  if(waiting){const e=Error('Accepted. Sign in again once your partner accepts.');e.accountDenied=true;e.status=403;throw e}
  const error=Error('This Google account is not approved for the private newspaper desk.');error.status=403;error.accountDenied=true;throw error;
 }
}
async function hydrate(s,generation){
 if(paperExpired(s)){const e=Error('Session expired. Sign in again.');e.status=403;e.accountDenied=true;throw e}
 await verifyAccountMember(s.access_token);
 if(generation!==epoch)throw Error('Session changed');
 // The server records only newly created verified sessions and deduplicates by session ID.
 void raw('/rest/v1/rpc/newspaper_record_signin','POST',{p_newspaper:SITE},s.access_token).catch(()=>{});
 if(diningOnly){cache.clear();return;}
 const rows=await raw('/rest/v1/newspaper_desk?newspaper=eq.'+SITE+'&user_id=eq.'+encodeURIComponent(s.user.id)+'&select=item_key,payload','GET',undefined,s.access_token);
 if(generation!==epoch)throw Error('Session changed');
 cache.clear();
 for(const row of rows||[])if(valid(row.item_key)&&typeof row.payload?.value==='string'&&validPayload(row.item_key,row.payload.value))cache.set(row.item_key,row.payload.value);
 // Legacy unowned browser records are intentionally never imported into an account.
}

async function ensureSession(force=false){
 if(paperExpired(session)){void signOut();throw Error('Session expired. Sign in again.')}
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
 const data=await rotateDevice(prior,saved=>raw('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:saved.refresh_token}));
 if(generation!==epoch)throw Error('Session changed');
 if(!data?.access_token||!data?.refresh_token||!data?.user?.id){clearAccount('Session could not be renewed. Sign in again.');throw Error('Invalid refresh response')}
 if(prior.user?.id&&prior.user.id!==data.user.id){clearAccount('Account changed. Sign in again.');throw Error('Account changed')}
 next={deviceId:prior.deviceId,deviceUntil:prior.deviceUntil,paperStart:prior.paperStart||Date.now(),access_token:data.access_token,refresh_token:data.refresh_token,provider_token:session?.provider_token||null,google_services:session?.google_services===true,user:data.user};
 session=next;persist();
 }
 if(snapshot.state==='signed-in')await verifyAccountMember(next.access_token);
 if(snapshot.state!=='signed-in'){
 const user=await raw('/auth/v1/user','GET',undefined,next.access_token);
 if(generation!==epoch)throw Error('Session changed');
 next={...next,user};session=next;persist();await hydrate(next,generation);
 }
 if(generation!==epoch)throw Error('Session changed');
 publish('signed-in');schedule();return session;
 }catch(e){
 if(generation!==epoch)throw e;
 if(terminal(e)){clearAccount(e.accountDenied?e.message:'Your session is no longer valid. Sign in again.')}
 else if(expiry(session?.access_token||'')<=Date.now()||snapshot.state!=='signed-in'){cache.clear();publish('unavailable','Account connection unavailable. Retrying automatically; sign in again if needed.');schedule(15000)}
 else schedule(15000);
 throw e;
 }
 })();
 try{return await refreshJob}finally{refreshJob=null}
}
async function request(path,method='GET',body){
 const generation=epoch,owner=snapshot.user?.id;
 const s=await ensureSession();
 if(generation!==epoch||!owner||owner!==s.user?.id)throw Error('Session changed');
 const checked=async token=>{if(diningOnly&&path!=='/rest/v1/rpc/family_travel_document'&&!(method==='POST'&&((path==='/rest/v1/rpc/newspaper_help_announcements'||path==='/rest/v1/rpc/newspaper_help_replies')&&['inbox','read'].includes(body?.operation)||path==='/rest/v1/paper_feedback'&&['Bug','Idea','Question'].includes(body?.category))))throw Error('This sign-in is limited to the shared travel document.');const result=await raw(path,method,body,token);if(generation!==epoch||owner!==snapshot.user?.id||!accountReady())throw Error('Session changed');return result};
 try{return await checked(s.access_token)}
 catch(e){
 if(generation!==epoch)throw Error('Session changed');
 if(e.status!==401)throw e;
 // A concurrent request may already have rotated the token.
 const next=session?.access_token!==s.access_token?await ensureSession():await ensureSession(true);
 if(generation!==epoch)throw Error('Session changed');
 try{return await checked(next.access_token)}catch(err){if(err.status===401&&generation===epoch)clearAccount('Your session is no longer valid. Sign in again.');throw err}
 }
}
export const accountReady=()=>snapshot.state==='signed-in'&&!!session&&expiry(session.access_token)>Date.now();
export function requireAccount(){
 if(accountReady()){if(diningOnly){alert('This sign-in is limited to the shared travel document.');return false;}return true;}
 if(snapshot.state==='unavailable'){alert('Account connection unavailable. Please retry or sign in again.');return false}
 if(session){ensureSession().catch(()=>{});alert('Renewing your session. Please try again shortly.');return false}
 window.dispatchEvent(new Event('ti-account-request'));return false;
}
export const accountStorage={
 getItem(k){return accountReady()&&valid(k)?cache.get(k)??null:null},
 keys(prefix){return accountReady()&&valid(prefix)?[...cache.keys()].filter(k=>k.startsWith(prefix)):[]},
 setItem(k,v){
 if(!valid(k)||!accountReady()||diningOnly)return Promise.resolve(false);v=String(v);if(!validPayload(k,v))return Promise.resolve(false);
 const generation=epoch;
 if(cache.get(k)===v)return queue.then(()=>generation===epoch&&cache.get(k)===v);
 const previous=cache.get(k);cache.set(k,v);status('Saving to account…');
 const row={user_id:session.user.id,newspaper:SITE,item_key:k,payload:{value:v},updated_at:new Date().toISOString()};
 queue=queue.catch(()=>{}).then(()=>{if(generation!==epoch)throw Error('Session changed');return request('/rest/v1/newspaper_desk','POST',[row])}).then(()=>{if(generation!==epoch)return false;status('Saved to account');return true}).catch(()=>{if(generation!==epoch)return false;if(cache.get(k)===v){if(previous===undefined)cache.delete(k);else cache.set(k,previous)}status('Unable to save. Refresh and retry.');return false});
 return queue;
 }};
export async function googleAccessToken(){const s=await ensureSession();if(s.google_services!==true||!s.provider_token)throw Error('Connect Google Calendar and Tasks to continue.');return s.provider_token}
export function clearGoogleAccess(token){if(session?.provider_token===token){session={...session,provider_token:null,google_services:false};persist();if(snapshot.state==='signed-in')publish('signed-in')}}
export function disconnectGoogleServices(){
 if(session?.provider_token)clearGoogleAccess(session.provider_token);
}
async function stopJobWatchOnSignOut(current){
 if(!current?.access_token||!('serviceWorker' in navigator))return;
 try{
  const registration=await navigator.serviceWorker.getRegistration(new URL(import.meta.env.BASE_URL,location.href).href);
  const subscription=await registration?.pushManager.getSubscription();
  if(!subscription)return;
  try{await Promise.race([raw('/functions/v1/newspaper-job-watch','POST',{newspaper:SITE,action:'disable',subscription:subscription.toJSON()},current.access_token),new Promise(resolve=>setTimeout(resolve,2500))])}
  finally{await subscription.unsubscribe()}
 }catch{}
}
export async function signOut(){
 const current=session;
 clearIntent(PKCE);clearIntent(ACCOUNT_RETURN);clearIntent(WHITEBOARD_RETURN);clearIntent(GOOGLE_CONNECT);clearIntent(ACCOUNT_TAB);clearIntent(STORE+':help');clearIntent('feedback-open');
 clearAccount();const generation=epoch;diningOnly=false;
 // Local sign-out is immediate, including unavailable/limited accounts.
 // Do not let a delayed revocation failure overwrite a newly signed-in account.
 await stopJobWatchOnSignOut(current);
 if(current?.access_token){try{await raw('/auth/v1/logout?scope=local','POST',undefined,current.access_token)}catch{if(generation===epoch&&!session)publish('signed-out','Signed out on this device. Server session revocation could not be confirmed.')}}
}

export async function initializeAccount(){
 if(callback){stripCallback();clearIntent(PKCE);clearIntent(GOOGLE_CONNECT);clearIntent(ACCOUNT_RETURN)}
 let notice='';
 try{session=JSON.parse(sessionStorage.getItem(STORE)||'null')}catch{session=null}
 if(callback){
  if(returningFromOAuth&&!oauthError){
   try{
    const next=await exchangeCode(oauthCode,proof);
    const user=await raw('/auth/v1/user','GET',undefined,next.access_token);
    if(!user?.id||proof.owner&&proof.owner!==user.id)throw Error('Account mismatch');
    if(sessionStorage.getItem('feedback-open')&&await raw('/rest/v1/rpc/newspaper_account_access','POST',{},next.access_token)!==true){
 sessionStorage.setItem(STORE+':help',JSON.stringify({access_token:next.access_token,user:{user_metadata:{given_name:user.user_metadata?.given_name}}}));clearAccount();return}
 sessionStorage.removeItem(STORE+':help');session={...next,user};persist();if(proof.mode!=='connect')void raw('/rest/v1/rpc/newspaper_record_signin_section','POST',{p_newspaper:SITE,p_section:proof.section||'Other section'},next.access_token).catch(()=>raw('/rest/v1/rpc/newspaper_record_signin','POST',{p_newspaper:SITE},next.access_token).catch(()=>{}));
   }catch{notice='Secure sign-in could not be verified. Please try again with the intended Google account.'}
  }else if(oauthError&&validProof(proof))notice=googleConnectIntent?'Google services connection was cancelled. Your newspaper account is still signed in.':'Google sign-in was not completed. Try again.';
  else notice='Sign-in could not be resumed in this browser tab. Open the newspaper in Safari or Chrome and start sign-in there. Your private data is unchanged.';
 }
 try{
 if(!callback&&!session&&!notice)session=await restoreDevice().catch(()=>null);
 if(!session?.access_token){clearAccount(notice);return}
 if(expiry(session.access_token)<=Date.now()+60000&&session.refresh_token){await ensureSession();return}
 const generation=epoch;
 try{
 const user=await raw('/auth/v1/user','GET',undefined,session.access_token);
 if(generation!==epoch)return;
 if(!user?.id||session.user?.id&&session.user.id!==user.id){clearAccount('Account changed. Sign in again.');return}
 session={...session,user};persist();await hydrate(session,generation);publish('signed-in',notice);schedule();
 }catch(e){if(generation!==epoch)return;if(e.status===401&&session?.refresh_token){await ensureSession(true);return}if(terminal(e)){clearAccount(e.accountDenied?e.message:'Your session expired or was revoked. Sign in again.');return}throw e}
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

// Diary records contain only encrypted envelopes, independent of other desk data.
// Read directly from the account so another device's additions are not lost.
const DIARY_PREFIX='ti-private-diary-',DIARY_VAULT=DIARY_PREFIX+'vault';
const diaryFilter=owner=>'/rest/v1/newspaper_desk?newspaper=eq.'+SITE+'&user_id=eq.'+encodeURIComponent(owner);
function requireDiaryOwner(owner){if(!owner||!accountReady()||snapshot.user?.id!==owner)throw Error('Account changed. Sign in again.')}
export async function loadDiaryRecords(owner){
 requireDiaryOwner(owner);const generation=epoch,records=[];
 for(let offset=0;;offset+=200){
  const rows=await request(diaryFilter(owner)+'&item_key=like.'+DIARY_PREFIX+'*&select=item_key,payload&order=item_key.asc&limit=200&offset='+offset);
  if(generation!==epoch)throw Error('Account changed');
  requireDiaryOwner(owner);
  if(!Array.isArray(rows))throw Error('Diary could not be loaded');
  for(const row of rows){
   if(typeof row.item_key!=='string'||!row.item_key.startsWith(DIARY_PREFIX))continue;
   if(typeof row.payload?.value!=='string'||!validPayload(row.item_key,row.payload.value))throw Error('Invalid encrypted diary record');
   if(row.payload.value)records.push({key:row.item_key,value:row.payload.value});
  }
  if(rows.length<200)break;
 }
 return records;
}
export async function createDiaryVaultRecord(owner,value){
 requireDiaryOwner(owner);const generation=epoch;
 if(!value||!validPayload(DIARY_VAULT,value))throw Error('Invalid encrypted vault');
 // Plain INSERT, not upsert: concurrent setup cannot overwrite an existing vault.
 await request('/rest/v1/newspaper_desk?select=item_key','POST',[{user_id:owner,newspaper:SITE,item_key:DIARY_VAULT,payload:{value},updated_at:new Date().toISOString()}]);
 if(generation!==epoch)throw Error('Account changed');
 requireDiaryOwner(owner);cache.set(DIARY_VAULT,value);
}
export async function saveDiaryRecord(owner,key,value){
 requireDiaryOwner(owner);const generation=epoch;
 if(!/^ti-private-diary-entry:[0-9a-f-]{36}$/.test(key)||!value||!validPayload(key,value))throw Error('Invalid encrypted entry');
 if(!await accountStorage.setItem(key,value)||generation!==epoch)throw Error('Entry was not saved. Try again.');
}
export async function deleteDiaryRecord(owner,key){
 requireDiaryOwner(owner);const generation=epoch;
 if(!/^ti-private-diary-entry:[0-9a-f-]{36}$/.test(key))throw Error('Invalid diary entry');
 await request(diaryFilter(owner)+'&item_key=eq.'+encodeURIComponent(key),'DELETE');
 if(generation!==epoch)throw Error('Account changed');
 requireDiaryOwner(owner);cache.delete(key);
}


// Owner-only address history: fresh reads, insert-only creation, and version-checked writes.
const ADDRESS_KEY='ti-address-history-vault';
async function checkAddressOwner(owner){requireDiaryOwner(owner);if(await canReadAuditLog()!==true)throw Error('Address book access unavailable');requireDiaryOwner(owner)}
const addressPath=owner=>diaryFilter(owner)+'&item_key=eq.'+ADDRESS_KEY;
export async function loadAddressVault(owner){
 await checkAddressOwner(owner);const list=await request(addressPath(owner)+'&select=payload,updated_at');
 requireDiaryOwner(owner);if(!Array.isArray(list)||list.length>1)throw Error('Address book could not be read');
 if(!list.length)return null;const r=list[0];if(!r.updated_at||!r.payload?.value||!validPayload(ADDRESS_KEY,r.payload.value))throw Error('Invalid encrypted address book');
 return {value:r.payload.value,version:r.updated_at};
}
export async function saveAddressVault(owner,value,version){
 await checkAddressOwner(owner);if(!value||!validPayload(ADDRESS_KEY,value))throw Error('Invalid encrypted address book');
 const updated_at=new Date().toISOString();
 if(version===null){
  await request('/rest/v1/newspaper_desk?select=item_key','POST',[{user_id:owner,newspaper:SITE,item_key:ADDRESS_KEY,payload:{value},updated_at}]);
 }else{
  const result=await request(addressPath(owner)+'&updated_at=eq.'+encodeURIComponent(version)+'&select=updated_at','PATCH',{payload:{value},updated_at});
  if(!Array.isArray(result)||result.length!==1)throw Error('Address book changed in another tab. Lock and reopen it before saving.');
 }
 const fresh=await loadAddressVault(owner);if(!fresh||fresh.value!==value)throw Error('Address book changed. Lock and reopen it.');
 requireDiaryOwner(owner);cache.set(ADDRESS_KEY,value);return fresh.version;
}

// Public listening data contains only provider IDs and optional display labels.
export async function loadListeningPicks(){
 const rows=await raw('/rest/v1/newspaper_listening?newspaper=eq.'+SITE+'&select=newspaper,track_keys,track_labels,track_artists,track_notes,track_video_matches,version,updated_at&limit=1');
 if(!Array.isArray(rows)||!rows[0])throw Error('Listening picks unavailable');return rows[0];
}
export const canEditListeningPicks=()=>request('/rest/v1/rpc/newspaper_music_can_edit','POST',{p_newspaper:SITE});
export const saveListeningPicks=(keys,labels,artists,notes,videoIds,version)=>request('/rest/v1/rpc/newspaper_music_save_playback','POST',{p_newspaper:SITE,p_keys:keys,p_labels:labels,p_artists:artists,p_notes:notes,p_video_ids:videoIds,p_expected_version:version});
export const lookupMusicMetadata=key=>request('/functions/v1/newspaper-music-metadata','POST',{newspaper:SITE,key});

// Toolbelt document sharing. Only an explicit upload sends file bytes to the private bucket.
const TOOLBELT_BUCKET='ti-toolbelt-pdfs';
export function lookupToolbeltRecipe(url){const u=new globalThis.URL(url);if(u.protocol!=='https:'||u.port||u.username||u.password)throw Error('Enter a public HTTPS recipe URL.');u.search='';u.hash='';return request('/functions/v1/newspaper-toolbelt-recipe','POST',{url:u.href})}
function toolbeltOwner(){if(!accountReady()||!snapshot.user?.id)throw Error('Sign in to share a document.');return snapshot.user.id}
const toolbeltPath=(owner,name)=>TOOLBELT_BUCKET+'/'+encodeURIComponent(owner)+'/'+encodeURIComponent(name);
export async function listToolbeltPDFs(){const owner=toolbeltOwner();const rows=await request('/storage/v1/object/list/'+TOOLBELT_BUCKET,'POST',{prefix:owner,limit:20,offset:0,sortBy:{column:'created_at',order:'desc'}});return Array.isArray(rows)?rows.filter(r=>r.id&&typeof r.name==='string'&&r.name.endsWith('.pdf')).map(r=>({name:r.name,created:r.created_at})):[]}
export async function uploadToolbeltPDF(file){const owner=toolbeltOwner(),generation=epoch,s=await ensureSession();if(generation!==epoch||owner!==s.user.id)throw Error('Account changed.');if(!file||file.size>5242880||file.size<5||!(await file.slice(0,5).text()).startsWith('%PDF-'))throw Error('Choose a PDF up to 5 MB.');if((await listToolbeltPDFs()).length>=10)throw Error('Delete an existing shared PDF before uploading another.');if(generation!==epoch)throw Error('Account changed.');const name=crypto.randomUUID()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,70).replace(/\.pdf$/i,'')+'.pdf';
 const response=await fetch(URL+'/storage/v1/object/'+toolbeltPath(owner,name),{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+s.access_token,'Content-Type':'application/pdf','x-upsert':'false'},body:file,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw Error('Upload failed ('+response.status+'). Check the storage limit.');if(generation!==epoch)throw Error('Account changed.');return name;
}
export async function signToolbeltPDF(name,expiresIn){const owner=toolbeltOwner();if(!/^[A-Za-z0-9._-]{1,150}\.pdf$/.test(name)||![3600,86400,604800].includes(expiresIn))throw Error('Invalid document or expiration.');const result=await request('/storage/v1/object/sign/'+toolbeltPath(owner,name),'POST',{expiresIn});if(typeof result?.signedURL!=='string'||!result.signedURL.startsWith('/object/sign/'+TOOLBELT_BUCKET+'/'))throw Error('Signed link was not returned.');return URL+'/storage/v1'+result.signedURL}
export async function deleteToolbeltPDF(name){const owner=toolbeltOwner();if(!/^[A-Za-z0-9._-]{1,150}\.pdf$/.test(name))throw Error('Invalid document.');return request('/storage/v1/object/'+TOOLBELT_BUCKET,'DELETE',{prefixes:[owner+'/'+name]})}

export function jobWatchPush(body){return request('/functions/v1/newspaper-job-watch','POST',{...body,newspaper:SITE})}

export const canViewCompetitions=()=>loadDiningAccess();
export function loadSharedCompetitions(readonly=false){return readonly?request('/rest/v1/rpc/competition_readonly_rows','POST',{}):request('/rest/v1/newspaper_shared_competitions?select=*&order=event_date.asc.nullslast')}
export async function createSharedCompetition(row){await request('/rest/v1/newspaper_shared_competitions','POST',row)}
export async function updateSharedCompetition(id,row,version){
 const result=await request('/rest/v1/newspaper_shared_competitions?id=eq.'+encodeURIComponent(id)+'&updated_at=eq.'+encodeURIComponent(version),'PATCH',row);
 if(!Array.isArray(result)||result.length!==1)throw Error('Competition changed');
}

// Explicitly shared only with the approved dining/account pair (server RLS).
export async function getSharedGrocery(){const rows=await request('/rest/v1/newspaper_shared_grocery?id=eq.1&select=version,payload');if(!Array.isArray(rows)||rows.length!==1)throw Error('Shared grocery access unavailable.');return rows[0]}
export async function saveSharedGrocery(version,payload){if(!Number.isSafeInteger(version)||version<0)throw Error('Refresh before publishing.');const rows=await request('/rest/v1/newspaper_shared_grocery?id=eq.1&version=eq.'+version+'&select=version,payload','PATCH',{version:version+1,payload});if(!Array.isArray(rows)||rows.length!==1)throw Error('The shared copy changed. Refresh and review before publishing again.');return rows[0]}

export const getSharedRecipes=()=>request('/rest/v1/newspaper_shared_recipes?select=id,title,cuisine,source,ingredients,steps,added_at,recipe_status&order=added_at.desc&limit=200');

export async function getSharedRecipePDF(id){
 if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return null;
 const rows=await request('/rest/v1/newspaper_shared_recipes?id=eq.'+encodeURIComponent(id)+'&select=printer_pdf&limit=1');
 return Array.isArray(rows)?rows[0]?.printer_pdf||null:null;
}
export async function setSharedRecipeStatus(id,previous,status){
 const valid=['unclassified','to_try','made','classic'];
 if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||!valid.includes(previous)||!valid.includes(status))throw Error('Invalid recipe status');
 const rows=await request('/rest/v1/newspaper_shared_recipes?id=eq.'+encodeURIComponent(id)+'&recipe_status=eq.'+encodeURIComponent(previous)+'&select=id,recipe_status','PATCH',{recipe_status:status});
 if(!Array.isArray(rows)||rows.length!==1||rows[0].id!==id||rows[0].recipe_status!==status)throw Error('Recipe changed. Refresh and try again.');
 return rows[0];
}
export const addSharedRecipe=recipe=>request('/rest/v1/newspaper_shared_recipes','POST',recipe);
export const canReadAuditLog=()=>request('/rest/v1/rpc/newspaper_can_read_audit_log','POST',{});
async function auditPages(name){let all=[];for(let offset=0;;offset+=500){const rows=await request('/rest/v1/rpc/'+name+'?limit=500&offset='+offset,'POST',{});if(!Array.isArray(rows))throw Error('Audit records unavailable');all.push(...rows);if(rows.length<500)return all;}}
export const readAuditLog=()=>auditPages('newspaper_read_audit_log_sections').catch(()=>auditPages('newspaper_read_audit_log'));
export const getNewspaperSignins=()=>request('/rest/v1/newspaper_signin_events?select=account_email,newspaper,signed_in_at&order=signed_in_at.desc&limit=100');

export const loadOmakase=()=>request('/rest/v1/newspaper_omakase_visits?select=*,newspaper_omakase_ratings(user_id,rating,notes)&order=visit_date.desc.nullslast,created_at.desc&limit=200');
export const createOmakase=body=>request('/rest/v1/newspaper_omakase_visits','POST',body);
export async function updateOmakase(id,version,body){const rows=await request('/rest/v1/newspaper_omakase_visits?id=eq.'+encodeURIComponent(id)+'&version=eq.'+version,'PATCH',{...body,version:version+1});if(!Array.isArray(rows)||rows.length!==1)throw Error('This visit changed. Refresh and reopen before editing.');}
export async function saveOmakaseRating(id,rating,notes=''){const uid=getAccountSnapshot().user?.id;if(!uid)throw Error('Sign in first.');if(rating!==null&&(!Number.isInteger(rating)||rating<1||rating>10))throw Error('Choose a half-star rating.');const rows=await request('/rest/v1/newspaper_omakase_ratings?on_conflict=visit_id,user_id','POST',{visit_id:id,user_id:uid,rating,notes});const saved=rows?.[0];if(rows?.length!==1||saved.user_id!==uid||saved.rating!==rating||saved.notes!==notes)throw Error('Review was not confirmed.');return saved;}
export const readAuditReviewDetails=()=>auditPages('newspaper_audit_review_details');
export const reviewAuditAccount=(event,action,reason)=>request('/rest/v1/rpc/newspaper_review_account','POST',{p_event:event,p_action:action,p_reason:reason});

export const readAuditReviewHistory=()=>request('/rest/v1/rpc/newspaper_audit_review_history','POST',{});

export const loadSavedDiningLists=()=>request('/rest/v1/newspaper_saved_dining_lists?select=list_key,title,map_url,places&order=list_key.asc');
export async function updateSavedDiningList(key,places,original){
 const ok=await request('/rest/v1/rpc/save_dining_places','POST',{p_key:key,p_original:original,p_places:places})
 if(ok!==true)throw Error('List changed or access expired. Refresh the list before editing again.')
}

export const loadPrivateClimbList=()=>request('/rest/v1/newspaper_climbing_list?select=id,map_url,pins&id=eq.1');
export const updatePrivateClimbList=pins=>request('/rest/v1/newspaper_climbing_list?id=eq.1','PATCH',{pins});

export const loadDiningRatings=()=>request('/rest/v1/newspaper_dining_ratings?select=place_key,user_id,rating,notes,favorite_dishes&limit=1000');
export const saveDiningRating=(place_key,rating,notes,favorite_dishes)=>{const user_id=getAccountSnapshot().user?.id;if(!user_id)throw Error('Sign in first.');return request('/rest/v1/newspaper_dining_ratings?on_conflict=place_key,user_id','POST',{place_key,user_id,rating,notes,favorite_dishes})};

function limited(){try{const x=JSON.parse(sessionStorage.getItem(STORE+':help'));return expiry(x.access_token)>Date.now()?x:null}catch{return null}}
export function helpUser(){return snapshot.user?session?.user:limited()?.user}
export function forgetHelp(){sessionStorage.removeItem(STORE+':help');location.reload()}
export async function boardCall(action,args={}){
 const path='/rest/v1/rpc/newspaper_board',body={...args,action,paper_id:SITE}
 const generation=epoch
 if(!helpUser())throw Error('Sign in first')
 const result=await (snapshot.user?request(path,'POST',body):raw(path,'POST',body,limited()?.access_token))
 if(generation!==epoch||!helpUser())throw Error('Session changed')
 return result
}

export function helpReplies(operation,item=null,edition=SITE,reply=null){
 const path='/rest/v1/rpc/newspaper_help_replies',body={operation,item,edition,reply}
 if(!helpUser())throw Error('Sign in first')
 return snapshot.user?request(path,'POST',body):raw(path,'POST',body,limited()?.access_token)
}

export function helpAnnouncements(operation,item=null,edition=SITE,heading=null,body=null){
 const path='/rest/v1/rpc/newspaper_help_announcements',data={operation,edition,item,heading,body}
 if(!helpUser())throw Error('Sign in first')
 return snapshot.user?request(path,'POST',data):raw(path,'POST',data,limited()?.access_token)
}

export function feedbackCall(suffix='',method='GET',body){
 const data=method==='POST'?{...body,paper:body.category==='Dev note'&&['ti','solafliy'].includes(body.paper)?body.paper:SITE}:body
 const path='/rest/v1/paper_feedback'+suffix
 return snapshot.user?request(path,method,data):raw(path,method,data,limited()?.access_token)
}

export function pairRows(resource,query='',method='GET',data){
 return request('/rest/v1/'+resource+query,method,data)
}
export async function sharedLink(kind){
 const rows=await pairRows('paper_shared_links','?select=link&kind=eq.'+kind)
 return rows?.[0]?.link||''
}
let lastAction=Date.now(),idleLocked=false
function deadline(){
 const now=Date.now()
 if(session&&snapshot.user&&paperExpired(session)){void signOut();return}
 if(!idleLocked&&now-lastAction>=900000){idleLocked=true;window.dispatchEvent(new Event('paper-lock'))}
}
for(const kind of ['pointerdown','keydown','wheel','touchstart','pointermove']){
 window.addEventListener(kind,()=>{deadline();lastAction=Date.now();idleLocked=false},{passive:true,capture:true})
}
window.addEventListener('focus',deadline)
document.addEventListener('visibilitychange',deadline)
const deadlineTimer=setInterval(deadline,5000);deadlineTimer?.unref?.()

// Signed-in friendly falling-block leaderboard; no account email is returned.
export const loadBlockScores=()=>request('/rest/v1/rpc/ti_block_leaderboard','POST',{});
export const saveBlockScore=(mode,alias,run)=>request('/rest/v1/rpc/ti_block_save','POST',{p_mode:mode,p_alias:alias,p_score:run.score,p_lines:run.lines});
export const removeBlockScore=()=>request('/rest/v1/rpc/ti_block_remove','POST',{});

export const loadPublicStreamWatch=()=>raw('/rest/v1/newspaper_stream_watch_public?select=id,title,url&order=title.asc');
export const canEditStreamWatch=()=>loadDiningAccess();
export const loadPrivateStreamWatch=()=>request('/rest/v1/newspaper_stream_watch?select=*&order=updated_at.desc');
export async function saveSharedStreamWatch(row){
 const body={title:String(row.title||'').trim(),url:String(row.url||'').trim(),source:String(row.source||'').trim(),channel:String(row.channel||'').trim(),posted_on:row.posted_on||null,scheduled_for:row.scheduled_for||null,notes:String(row.notes||''),state:row.state||'active'};
 if(!row.id)return request('/rest/v1/newspaper_stream_watch','POST',body);
 const updated=await request('/rest/v1/newspaper_stream_watch?id=eq.'+encodeURIComponent(row.id)+'&updated_at=eq.'+encodeURIComponent(row.updated_at),'PATCH',body);
 if(!Array.isArray(updated)||updated.length!==1)throw Error('This alert changed on another device. Refresh before editing again.');
 return updated[0];
}

// Anonymous write uses only the publishable key; authenticated reader is server-authorized.
export const analyticsPaper=SITE;
export const recordVisitMetric=body=>raw("/rest/v1/rpc/newspaper_record_visit","POST",body);
export const readVisitMetrics=days=>request("/rest/v1/rpc/newspaper_read_visit_metrics","POST",{p_days:days});

export const readSetupEvents=()=>request('/rest/v1/rpc/newspaper_setup_events','POST',{});

export const familyTravelDocument=()=>request('/rest/v1/rpc/family_travel_document','POST',{});
export const canManagePlaces=()=>request('/rest/v1/rpc/household_list_editor','POST',{});
export const manageHouseholds=(op,args={})=>request('/rest/v1/rpc/manage_households','POST',{op,args});

export const checkLegStatus=({number,date,from,to})=>request('/functions/v1/newspaper-leg-status','POST',{number,date,from,to})

// Private recommendations: sender and recipient are resolved and enforced by the database.
export const recommendationAccess=()=>request('/rest/v1/rpc/newspaper_recommendation_access','POST',{});
export const listRecommendations=()=>request('/rest/v1/newspaper_recommendations?select=id,sender_id,recipient_id,kind,title,url,note,status,sent_at&order=sent_at.desc&limit=200');
export const sendRecommendation=({kind,title,url,note})=>request('/rest/v1/newspaper_recommendations','POST',{kind,title,url,note});
export function updateRecommendation(id,status){
 if(!/^[0-9a-f-]{36}$/i.test(id)||!['inbox','saved','archived'].includes(status))throw Error('Invalid recommendation');
 return request('/rest/v1/newspaper_recommendations?id=eq.'+encodeURIComponent(id),'PATCH',{status});
}


 // Fixed-scope private conversation API; server-side RLS is the authority.
export async function dialogueRequest(op,value){
 const owner=getAccountSnapshot().user?.id;if(!owner||!accountReady())throw Error('Sign in first');
 const id='relationship-review',plan='/rest/v1/paper_private_dialogue?id=eq.'+id,base='/rest/v1/paper_private_dialogue_',drafts=base+'responses?dialogue_id=eq.'+id+'&author_id=eq.'+encodeURIComponent(owner),shared=base+'published?dialogue_id=eq.'+id;
 if(op==='plan')return request(plan+'&select=id,owner_id,shared,payload');
 if(op==='drafts')return request(drafts+'&select=payload');
 if(op==='published')return request(shared+'&select=author_id,payload');
 let path,body;
 if(op==='saveDraft'){path=drafts;body={payload:value}}
 else if(op==='savePublished'){path=shared+'&author_id=eq.'+encodeURIComponent(owner);body={payload:value}}
 else if(op==='sharePlan'){path=plan+'&owner_id=eq.'+encodeURIComponent(owner);body={shared:value===true}}
 else throw Error('Unsupported operation');
 const rows=await request(path,'PATCH',body);
 if(!Array.isArray(rows)||rows.length!==1)throw Error('Change not confirmed');
 return true;
}

export const repaymentRequest=(op,args={})=>request('/rest/v1/rpc/paper_repayment_action','POST',{op,args});

export const cycleRequest=(operation,expected=null,record_data=null)=>request('/rest/v1/rpc/ti_cycle_record','POST',{operation,expected,record_data});

// Only the rotating newspaper refresh credential is retained across browser sessions.
// The non-exportable key is local to this browser profile, not a biometric lock.
const deviceStore=STORE+':remember-v1';
const deviceLock=fn=>navigator.locks.request(deviceStore,fn);
function deviceData(op,value){
 return new Promise((resolve,reject)=>{
 const open=indexedDB.open(deviceStore,1);
 open.onupgradeneeded=()=>open.result.createObjectStore('device');
 open.onerror=()=>reject(open.error);
 open.onsuccess=()=>{
  const db=open.result,tx=db.transaction('device',op==='get'?'readonly':'readwrite'),table=tx.objectStore('device');
  const result=op==='put'?table.put(value,'active'):table[op]('active');
  tx.oncomplete=()=>{db.close();resolve(result.result)};
  tx.onabort=()=>{db.close();reject(tx.error)};
 };
 })
}
async function sealDevice(info,s){
 const key=info.key||await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const data=new TextEncoder().encode(JSON.stringify({refresh_token:s.refresh_token,user:{id:s.user.id},paperStart:s.paperStart,deviceId:info.sid,deviceUntil:info.until}));
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,data);
 await deviceData('put',{key,iv,cipher,sid:info.sid,until:info.until});
}
async function openDevice(info){
 const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:info.iv},info.key,info.cipher);
 return JSON.parse(new TextDecoder().decode(bytes));
}
async function restoreDevice(){
 if(!globalThis.indexedDB||!navigator.locks||!crypto.subtle)return null;
 return deviceLock(async()=>{
 const info=await deviceData('get');
 if(!info)return null;
 if(info.until<=Date.now()){await deviceData('delete');return null}
 return {...await openDevice(info),access_token:'expired'};
 });
}
function forgetDevice(s){
 if(s?.deviceId)void deviceLock(async()=>{if((await deviceData('get'))?.sid===s.deviceId)await deviceData('delete')}).catch(()=>{});
}
async function rotateDevice(prior,renew){
 if(!prior.deviceId)return renew(prior);
 return deviceLock(async()=>{
 const info=await deviceData('get');
 if(info?.sid!==prior.deviceId||info.until<=Date.now())throw Object.assign(Error('Device removed'),{status:401});
 const saved=await openDevice(info);
 if(saved.user.id!==prior.user.id)throw Object.assign(Error('Account changed'),{status:401});
 const result=await renew(saved);
 if(result?.user?.id===saved.user.id&&result.refresh_token)await sealDevice(info,{...saved,refresh_token:result.refresh_token});
 return result;
 });
}
export function deviceOptions(){
 const standalone=!!navigator.standalone||window.matchMedia?.('(display-mode: standalone)')?.matches;
 return {kind:standalone?'Home Screen':/iPhone|iPad|Android/.test(navigator.userAgent)?'Mobile browser':'Desktop browser',
 days:standalone?30:14,start:session?.paperStart,available:!!(globalThis.indexedDB&&navigator.locks&&crypto.subtle),active:!!session?.deviceId};
}
export async function readerDevices(op='list',target=null){
 const s=await ensureSession(),generation=epoch;
 if(diningOnly||!accountReady())throw Error('Sign in first');
 const {kind,available}=deviceOptions();
 if(op==='remember'&&(!available||!s.refresh_token||s.deviceId))throw Error('Unavailable');
 const result=await request('/rest/v1/rpc/paper_reader_devices','POST',{op,paper_name:SITE,kind,target});
 if(generation!==epoch)throw Error('Account changed');
 if(op==='remember'){
  try{
   await deviceLock(async()=>{
    if(generation!==epoch||!result?.sid||!Number.isFinite(result.until))throw Error('Unavailable');
    const existing=await deviceData('get');
    if(existing&&existing.until>Date.now()&&existing.sid!==result.sid)throw Error('Already remembered');
    await sealDevice(result,session);
    if(generation!==epoch){await deviceData('delete');throw Error('Session ended')}
    session={...session,deviceId:result.sid,deviceUntil:result.until};persist();
   })
  }catch(e){await signOut();throw e}
 }
 if(op==='remove'&&target===session?.deviceId)await signOut();
 return result;
}
function paperExpired(s){return s?.deviceUntil?Date.now()>=s.deviceUntil:s?.paperStart&&Date.now()-s.paperStart>=43200000}
function verifyRemembered(){
 const current=session;
 if(current?.deviceId&&document.visibilityState==='visible'&&snapshot.state==='signed-in'){
  raw('/rest/v1/rpc/newspaper_account_access','POST',{},current.access_token).then(ok=>{
   if(session===current&&ok===false)clearAccount('Device access ended. Please sign in again.')
  }).catch(()=>{});
 }
}
if(typeof document!=='undefined'&&typeof window!=='undefined'&&window.setInterval){
 window.setInterval(verifyRemembered,60000);
 document.addEventListener('visibilitychange',verifyRemembered);
}

export async function readingHistory(action){
 const key='ti-reading-progress-v1',owner=snapshot.user?.id,generation=epoch;
 if(!owner||!accountReady()||diningOnly)throw Error('Sign in first');
 let rows;
 if(action){
  rows=await request('/rest/v1/rpc/ti_reading_change','POST',{story:action.key,link:action.url,choice:action.value});
 }else{
  const result=await request('/rest/v1/newspaper_desk?newspaper=eq.ti&user_id=eq.'+encodeURIComponent(owner)+'&item_key=eq.'+key+'&select=payload');
  rows=JSON.parse(result[0]?.payload?.value||'{}');
 }
 if(epoch!==generation||owner!==snapshot.user?.id||!rows||typeof rows!=='object'||Array.isArray(rows))throw Error('Unable to confirm history');
 cache.set(key,JSON.stringify(rows));
 return rows;
}
