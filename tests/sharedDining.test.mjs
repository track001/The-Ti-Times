import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DINING_POOL,weeklyDiningPicks} from '../src/diningPicks.js';
import {diningKey,sharedDiningRecords,sharedDiningPicks,validDiningKey} from '../src/sharedDiningLogic.js';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('both desks use stable unique catalog keys; surprise and unknown picks excluded',()=>{
  const keys=DINING_POOL.map(diningKey);
  assert.equal(keys.length,12);
  assert.equal(new Set(keys).size,12);
  assert.ok(keys.includes('restaurant:Aiki Japanese BBQ'));
  assert.equal(validDiningKey('restaurant:Kizaki'),false);
  assert.equal(validDiningKey('restaurant:anything else'),false);
});

test('both newspapers hydrate the same deduplicated wishlist independent of weekly rotation',()=>{
  const current=weeklyDiningPicks(new Date('2026-12-21T07:00:00Z'));
  const offWeek=DINING_POOL.find(p=>!current.some(q=>diningKey(q)===diningKey(p)));
  const key=diningKey(offWeek);
  const rows=[{restaurant_key:key},{restaurant_key:key},{restaurant_key:'restaurant:Kizaki'}];
  const first=sharedDiningRecords(rows),second=sharedDiningRecords(rows);
  assert.deepEqual(first,second);
  assert.deepEqual(Object.keys(first),[key]);
  assert.deepEqual(sharedDiningPicks(second),[offWeek]);
  assert.deepEqual(sharedDiningRecords([]),{});
});

test('SQL uses a strict catalog, verified account membership, and member-only RLS',()=>{
  const sql=read('supabase/shared-dining.sql');
  for(const pick of DINING_POOL)assert.ok(sql.includes("'"+diningKey(pick).replaceAll("'","''")+"'"));
  assert.doesNotMatch(sql,/kizaki|@gmail\.com/i);
  assert.match(sql,/email_confirmed_at is not null/);
  assert.match(sql,/auth\.uid\(\)/);
  assert.match(sql,/security invoker/i);
  assert.match(sql,/set search_path = ''/);
  assert.match(sql,/enable row level security/);
  assert.match(sql,/revoke all on public\.newspaper_dining_wishlist from public, anon, authenticated/);
  for(const op of ['select','insert','delete'])assert.match(sql,new RegExp('for '+op+' to authenticated'));
  assert.doesNotMatch(sql,/alter table public\.newspaper_user_data/);
});

test('weekly route and My Desk share the same hook without granting calendar access',()=>{
  const main=read('src/main.jsx'),api=read('src/accountStorage.js'),hook=read('src/useSharedDining.js');
  assert.match(main,/useSharedDining\(/);
  assert.match(main,/<DiningPicks[^>]*wishlist=\{diningWishlist\}/);
  assert.match(main,/<SavedDining[^>]*wishlist=\{diningWishlist\}/);
  assert.match(api,/newspaper_dining_access/);
  assert.match(api,/newspaper_dining_wishlist/);
  assert.match(hook,/currentOwner\.current===owner/);
  assert.match(hook,/visibilitychange/);
  assert.match(hook,/20000/);
  assert.doesNotMatch(hook,/localStorage|calendar|googleapis/);
});
