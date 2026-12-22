import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

test('architecture routes identify existing subsystems independent of inventory order',()=>{
 const main=readFileSync('src/main.jsx','utf8')
 const [,inventory,traces]=main.match(/function TechnicalOverview\(\)\{const nodes=(\[\[.*?\]\]),paths=(\{.*?\}),index=/)
 const nodes=JSON.parse(inventory)
 const paths=JSON.parse(traces)
 const names=new Set(nodes.map(n=>n[0]))
 assert.equal(names.size,nodes.length)
 for(const path of Object.values(paths))for(const name of path)assert.ok(names.has(name),name)
 assert.deepEqual(paths.Edition,['Sources','Collector','Automation','Build','Hosting','Interface'])
 assert.deepEqual(paths['Password Bank'],['Interface','Password Bank','Bitwarden'])
 assert.equal(paths['Recipe shopping'].at(-1),'Shared grocery list')
})

test('privacy notice keeps policy links and separates vaults and shared records',()=>{
 const html=readFileSync('public/privacy.html','utf8')
 for(const [,id] of html.matchAll(/href="#([^"]+)"/g))assert.ok(html.includes('id="'+id+'"'))
 for(const term of ['Bitwarden','Limited Use','Recipes Together','Google Keep','12 hours','Google Calendar','passphrase','Google Account connections'])assert.ok(html.includes(term),term)
 assert.ok(html.includes('Privacy &amp; account access'))
})

test('disaster recovery disclosure distinguishes preparation from verified restoration',()=>{
 const html=readFileSync('public/privacy.html','utf8'); const overview=readFileSync('src/SecurityOverview.jsx','utf8');
 for(const term of ['id="recovery"','not yet activated or restoration-tested','30-day retention','separate approval','In plain language'])assert.ok(html.includes(term),term);
 for(const term of ['activation pending','No production export or recovery drill has been verified yet','AES-256-GCM','SHA-256','Never test a real first-login flow'])assert.ok(overview.includes(term),term);
})

test('both explanations distinguish a household from document-only access',()=>{
 const html=readFileSync('public/privacy.html','utf8')
 const overview=readFileSync('src/SecurityOverview.jsx','utf8')
 assert.ok(html.includes('Travel document only.'))
 assert.ok(html.includes('Both people must accept'))
 assert.doesNotMatch(html,/limited dining or competition role|authorized calendar viewer/i)
 assert.ok(overview.includes('Household isolation'))
 assert.ok(overview.includes('Google Drive enforces document permissions'))
 assert.ok(readFileSync('src/main.jsx','utf8').includes('"Partner sharing":["Interface","Identity","Shared records","Shared grocery list"]'))
})

test('Security & Privacy uses its own shield and consistent capitalization',()=>{
 const html=readFileSync('public/privacy.html','utf8')
 assert.ok(html.includes('<h1>Security &amp; Privacy</h1>'))
 for(const file of ['security-shield.svg','security-shield.ico','security-shield-32.png','security-shield-180.png']){
  assert.ok(html.includes('href="./'+file+'"'))
  assert.ok(readFileSync('public/'+file).length>100)
 }
 for(const src of ['src/main.jsx','src/SecurityOverview.jsx']){
  const source=readFileSync(src,'utf8')
  assert.ok(source.includes('Security &amp; Privacy'))
  assert.ok(!source.includes('Security &amp; privacy'))
 }
})
