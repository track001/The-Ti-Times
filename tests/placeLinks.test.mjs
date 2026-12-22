import test from 'node:test'
import assert from 'node:assert/strict'
import {addPlace,safeLink,suggestName,placeMap} from '../src/placeLinks.js'
const data={name:'Example BBQ',street:'123 Main St',link:'https://example-bbq.com',hours:''}
test('website and place links suggest editable names',()=>{
 assert.equal(suggestName(data.link),'Example BBQ')
 assert.equal(suggestName('https://www.google.com/maps/place/Test+Cafe/'),'Test Cafe')
 assert.equal(suggestName('https://maps.app.goo.gl/example'),'')
 for(const bad of ['javascript:alert(1)','http://unsafe.test','https://user@example.com'])assert.equal(safeLink(bad),'')
})
test('list city, address, duplicate handling and handoff',()=>{
 for(const [list_key,city] of [['local','Colorado Springs'],['out','Denver']]){
  const places=addPlace({list_key,places:[]},data)
  assert.equal(places[0].area,city)
  assert.equal(new URL(placeMap(places[0])).searchParams.get('query'),'Example BBQ, 123 Main St, '+city+', CO')
  assert.throws(()=>addPlace({list_key,places},data),/already/)
 }
})
