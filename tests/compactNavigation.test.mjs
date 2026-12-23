import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {COLORS,TOPIC_GROUPS,primaryTopics,groupedRemaining} from '../src/compactNavigationLogic.js';
const source=readFileSync(new URL('../src/main.jsx',import.meta.url),'utf8');
test('every Ti Times topic is reachable once in primary navigation or More at all breakpoints',()=>{
 const routes=[...source.slice(source.indexOf('const TABS = ['),source.indexOf('const PRIORITIES')).matchAll(/name: '([^']+)'/g)].map(m=>m[1]).filter(r=>r!=='My Desk');
 for(const w of [320,359,390,579,580,879,880,1149,1150,1920]){
  for(const sunday of [false,true]){
  const primary=primaryTopics(w,sunday),all=[...primary,...groupedRemaining(primary).flatMap(([,names])=>names)];
  assert.equal(all.length,new Set(all).size);
  assert.deepEqual([...all].sort(),[...routes].sort());
  assert.equal(primary[0],'Feed');
  assert.ok(all.every(route=>COLORS[route]));
  assert.equal(primary.includes('Church'),sunday);
  }
 }
 assert.equal(TOPIC_GROUPS.flatMap(([,names])=>names).length,routes.length-1);
});

test('Howie is reachable from the phone menu only when the account has a pet record',()=>{
 const menu=(signed,access)=>groupedRemaining(['Feed'],signed,access).flatMap(([,routes])=>routes)
 assert.ok(menu(true,true).includes('Pets'))
 assert.ok(!menu(true,false).includes('Pets'))
 assert.ok(!menu(false,true).includes('Pets'))
})
