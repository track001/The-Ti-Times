import test from 'node:test';
import assert from 'node:assert/strict';
import {validSubscription,reconcile,canonical,listingID,matches,BOARDS} from '../supabase/functions/newspaper-job-watch/logic.mjs';
const encode=b=>Buffer.from(b).toString('base64url');
const keys={p256dh:encode([4,...Array(64).fill(7)]),auth:encode(Array(16).fill(3))};
test('Push endpoints are HTTPS and restricted to recognized push providers',()=>{
 for(const endpoint of ['https://fcm.googleapis.com/fcm/send/fixture','https://updates.push.services.mozilla.com/wpush/v2/fixture','https://web.push.apple.com/fixture'])assert.ok(validSubscription({endpoint,keys}));
 for(const endpoint of ['http://fcm.googleapis.com/fcm/send/fixture','https://localhost/','https://127.0.0.1/','https://fcm.googleapis.com.evil.test/','https://user@fcm.googleapis.com/','https://fcm.googleapis.com:444/','https://web.push.apple.com/#fragment'])assert.equal(validSubscription({endpoint,keys}),null);
 assert.equal(validSubscription({endpoint:'https://web.push.apple.com/a',keys:{...keys,auth:'bad'}}),null)
});
const job=(n,title='Electrical Engineer')=>({title,company:'Example',location:'Colorado Springs',url:'https://example.com/jobs/'+n});
test('First scan is silent, later discoveries dedupe across sources, and outages do not reset baselines',()=>{
 const base=reconcile({}, {a:[job(1)],b:null},'electrical','Colorado');assert.equal(base.count,0);
 const next=reconcile(base.seen,{a:[job(1),job(2)],b:[job(2),job(3)]},'electrical','Colorado');assert.equal(next.count,1);
 const same=reconcile(next.seen,{a:null,b:[job(2),job(3)]},'electrical','Colorado');assert.equal(same.count,0);assert.deepEqual(same.seen.a,next.seen.a);
 const retry=reconcile(same.seen,{a:[job(2),job(4)],b:[job(3),job(4)]},'electrical','Colorado');assert.equal(retry.count,1);
 const absent=reconcile(retry.seen,{a:[],b:[]},'electrical','Colorado');
 assert.equal(reconcile(absent.seen,{a:[job(1),job(4)]},'electrical','Colorado').count,0)
});
test('Unsafely broad queries stay silent until narrowed; canonical URLs ignore tracking, fragments',()=>{
 const broad=reconcile({}, {a:Array.from({length:1501},(_,i)=>job(i))},'electrical','Colorado');assert.equal(broad.broad,1);assert.equal(broad.count,0);assert.equal(broad.seen.a,undefined);
 assert.equal(canonical('https://example.com/jobs/1?utm_source=x#y'),'https://example.com/jobs/1');
 assert.equal(canonical('http://example.com/jobs/1'),null);
 assert.equal(listingID('https://example.com/jobs/1').length,16);
 assert.equal(matches(job(1),'electrical','Colorado'),true);assert.equal(matches(job(1),'cyber','Colorado'),false);assert.equal(BOARDS.ti.length,13);assert.equal(BOARDS.solafliy.length,13)
});
