import test from 'node:test'
import assert from 'node:assert/strict'
import {northPicks,northPlace} from '../src/northDining.js'
test('Colorado dining counts unique saved northern entries only',()=>{
 const row={name:'Cafe',region:'CO',area:'Denver'}
 const visits=[{name:'Cafe',address:'1 Pearl St, Denver, CO 80210'},{name:'Other',address:'41 Main St, Lone Tree, CO 80124'}]
 const saved={one:{name:'Bistro',address:'123 Kearney St, Denver, CO'}}
 assert.equal(northPicks([{places:[row]}],visits,saved).length,3)
 for(const p of [{...row,area:'Colorado Springs'},{...row,region:'WA'},{...row,address:'2 First, Denver, PA 17517'},{...row,area:'Pueblo',lat:38.25}])assert.equal(northPlace(p),null)
 assert.ok(northPlace({...row,area:'Lyons'},{lyons:40.22}))
 assert.equal(northPicks([{places:[]}],[],null).length,0)
})
