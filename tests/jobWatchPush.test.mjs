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

import {normalizePreferences,matchesPreferences,defaultPreferences,queueDigest} from '../supabase/functions/newspaper-job-watch/preferences.mjs';
test('Alert criteria combine OR roles and locations, with exclusions taking precedence',()=>{
 const prefs=normalizePreferences({roles:['Cybersecurity','Technical writer'],locations:['Denver metro','Seattle metro','Colorado Springs'],exclude:['Senior','Director'],interval:120});
 assert.ok(prefs);
 const j=(title,location,extra={})=>({title,location,...extra});
 for(const item of [j('Cyber Defense Analyst','Aurora, CO'),j('Technical Writer','Redmond, WA'),j('Cyber Engineer','Colorado Springs')])assert.ok(matchesPreferences(item,prefs),JSON.stringify(item));
 for(const item of [j('Sr. Cybersecurity Engineer','Denver, CO'),j('Director of Technical Writing','Seattle, WA'),j('Cyber Engineer','Aurora, IL'),j('Technical Writer','Redmond, OR'),j('Sales Associate','Denver, CO',{company:'Cybersecurity'}),j('Cyber Engineer','Austin, TX'),j('Seattle Cyber Engineer','Austin, TX')])assert.equal(matchesPreferences(item,prefs),false,JSON.stringify(item));
 const cam=defaultPreferences('solafliy');
 assert.ok(matchesPreferences(j('Digital Signal Processing Engineer','Chicago, IL'),cam));
 assert.equal(matchesPreferences(j('Senior DSP Engineer','Chicago, IL'),cam),false);
 const remote={...prefs,locations:['Remote']};
 assert.ok(matchesPreferences(j('Cybersecurity Analyst','United States',{workplace:'Remote'}),remote));
 assert.equal(matchesPreferences(j('Cybersecurity Analyst','Seattle, WA',{workplace:'Hybrid'}),remote),false);
 assert.equal(matchesPreferences(j('Remote Cybersecurity Analyst','Seattle, WA'),remote),false);
 assert.equal(normalizePreferences({...prefs,roles:[]}),null);
 assert.equal(normalizePreferences({...prefs,locations:[]}),null);
 assert.equal(normalizePreferences({...prefs,interval:5}),null);
 assert.equal(normalizePreferences({...prefs,exclude:Array(17).fill('Intern')}),null);
 assert.equal(normalizePreferences({...prefs,roles:['Cyber',' cyber ']}).roles.length,1);
});
test('Structured rules baseline silently and return deduplicated newly discovered matches',()=>{
 const p=normalizePreferences({roles:['Electrical engineer','DSP'],locations:['Colorado Springs'],exclude:['Senior'],interval:120});
 const first=reconcile({}, {a:[job(1)],b:[job(1)]},'','',p);assert.equal(first.count,0);
 const next=reconcile(first.seen,{a:[job(2),job(3,'Senior Electrical Engineer')],b:[job(2,'DSP Engineer')]},'','',p);
 assert.equal(next.count,1);assert.equal(next.newIDs.length,1);
 const same=reconcile(next.seen,{a:null,b:[job(2),job(3,'Senior DSP Engineer')]},'','',p);assert.equal(same.count,0);
});
test('Digests group new listings, defer until their interval, retain queued IDs and avoid repeat sends',()=>{
 const t='2026-12-20T21:00:00Z',later='2026-12-20T22:00:00Z',due='2026-12-20T23:00:00Z';
 const a=queueDigest([],null,['a','b'],120,null,t);assert.equal(a.due,false);assert.equal(a.since,t);
 const b=queueDigest(a.ids,a.since,['b','c'],120,null,later);assert.equal(b.due,false);assert.deepEqual(b.ids,['a','b','c']);
 const c=queueDigest(b.ids,b.since,[],120,null,due);assert.equal(c.due,true);assert.deepEqual(c.ids,b.ids);
 assert.equal(queueDigest([],null,['a'],15,null,t).due,true);
 assert.equal(queueDigest([],null,['a'],15,t,t).due,false);
 assert.equal(queueDigest([],null,[],120,null,t).due,false);
 assert.equal(queueDigest(b.ids,b.since,[],1440,null,due).due,false);
});
