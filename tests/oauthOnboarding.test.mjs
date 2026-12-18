import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const storage=()=>{const m=new Map();return {get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
const source=(await readFile(new URL('../src/accountStorage.js',import.meta.url),'utf8')).replaceAll('import.meta.env.BASE_URL',JSON.stringify('/The-Ti-Times/'));
const load=tag=>import('data:text/javascript;base64,'+Buffer.from(source+'\n// '+tag).toString('base64'));
const key='newspaper-session:ti';
const token='x.'+Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.x';
let assigned='',requested=false;
const setup=()=>{Object.assign(globalThis,{sessionStorage:storage(),localStorage:storage(),location:{origin:'https://example.test',pathname:'/The-Ti-Times/',search:'',hash:'',assign:url=>{assigned=url}},history:{replaceState:()=>{}},document:{addEventListener:()=>{}},window:{addEventListener:()=>{},dispatchEvent:e=>{if(e.type==='ti-account-request')requested=true}},fetch:async url=>new Response(url.endsWith('/user')?JSON.stringify({id:'test-user',email:'reader@example.test'}):url.includes('newspaper_desk')?'[]':'{}',{status:200})});};
test('basic sign-in does not request or imply Calendar and Tasks authorization',async()=>{
 setup();const app=await load('guest');assert.equal(app.requireAccount(),false);assert.equal(requested,true);
 app.rememberAccountTab('DoD · Space & Cyber');app.signIn(false,{returnToTab:true});assert.equal(new URL(assigned).searchParams.has('scopes'),false);
 location.hash='#access_token='+token+'&refresh_token=test-refresh&provider_token=identity-only';
 const callback=await load('basic');assert.equal(callback.returningAccountTab,'DoD · Space & Cyber');
 await callback.initializeAccount();assert.equal(callback.getAccountSnapshot().state,'signed-in');assert.equal(callback.getAccountSnapshot().googleConnected,false);
 await assert.rejects(callback.googleAccessToken(),/Connect Google Calendar and Tasks/);assert.equal(JSON.parse(sessionStorage.getItem(key)).provider_token,null);
 await callback.signOut();
});
test('explicit optional connection is separate and reports cancellation without losing the desk session',async()=>{
 setup();sessionStorage.setItem(key,JSON.stringify({access_token:token,refresh_token:'test-refresh',provider_token:null,user:{id:'test-user',email:'reader@example.test'}}));
 const app=await load('optional');await app.initializeAccount();app.signIn(true);
 assert.match(new URL(assigned).searchParams.get('scopes'),/calendar.events.readonly/);
 assert.match(new URL(assigned).searchParams.get('scopes'),/auth\/tasks/);
 location.hash='#error=access_denied';const cancelled=await load('cancelled');
 await cancelled.initializeAccount();assert.equal(cancelled.getAccountSnapshot().state,'signed-in');assert.equal(cancelled.getAccountSnapshot().googleConnected,false);assert.match(cancelled.getAccountSnapshot().message,/cancelled/);
 cancelled.signIn(true);location.hash='#access_token='+token+'&refresh_token=test-refresh&provider_token=calendar-tasks-token';
 const connected=await load('connected');await connected.initializeAccount();assert.equal(connected.getAccountSnapshot().googleConnected,true);assert.equal(await connected.googleAccessToken(),'calendar-tasks-token');
 connected.clearGoogleAccess('calendar-tasks-token');assert.equal(connected.getAccountSnapshot().googleConnected,false);assert.equal(connected.getAccountSnapshot().state,'signed-in');await connected.signOut();await cancelled.signOut();await app.signOut();
});