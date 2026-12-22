import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const storage=()=>{const m=new Map();return {get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
const source=(await readFile(new URL('../src/accountStorage.js',import.meta.url),'utf8')).replaceAll('import.meta.env.BASE_URL',JSON.stringify('/The-Ti-Times/'));
const load=tag=>import('data:text/javascript;base64,'+Buffer.from(source+'\n// '+tag).toString('base64'));
const key='newspaper-session:ti';
const token='x.'+Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.x';
let memberAllowed=true;
let assigned='',requested=false,exchanges=[],provider='identity-only',exchangeOwner='test-user',verifiedOwner='test-user';
const setup=()=>{memberAllowed=true;assigned='';requested=false;exchanges=[];provider='identity-only';exchangeOwner='test-user';verifiedOwner='test-user';Object.assign(globalThis,{sessionStorage:storage(),localStorage:storage(),location:{origin:'https://example.test',pathname:'/The-Ti-Times/',search:'',hash:'',assign:url=>{assigned=url}},history:{replaceState:()=>{}},document:{addEventListener:()=>{}},window:{addEventListener:()=>{},dispatchEvent:e=>{if(e.type==='ti-account-request')requested=true}},fetch:async(url,opts)=>{if(url.includes('grant_type=pkce')){const data=JSON.parse(opts.body);exchanges.push(data);assert.match(data.code_verifier,/^[A-Za-z0-9_-]{43}$/);verifiedOwner=exchangeOwner;return new Response(JSON.stringify({access_token:token,refresh_token:'test-refresh',provider_token:provider}),{status:200})}return new Response(url.includes('/rpc/newspaper_account_access')?JSON.stringify(memberAllowed):url.endsWith('/user')?JSON.stringify({id:verifiedOwner,email:'reader@example.test'}):url.includes('newspaper_desk')?'[]':'{}',{status:200})}});};
test('basic sign-in does not request or imply Calendar and Tasks authorization',async()=>{
 setup();const app=await load('guest');assert.equal(app.requireAccount(),false);assert.equal(requested,true);
 app.rememberAccountTab('DoD · Space & Cyber');await app.signIn(false,{returnToTab:true});assert.equal(new URL(assigned).searchParams.has('scopes'),false);
 assert.equal(new URL(assigned).searchParams.get('code_challenge_method'),'s256');
 const proof=JSON.parse(sessionStorage.getItem(key+':pkce'));
 assert.equal(new URL(assigned).searchParams.get('code_challenge'),Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(proof.verifier))).toString('base64url'));
 location.search='?code=fixture-code';
 const callback=await load('basic');assert.equal(callback.returningAccountTab,'DoD · Space & Cyber');
 await callback.initializeAccount();assert.equal(callback.getAccountSnapshot().state,'signed-in');assert.equal(callback.getAccountSnapshot().googleConnected,false);
 await assert.rejects(callback.googleAccessToken(),/Connect Google Calendar and Tasks/);assert.equal(JSON.parse(sessionStorage.getItem(key)).provider_token,null);assert.equal(sessionStorage.getItem(key+':pkce'),null);assert.equal(exchanges.length,1);
 await callback.signOut();
});
test('explicit optional connection is separate and reports cancellation without losing the desk session',async()=>{
 setup();sessionStorage.setItem(key,JSON.stringify({access_token:token,refresh_token:'test-refresh',provider_token:null,user:{id:'test-user',email:'reader@example.test'}}));
 const app=await load('optional');await app.initializeAccount();await app.signIn(true);
 assert.match(new URL(assigned).searchParams.get('scopes'),/calendar.events.readonly/);
 assert.match(new URL(assigned).searchParams.get('scopes'),/auth\/tasks/);
 location.search='?error=access_denied';const cancelled=await load('cancelled');
 await cancelled.initializeAccount();assert.equal(cancelled.getAccountSnapshot().state,'signed-in');assert.equal(cancelled.getAccountSnapshot().googleConnected,false);assert.match(cancelled.getAccountSnapshot().message,/cancelled/);
 await cancelled.signIn(true);provider='calendar-tasks-token';location.search='?code=calendar-code';
 const connected=await load('connected');await connected.initializeAccount();assert.equal(connected.getAccountSnapshot().googleConnected,true);assert.equal(await connected.googleAccessToken(),'calendar-tasks-token');
 connected.clearGoogleAccess('calendar-tasks-token');assert.equal(connected.getAccountSnapshot().googleConnected,false);assert.equal(connected.getAccountSnapshot().state,'signed-in');await connected.signOut();await cancelled.signOut();await app.signOut();
});
test('ignores unsolicited and expired callbacks, blocks token-fragment login and plaintext vault writes',async()=>{
 setup();location.hash='#access_token='+token+'&refresh_token=unsafe-fragment';
 let app=await load('unsolicited');await app.initializeAccount();assert.equal(app.getAccountSnapshot().state,'signed-out');assert.equal(exchanges.length,0);
 setup();location.search='?code=unexpected';app=await load('unexpected');await app.initializeAccount();assert.equal(app.getAccountSnapshot().state,'signed-out');assert.equal(exchanges.length,0);
 setup();const base=await load('new-signin');await base.signIn();const p=JSON.parse(sessionStorage.getItem(key+':pkce'));p.at=Date.now()-11*60*1000;sessionStorage.setItem(key+':pkce',JSON.stringify(p));location.search='?code=expired';app=await load('expired');await app.initializeAccount();assert.equal(app.getAccountSnapshot().state,'signed-out');assert.equal(exchanges.length,0);
 setup();sessionStorage.setItem(key,JSON.stringify({access_token:token,refresh_token:'test-refresh',provider_token:null,user:{id:'test-user',email:'reader@example.test'}}));app=await load('vault-storage');await app.initializeAccount();assert.equal(await app.accountStorage.setItem('ti-flight-tracker-travel-vault','plaintext'),false);await app.signOut();
});

