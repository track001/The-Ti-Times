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
