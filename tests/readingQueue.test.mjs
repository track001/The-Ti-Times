import test from 'node:test';
import assert from 'node:assert/strict';
import {createReadingQueue} from '../src/readingQueue.js';

function fixture(initial={}){
 let view,errors=0,active=true;
 const writes=[];
 const queue=createReadingQueue({initial,save:next=>new Promise(resolve=>writes.push({next,resolve})),changed:next=>{view=next},failed:()=>{errors++},active:()=>active});
 return {queue,writes,view:()=>view,errors:()=>errors,stop:()=>{active=false}};
}
const mark=(f,key,value='read',url=key)=>f.queue.mark({key,url,value});
const settle=()=>new Promise(resolve=>setImmediate(resolve));
test('multiple stories hide immediately even while the first save is pending',async()=>{
 const f=fixture();
 mark(f,'a');assert.deepEqual(f.view(),{a:'read'});
 mark(f,'b','dismissed');assert.deepEqual(f.view(),{a:'read',b:'dismissed'});
 assert.equal(f.writes.length,1);
 f.writes[0].resolve(true);await settle();
 assert.deepEqual(f.writes[1].next,{a:'read',b:'dismissed'});
 f.writes[1].resolve(true);await settle();
 assert.deepEqual(f.view(),{a:'read',b:'dismissed'});
});
test('a failed save restores only that story and preserves later requests',async()=>{
 const f=fixture();mark(f,'a');mark(f,'b');
 f.writes[0].resolve(false);await settle();
 assert.deepEqual(f.view(),{b:'read'});assert.equal(f.errors(),1);
 assert.deepEqual(f.writes[1].next,{b:'read'});f.writes[1].resolve(true);await settle();
});
test('restore removes both legacy URL and normalized headline status',async()=>{
 const f=fixture({'legacy-url':'read','headline':'read'});mark(f,'headline','','legacy-url');
 assert.deepEqual(f.view(),{});f.writes[0].resolve(true);await settle();
 assert.deepEqual(f.view(),{});
});
test('an account change stops queued writes and prevents stale view updates',async()=>{
 const f=fixture();mark(f,'a');mark(f,'b');f.stop();
 f.writes[0].resolve(true);await settle();assert.equal(f.writes.length,1);
 mark(f,'c');assert.deepEqual(f.view(),{a:'read',b:'read'});
});
test('failed restore returns the confirmed read status',async()=>{
 const f=fixture({a:'read'});mark(f,'a','');assert.deepEqual(f.view(),{});
 f.writes[0].resolve(false);await settle();assert.deepEqual(f.view(),{a:'read'});
});

test('edited title at the same address stays hidden and can be restored',async()=>{
 const f=fixture(),url='https://example.test/one';
 mark(f,'headline:source|before','read',url);
 f.writes[0].resolve(true);await settle();
 assert.equal(f.view()[f.view()['~'+url]],'read');
 mark(f,'headline:source|after','',url);
 assert.deepEqual(f.view(),{});
});
test('a save includes changes from another tab and beats a stale fetch',async()=>{
 let view,release;
 const queue=createReadingQueue({changed:v=>{view=v},save:async next=>({...next,b:'dismissed'}),failed:assert.fail});
 const refresh=queue.sync(()=>new Promise(resolve=>{release=resolve}));
 queue.mark({key:'a',url:'a',value:'read'});
 await settle();release({});await refresh;
 assert.deepEqual(view,{a:'read',b:'dismissed'});
});
