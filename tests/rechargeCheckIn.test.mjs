import test from 'node:test';
import assert from 'node:assert/strict';
import {FEELINGS,SOLO,TOGETHER,OPEN_OPTIONS,toggleRecharge,rechargeBody,rechargeSnapshot} from '../src/rechargeCheckInLogic.js';
test('blank check-in stays blank and nothing is automatically selected',()=>{
 assert.equal(rechargeBody(), '');assert.equal(rechargeSnapshot(''),'');
 assert.equal(rechargeBody({mood:'not-a-mood',selected:['unknown']}),'');
});
test('solo and together activities can coexist, be deselected, and appear naturally in the snapshot',()=>{
 let selected=[];
 for(const id of ['cook','tidy','piano','climb-together','reassure'])selected=toggleRecharge(selected,id);
 const body=rechargeBody({mood:'okay',selected,note:'A little time to myself first.'});
 assert.match(body,/feeling okay/);assert.match(body,/cooking something, tidying or organizing a little, and playing piano/);
 assert.match(body,/a little reassurance or a hug and climbing together/);assert.match(body,/A little time to myself first/);
 assert.ok(!toggleRecharge(selected,'cook').includes('cook'));
 assert.doesNotMatch(body,/watching a show/);
});
test('uncertainty and just sharing are optional exclusive answers',()=>{
 assert.deepEqual(toggleRecharge(['piano','quiet'],'unsure-help'),['unsure-help']);
 assert.deepEqual(toggleRecharge(['unsure-help'],'rest'),['rest']);
 assert.deepEqual(toggleRecharge(['rest'],'just-sharing'),['just-sharing']);
 assert.deepEqual(toggleRecharge(['just-sharing'],'just-sharing'),[]);
 assert.equal(rechargeBody({selected:['just-sharing']}),'I don’t need anything right now. I just wanted to share how I’m doing.');
 assert.equal(rechargeBody({selected:['unsure-help']}),'I’m not sure what would help yet.');
});
test('a note is optional and snapshots include time, date, and only selected content',()=>{
 assert.equal(rechargeBody({note:'  Hello  '}),'Hello');
 const snapshot=rechargeSnapshot('Hello',new Date('2026-12-17T23:00:00Z'));
 assert.match(snapshot,/Recharge check-in · /);assert.match(snapshot,/2026/);assert.match(snapshot,/\b(?:[0-9]{1,2}):00\b/);assert.match(snapshot,/Hello$/);
 assert.equal(new Set([...SOLO,...TOGETHER,...OPEN_OPTIONS].map(([id])=>id)).size,SOLO.length+TOGETHER.length+OPEN_OPTIONS.length);
 assert.equal(FEELINGS.length,new Set(FEELINGS.map(([id])=>id)).size);
});
