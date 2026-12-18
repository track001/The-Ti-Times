import test from 'node:test';
import assert from 'node:assert/strict';
import {selectDefense} from '../src/defenseBriefing.js';
test('prioritizes three distinct defense cyber stories and retains a dated fallback',()=>{
 const now=Date.parse('2026-12-17T20:00:00Z');
 const article=(title,days)=>({title,url:'https://example.test/'+encodeURIComponent(title),category:'DoD · Space & Cyber',published:new Date(now-days*86400000).toISOString()});
 const items=[article('Air Force Space leadership visits facility',1),article('Cybersecurity assessor sues DOD over CMMC',8),article('CMMC webinar event details',1),article('CMMC audit pause lawsuit',9),article('Pentagon cyber strategy reportedly approved',6),article('Air Force cloud breach and zero trust',15),article('DoD cybersecurity outdated',45)];
 const selected=selectDefense(items,now);
 assert.equal(selected.length,3);assert.ok(selected.some(x=>x.title.includes('cloud breach')));assert.equal(selected.filter(x=>x.title.includes('CMMC')).length,1);
});
