import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {providers,filteredCatalog} from '../src/streamingData.js';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('Streaming is a unique newspaper route; the desk shortcut opens it instead of duplicating IPTV',()=>{
 const main=read('src/main.jsx'),toolbelt=read('src/Toolbelt.jsx'),stream=read('src/Streaming.jsx');
 assert.equal((main.match(/<Streaming\/>/g)||[]).length,1);
 assert.match(main,/get\('streaming'\)==='1'\?'Streaming'/);
 assert.match(main,/openStreaming=\{\(\)=>(?:open|navigate)\('Streaming'\)\}/);
 assert.doesNotMatch(toolbelt,/\['tv','Live television'/);
 assert.match(toolbelt,/props\.openStreaming/);
 assert.equal((stream.match(/<TVPlayer\/>/g)||[]).length,1);
});
test('Each household streaming shortcut uses its public HTTPS service and a local logo',()=>{
 const s=read('src/Streaming.jsx');
 for(const [name,logo,host] of [['Netflix','netflix','www.netflix.com'],['Hulu','hulu','www.hulu.com'],['Prime Video','primevideo','www.primevideo.com'],['YouTube','youtube','www.youtube.com']]){
  const provider=providers.find(p=>p.title===name);
  assert.ok(provider);assert.equal(provider.logo,logo+'.svg');assert.equal(new URL(provider.url).hostname,host);assert.equal(new URL(provider.url).protocol,'https:');
  const asset=read('public/streaming/'+logo+'.svg');
  assert.match(asset,/<svg\b/);assert.match(asset,/<path\b/);assert.doesNotMatch(asset,/<script\b|\bonload\s*=|\bhref\s*=/i);
 }
 assert.match(s,/rel:\s*['"]noopener noreferrer['"]/);
});
