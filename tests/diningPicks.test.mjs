import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DINING_POOL,DINING_REGIONS,DINING_CUISINES,weeklyDiningPicks,currentDiningOffers} from '../src/diningPicks.js';

test('six weekly restaurants, one of each cuisine in each region, rotate on Mountain Time Mondays',()=>{
  const first=weeklyDiningPicks(new Date('2026-12-21T06:59:00Z'));
  const second=weeklyDiningPicks(new Date('2026-12-21T07:00:00Z'));
  for (const week of [first,second]) {
    assert.equal(week.length,6);
    assert.equal(new Set(week.map(x=>x.name)).size,6);
    for(const region of DINING_REGIONS) assert.deepEqual(week.filter(p=>p.region===region).map(p=>p.type),DINING_CUISINES);
  }
  assert.ok(first.every(p=>!second.some(q=>q.name===p.name)));
  assert.deepEqual(weeklyDiningPicks(new Date('2026-12-28T07:00:00Z')),first);
  assert.equal(weeklyDiningPicks(new Date('2026-12-07T07:00:00Z')).length,6);
});
test('curated menus have three dish recommendations and HTTPS official sources',()=>{
  for(const pick of DINING_POOL){
    assert.ok(pick.address&&pick.why&&pick.price);
    assert.equal(pick.dishes.length,3);
    assert.equal(new URL(pick.menu).protocol,'https:');
    for(const offer of pick.offers) {
      assert.ok(offer.timing&&offer.detail);
      assert.equal(new URL(offer.url).protocol,'https:');
    }
  }
});
test('dated promotions expire in Colorado time',()=>{
  const pick=DINING_POOL.find(p=>p.name==='Guard & Grace');
  assert.equal(currentDiningOffers(pick,new Date('2027-01-01T06:59:00Z')).length,2);
  assert.equal(currentDiningOffers(pick,new Date('2027-01-01T07:00:00Z')).length,1);
  assert.equal(currentDiningOffers(pick,new Date('2026-11-30T19:00:00Z')).length,1);
});
test('Ti newspaper provides the dining tab and saved restaurant integration',()=>{const main=readFileSync(new URL('../src/main.jsx',import.meta.url),'utf8');assert.match(main,/tab === 'Restaurants of the Week' && <>[^\n]*navigate\('Ti’s Café'\)[^\n]*<DiningPicks wishlist=\{diningWishlist\}\/><\/>/);assert.match(main,/ti-saved-restaurants/);const nav=readFileSync(new URL('../src/compactNavigationLogic.js',import.meta.url),'utf8');assert.match(nav,/Restaurants of the Week/);});