test('an unapproved account cannot hydrate a private desk',async()=>{
 setup();memberAllowed=false;sessionStorage.setItem(key,JSON.stringify({access_token:token,refresh_token:'test-refresh',provider_token:null,user:{id:'test-user',email:'reader@example.test'}}));
 const app=await load('unapproved');await app.initializeAccount();assert.equal(app.getAccountSnapshot().state,'signed-out');assert.match(app.getAccountSnapshot().message,/not approved/);assert.equal(sessionStorage.getItem(key),null);
});
test('disconnecting Google services retains the authenticated newspaper account',async()=>{
 setup();sessionStorage.setItem(key,JSON.stringify({access_token:token,refresh_token:'test-refresh',provider_token:'fixture-provider',google_services:true,user:{id:'test-user',email:'reader@example.test'}}));
 const app=await load('disconnect');await app.initializeAccount();assert.equal(app.getAccountSnapshot().googleConnected,true);
 app.disconnectGoogleServices();assert.equal(app.getAccountSnapshot().state,'signed-in');assert.equal(app.getAccountSnapshot().googleConnected,false);assert.equal(JSON.parse(sessionStorage.getItem(key)).provider_token,null);await app.signOut();
});


test('unowned legacy browser records are not imported during sign-in',async()=>{
 setup();const legacyKey="ti-saved";localStorage.setItem(legacyKey,'private legacy fixture');
 const app=await load('privacy-legacy-start');await app.signIn();location.search='?code=privacy-fixture';
 const callback=await load('privacy-legacy-callback');await callback.initializeAccount();
 assert.equal(callback.getAccountSnapshot().state,'signed-in');assert.equal(callback.accountStorage.getItem(legacyKey),null);assert.equal(localStorage.getItem(legacyKey),'private legacy fixture');await callback.signOut();
});
test('private request response is discarded if sign-out happens in flight',async()=>{
 setup();sessionStorage.setItem(key,JSON.stringify({access_token:token,refresh_token:'test-refresh',provider_token:null,user:{id:'test-user',email:'reader@example.test'}}));
 const app=await load('privacy-late-response');await app.initializeAccount();const original=fetch;let release,started;const waiting=new Promise(r=>{started=r});
 globalThis.fetch=async(url,opts)=>{if(url.includes('/rpc/newspaper_dining_access')){started();return new Promise(r=>{release=()=>r(new Response('true',{status:200}))})}return original(url,opts)};
 const pending=app.loadDiningAccess();await waiting;await app.signOut();release();await assert.rejects(pending,/Session changed/);assert.equal(app.getAccountSnapshot().state,'signed-out');
});

test('travel-only access never hydrates a desk or permits household requests',async()=>{
 setup();memberAllowed=false;
 sessionStorage.setItem(key,JSON.stringify({access_token:token,refresh_token:'test-refresh',provider_token:null,user:{id:'test-user',email:'reader@example.test'}}))
 const base=globalThis.fetch, link='https://docs.google.com/document/d/fictional-example/edit'
 const calls=[]
 globalThis.fetch=async(url,opts)=>{
  calls.push(url)
  if(url.endsWith('/rpc/manage_households'))return new Response('null')
  if(url.endsWith('/rpc/family_travel_document'))return new Response(JSON.stringify(link))
  return base(url,opts)
 }
 const app=await load('restricted-travel')
 await app.initializeAccount()
 assert.equal(app.getAccountSnapshot().diningOnly,true)
 assert.equal(await app.familyTravelDocument(),link)
 await assert.rejects(app.loadSavedDiningLists(),/limited/)
 await assert.rejects(app.getSharedGrocery(),/limited/)
 assert.equal(calls.some(url=>url.includes('newspaper_desk?')||url.includes('newspaper_shared_grocery?')||url.includes('newspaper_saved_dining_lists?')),false)
 await app.signOut()
})
