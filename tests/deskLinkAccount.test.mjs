import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const storage=()=>{const m=new Map();return {get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
test('account storage confirms successful writes, rejects failures and blocks signed-out saves',async()=>{
 const source=readFileSync(new URL('../src/accountStorage.js',import.meta.url),'utf8');
 const site=source.includes("SITE='ti'")?'ti':'solafliy',key=site==='ti'?'ti-saved-jobs':'solafliy:saved';
 globalThis.location={hash:'',pathname:'/',search:'',origin:'https://example.com'};
 globalThis.sessionStorage=storage();globalThis.localStorage=storage();
 globalThis.window={addEventListener(){},dispatchEvent(){}};globalThis.document={addEventListener(){}};
 globalThis.CustomEvent=class{};globalThis.confirm=()=>false;
 const token='test.'+Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.sig';
 sessionStorage.setItem('newspaper-session:'+site,JSON.stringify({access_token:token,refresh_token:'mock-refresh'}));
 const writes=[],titleRequests=[];let fail=false;
 const response=(data,status=200)=>({ok:status<400,status,text:async()=>data===undefined?'':JSON.stringify(data)});
 globalThis.fetch=async(url,opts)=>{
  if(url.includes('/rpc/newspaper_account_access'))return response(true);
  if(url.endsWith('/auth/v1/user'))return response({id:'mock-reader',email:'reader@example.com'});
  if(url.includes('/rest/v1/newspaper_desk')&&opts.method==='GET')return response([]);
  if(url.includes('/rest/v1/newspaper_desk')&&opts.method==='POST'){writes.push(JSON.parse(opts.body));return response(undefined,fail?500:201)}
  if(url.endsWith('/functions/v1/newspaper-bookmark-title')){titleRequests.push(JSON.parse(opts.body));return response({title:'Full publisher headline: an unabridged subtitle'})}
  if(url.includes('/auth/v1/logout'))return response(undefined,204);
  throw Error('Unexpected request');
 };
 const mod=await import('../src/accountStorage.js');
 try{
  await mod.initializeAccount();assert.equal(mod.accountReady(),true);
  assert.equal(await mod.lookupBookmarkTitle('https://writer.substack.com/p/a-short-slug?r=private#fragment'),'Full publisher headline: an unabridged subtitle');
  assert.deepEqual(titleRequests,[{url:'https://writer.substack.com/p/a-short-slug'}]);
  assert.equal(await mod.lookupBookmarkTitle('http://writer.substack.com/p/a-short-slug'),null);
  assert.equal(titleRequests.length,1);
  const first=JSON.stringify([{url:'https://example.com/jobs/1'}]);
  assert.equal(await mod.accountStorage.setItem(key,first),true);
  assert.equal(writes[0][0].user_id,'mock-reader');assert.equal(writes[0][0].newspaper,site);assert.equal(writes[0][0].item_key,key);
  assert.equal(await mod.accountStorage.setItem(key,first),true);assert.equal(writes.length,1);
  fail=true;
  assert.equal(await mod.accountStorage.setItem(key,'changed'),false);
  assert.equal(mod.accountStorage.getItem(key),first);
  await mod.signOut();assert.equal(mod.accountStorage.getItem(key),null);
  assert.equal(await mod.accountStorage.setItem(key,'wrong-account'),false);assert.equal(writes.length,2);
 }finally{await mod.signOut()}
});
