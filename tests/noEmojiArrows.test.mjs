import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,relative} from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const files=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]);
// Unicode arrows and emoji variation sequences are renderer-dependent; use text or SVG outlines instead.
const arrow=/[\u2190-\u21ff\u27a0-\u27bf\u27f0-\u27ff\u2900-\u297f\u2b00-\u2b11\u2b60-\u2b73\u23e9-\u23ef\u{1f500}-\u{1f504}\u{1f519}-\u{1f51d}\u{1f53c}\u{1f53d}]/u;
const escapedArrow=/\\u(?:\{(?:219[0-9a-f]|21[0-9a-f]{2}|27a1|293[45]|2b0[567])\}|219[0-9a-f]|21[0-9a-f]{2}|27a1|293[45]|2b0[567])|&#(?:x(?:219[0-9a-f]|21[0-9a-f]{2}|27a1|293[45]|2b0[567])|859[2-9]|86[0-9]{2}|10145);|&(?:[a-z]*arr(?:ow)?);/i;

test('newspaper-owned interface labels never use Unicode arrow glyphs',()=>{
 const paths=[join(root,'index.html'),...files(join(root,'src')).filter(p=>/\.(?:jsx?|css|html)$/.test(p)),...files(join(root,'public')).filter(p=>/\.html$/.test(p))];
 const violations=[];
 for(const path of paths){
  readFileSync(path,'utf8').split('\n').forEach((line,index)=>{
   // Accept arrows in user-pasted itineraries without rendering them as part of our UI.
   if(path.endsWith('/flightDiscovery.js')&&line.includes('new RegExp('))return;
   if(arrow.test(line)||escapedArrow.test(line))violations.push(relative(root,path)+':'+(index+1));
  });
 }
 assert.deepEqual(violations,[]);
});

test('My Desk uses only its home outline icon and text label',()=>{
 const main=readFileSync(join(root,'src/main.jsx'),'utf8');
 assert.match(main,/>My Desk<\/button>/);
 assert.ok(main.includes('>Back to briefing</button>'));
});
