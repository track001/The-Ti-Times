import test from 'node:test'
import assert from 'node:assert/strict'
import {flightShareText} from '../src/flightShareLogic.js'
import {parseTravelText,searchTravel} from '../src/travelSearch.js'
import {fetchTravelDocument} from '../src/travelDocRefresh.js'
test('copy each direction independently',()=>{
 const trip={flights:[{from:'DEN',to:'SEA',number:'AS1',departure:'2027-01-02T04:00Z',arrival:'2027-01-02T07:00Z'},{from:'SEA',to:'DEN',number:'AS2',departure:'2027-01-12T04:00Z',arrival:'2027-01-12T07:00Z'}]}
 for(const mode of ['departure','return','both']){
  const preview=flightShareText(trip,mode)
  assert.equal(preview.includes('AS1'),mode!=='return')
  assert.equal(preview.includes('AS2'),mode!=='departure')
 }
})
test('restricted document fallback and private name queries',async()=>{
 const value=await fetchTravelDocument('https://docs.google.com/document/d/fixture_document_id123/edit','fixture',async(url,opts)=>{
  assert.equal(opts.cache,'no-store')
  if(url.startsWith('https://docs.googleapis.com/'))return {status:403}
  assert.ok(url.startsWith('https://www.googleapis.com/drive/v3/files/fixture_document_id123/export'))
  return {ok:true,text:async()=>"Sam passport number: example\nPat’s KTN: sample"}
 })
 const records=parseTravelText(value)
 assert.equal(searchTravel(records,"Sam's passport").length,1)
 assert.equal(searchTravel(records,"Pat known traveler").length,1)
 assert.equal(searchTravel(records,"Pat passport").length,0)
})
