import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rollThree,pitch} from '../src/diningPitch.js'
test('show as many new Colorado choices as possible each time',()=>{
 for(let count=0;count<=10;count++){
  const places=Array.from({length:count},(_,i)=>({name:'Place '+i,region:'CO'}))
  const first=rollThree(places)
  const next=rollThree([...places,...first,{name:'Excluded',region:'OR'}],first)
  assert.equal(new Set(next.map(p=>p.name)).size,Math.min(count,3))
  assert.ok(next.every(p=>p.region==='CO'))
  assert.equal(next.filter(p=>!first.includes(p)).length,Math.min(3,Math.max(0,count-3)))
 }
})
test('pitches use favorites, food and a distinct omakase pitch for each card',()=>{
 const place={name:'Cafe',cuisine:'Pizza'}
 assert.match(pitch(place)[1],/slice/)
 assert.match(pitch(place,[{rating:4,favorite_dishes:'margherita'}])[1],/margherita/)
 assert.doesNotMatch(pitch(place,[{rating:2,favorite_dishes:'margherita'}])[1],/margherita/)
 assert.equal(new Set([0,1,2].map(i=>pitch({name:'Example',cuisine:'Omakase list'},[],i)[0])).size,3)
})
test('descriptions stay about food even for five-star visits',()=>{
 for(const cuisine of ['European','Korean BBQ','Pizza','Coffee','Omakase list','Bakery','Italian']){
  const [,text]=pitch({name:'Example',cuisine},[{rating:5}])
  assert.ok(text)
  assert.doesNotMatch(text,/let’s|you pick|outfit|five stars|we’ll|date night/i)
 }
 assert.equal(pitch({name:'Example'})[1],'')
})
