import test from 'node:test';
import assert from 'node:assert/strict';
import {CATALOG,SHOP_CATEGORIES,SHOP_PAGE_SIZE,shopItems,initialShop,pretendOrder,subtotal,normalizeShop,reviewOrder,shopSummary,dailyReads,validCommunity} from '../src/adhdLogic.js';
import {RECIPE_PAIRS,weeklyRecipes,recipeBookmark} from "../src/weeklyRecipes.js";
const now=Date.parse('2026-12-17T16:00:00Z');
test('exactly three daily articles with two trusted resources and one labelled archived discussion',()=>{
 const reads=dailyReads('2026-12-17',null,now);
 assert.equal(reads.length,3);assert.equal(new Set(reads.map(x=>x.url)).size,3);
 assert.deepEqual(reads.map(x=>x.readingKind),['resource','resource','community']);
 assert.match(reads[0].topic,/ADHD & OCD/);assert.ok(reads[0].tip);assert.ok(reads[1].tip);
 assert.equal(reads[2].archived,true);assert.equal(reads[2].source,'r/ADHD');
 assert.notEqual(reads[0].url,dailyReads('2026-12-18',null,now)[0].url);
});
test('only fresh r/ADHD links make the recent community slot',()=>{
 const good={title:'Tips for task initiation',url:'https://www.reddit.com/r/ADHD/comments/abc/discussion/',published:'2026-12-16T00:00:00Z'};
 assert.equal(validCommunity(good,now),true);
 assert.equal(validCommunity({...good,url:'https://reddit.com.evil.example/r/ADHD/comments/abc/discussion/'},now),false);
 assert.equal(validCommunity({...good,published:'2026-10-01'},now),false);
 assert.equal(dailyReads('2026-12-17',{posts:[good]},now)[2].archived,false);
 const combined={...good,title:'ADHD and OCD: tips for routines',url:'https://www.reddit.com/r/ADHD/comments/abcd/routines/',topic:'ADHD & OCD'};
 assert.equal(dailyReads('2026-12-17',{posts:[good,combined]},now)[2].url,combined.url);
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

test('a full rotation always includes a paired-condition insight and an everyday takeaway',()=>{
 const topics=new Set();
 for(let day=17;day<=31;day++){
  const reads=dailyReads('2026-12-'+day,null,now);
  assert.equal(reads.length,3);assert.ok(reads[0].topic.startsWith('ADHD & OCD'));assert.ok(reads[0].headline&&reads[0].tip&&reads[1].tip);
  assert.equal(new Set(reads.map(x=>x.url)).size,3);topics.add(reads[0].topic);
 }
 assert.ok(topics.size>=8);
});

test('expanded catalog covers requested interests with distinct non-purchasable items and bounded pages',()=>{
 assert.ok(CATALOG.length>=50);
 assert.equal(new Set(CATALOG.map(x=>x.id)).size,CATALOG.length);
 assert.equal(CATALOG.some(x=>x.url||x.retailer),false);
 assert.equal(shopItems().length,CATALOG.length);
 assert.equal(SHOP_PAGE_SIZE,8);
 for(const category of SHOP_CATEGORIES){
  const items=shopItems(category);assert.ok(items.length>0);assert.ok(items.every(x=>x.category===category));
 }
 for(const category of ['Climbing','Japanese & Korean fashion','Professional wear','Shoes & bags','Fun technology','Cubing & puzzles','Mushrooms','Cookware & kitchen','Glassware & cups','Home & lighting','Art & stationery','Howie & pets'])assert.ok(SHOP_CATEGORIES.includes(category),category);
});
test('weekly kitchen shows two unique linked recipes and changes on Monday',()=>{
 const thursday=weeklyRecipes('2026-12-17'),sunday=weeklyRecipes('2026-12-20'),monday=weeklyRecipes('2026-12-21');
 assert.equal(thursday.weekStart,'2026-12-14');
 assert.deepEqual(thursday.recipes,sunday.recipes);
 assert.equal(monday.weekStart,'2026-12-21');
 assert.notDeepEqual(thursday.recipes,monday.recipes);
 assert.equal(RECIPE_PAIRS.flat().length,12);
 assert.equal(new Set(RECIPE_PAIRS.flat().map(r=>r.url)).size,12);
 for(const pair of RECIPE_PAIRS){assert.equal(pair.length,2);for(const recipe of pair){assert.ok(recipe.url.startsWith('https://'));assert.ok(recipe.ingredients.length>2&&recipe.time&&recipe.serves&&recipe.serveWith);}}
});
test('saved recipe uses the existing account reading collection format',()=>{
 const recipe=weeklyRecipes('2026-12-17').recipes[0],item=recipeBookmark(recipe,new Date(now));
 assert.equal(item.category,'Recipes');assert.equal(item.kind,'article');assert.equal(item.url,recipe.url);assert.equal(item.manual,true);assert.equal(item.savedAt,new Date(now).toISOString());assert.ok(item.summary.includes(recipe.time));
});
