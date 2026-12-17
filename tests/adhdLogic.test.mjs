import test from 'node:test';
import assert from 'node:assert/strict';
import {CATALOG,initialShop,pretendOrder,subtotal,normalizeShop,reviewOrder,shopSummary,dailyReads,validCommunity} from '../src/adhdLogic.js';
const now=Date.parse('2026-12-17T16:00:00Z');
test('exactly three daily articles with two trusted resources and one labelled archived discussion',()=>{
 const reads=dailyReads('2026-12-17',null,now);
 assert.equal(reads.length,3);assert.equal(new Set(reads.map(x=>x.url)).size,3);
 assert.deepEqual(reads.map(x=>x.readingKind),['resource','resource','community']);
 assert.equal(reads[2].archived,true);assert.equal(reads[2].source,'r/ADHD');
 assert.notEqual(reads[0].url,dailyReads('2026-12-18',null,now)[0].url);
});
test('only fresh r/ADHD links make the recent community slot',()=>{
 const good={title:'Tips for task initiation',url:'https://www.reddit.com/r/ADHD/comments/abc/discussion/',published:'2026-12-16T00:00:00Z'};
 assert.equal(validCommunity(good,now),true);
 assert.equal(validCommunity({...good,url:'https://reddit.com.evil.example/r/ADHD/comments/abc/discussion/'},now),false);
 assert.equal(validCommunity({...good,published:'2026-10-01'},now),false);
 assert.equal(dailyReads('2026-12-17',{posts:[good]},now)[2].archived,false);
});
test('pretend orders clear cart, preserve original, and track imaginary amounts without purchase',()=>{
 const original=initialShop(),total=subtotal(original.cart);
 const order=pretendOrder(original,'Just browsing','note',new Date(now),'order');
 assert.equal(original.cart.length,3);assert.equal(order.cart.length,0);
 assert.equal(order.orders[0].items.length,3);assert.equal(shopSummary(order.orders).total,total);
 assert.equal(pretendOrder(order,'','',new Date(now)),order);
 const reviewed=reviewOrder(order,'order','No longer want it');assert.equal(shopSummary(reviewed.orders).released,1);
 assert.equal(normalizeShop(reviewed).orders[0].review,'No longer want it');
 assert.equal(CATALOG.some(x=>x.url),false);
});
test('malformed storage never crashes or counts negative prices',()=>{
 assert.equal(normalizeShop(null).cart.length,3);
 assert.equal(normalizeShop({cart:[{id:'bad',name:'Bad',price:-3}],orders:[]}).cart.length,0);
});
