import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {galleryPage,appendGalleryPage,galleryDate,gallerySnapshot,PNG_PREFIX,THUMB_PREFIX,MAX_PNG_LENGTH,isGalleryImage} from '../src/whiteboardGalleryLogic.js';
const png=PNG_PREFIX+'A'.repeat(100),thumb=THUMB_PREFIX+'A'.repeat(100);
test('gallery paginates and does not duplicate saved snapshots',()=>{
 const list=Array.from({length:13},(_,i)=>({id:'id'+i}));
 const page=galleryPage(list);
 assert.equal(page.items.length,12);assert.equal(page.hasMore,true);
 assert.equal(galleryPage([]).hasMore,false);
 assert.equal(appendGalleryPage(page.items,[list[11],list[12]]).length,13);
 assert.equal(galleryDate('not-a-date'),'Date unavailable');
});
test('snapshot captures original PNG plus a bounded thumbnail and rejects invalid data',()=>{
 const canvas={toDataURL:type=>{assert.equal(type,'image/png');return png}};
 const small={getContext:()=>({fillRect(){},drawImage(src,x,y,w,h){assert.equal(src,canvas);assert.equal(w,320);assert.equal(h,200)}}),toDataURL:type=>{assert.equal(type,'image/jpeg');return thumb}};
 assert.deepEqual(gallerySnapshot(canvas,()=>small),{image_png:png,thumbnail:thumb});
 assert.equal(small.width,320);assert.equal(small.height,200);
 assert.equal(isGalleryImage('data:image/svg+xml;base64,'+'A'.repeat(100),PNG_PREFIX,MAX_PNG_LENGTH),false);
 assert.throws(()=>gallerySnapshot({toDataURL:()=>PNG_PREFIX+'A'.repeat(MAX_PNG_LENGTH)},()=>small));
});
const storage=()=>{const m=new Map();return {get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
test('gallery requests require the current account and select lightweight metadata before full image',async()=>{
 const source=readFileSync(new URL('../src/accountStorage.js',import.meta.url),'utf8'),site=source.includes("SITE='ti'")?'ti':'solafliy',owner='mock-reader',id='drawing-id';
 globalThis.location={hash:'',pathname:'/',search:'',origin:'https://example.com'};
 globalThis.sessionStorage=storage();globalThis.localStorage=storage();
 globalThis.window={addEventListener(){},dispatchEvent(){}};globalThis.document={addEventListener(){}};
 globalThis.CustomEvent=class{};globalThis.confirm=()=>false;
 const token='test.'+Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.sig';
 sessionStorage.setItem('newspaper-session:'+site,JSON.stringify({access_token:token,refresh_token:'mock-refresh'}));
 const calls=[];let fail=false;
 const response=(data,status=200)=>({ok:status<400,status,text:async()=>data===undefined?'':JSON.stringify(data)});
 globalThis.fetch=async(url,opts)=>{
  if(url.includes('/rpc/newspaper_account_access'))return response(true);
  if(url.endsWith('/auth/v1/user'))return response({id:owner,email:'reader@example.com'});
  if(url.includes('/rest/v1/newspaper_desk'))return response([]);
  if(url.includes('/auth/v1/logout'))return response(undefined,204);
  if(url.includes('/rest/v1/newspaper_whiteboard_gallery')){
   calls.push({url,opts});
   if(fail)return response(undefined,500);
   if(opts.method==='GET')return response(url.includes('image_png')?[{id,image_png:png}]:[{id,thumbnail:thumb}]);
   return response(undefined,opts.method==='POST'?201:204);
  }
  throw Error('Unexpected request');
 };
 const mod=await import('../src/accountStorage.js');
 try{
  assert.throws(()=>mod.listWhiteboardGallery(owner));
  await mod.initializeAccount();
  assert.equal(mod.accountReady(),true);
  assert.throws(()=>mod.listWhiteboardGallery('another-reader'));
  assert.deepEqual(await mod.listWhiteboardGallery(owner,12,13),[{id,thumbnail:thumb}]);
  assert.match(calls[0].url,/user_id=eq.mock-reader/);assert.match(calls[0].url,new RegExp('newspaper=eq.'+site));
  assert.match(calls[0].url,/select=id,created_at,thumbnail/);assert.match(calls[0].url,/limit=13&offset=12/);assert.doesNotMatch(calls[0].url,/image_png/);
  await mod.saveWhiteboardDrawing(owner,{image_png:png,thumbnail:thumb});
  assert.deepEqual(JSON.parse(calls[1].opts.body),{user_id:owner,newspaper:site,image_png:png,thumbnail:thumb});
  assert.equal(calls[1].opts.headers.Prefer,undefined);
  assert.equal((await mod.loadWhiteboardDrawing(owner,id)).image_png,png);
  assert.match(calls[2].url,/id=eq.drawing-id/);
  await mod.deleteWhiteboardDrawing(owner,id);assert.equal(calls[3].opts.method,'DELETE');
  fail=true;await assert.rejects(mod.saveWhiteboardDrawing(owner,{image_png:png,thumbnail:thumb}));
  await mod.signOut();assert.throws(()=>mod.listWhiteboardGallery(owner));
 }finally{await mod.signOut()}
});
