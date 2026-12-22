import test from 'node:test'
import assert from 'node:assert/strict'
import {mergeShopping,publishShopping,shoppingLines,groceryKey} from '../src/recipeGrocery.js'

test('merge recipe groceries across units, preparation, repeats and pantry checks',()=>{
 const original={version:1,items:['Garlic','  RED CURRY PASTE ','Olive oil','1 onion','milk'],completed:['Sugar'],notes:'unchanged'}
 const items=shoppingLines(['650 g chicken breast','Marinade: 1 tbsp red curry paste, ½ tsp sugar, 1 tbsp olive oil, 1–2 tbsp water','1 tbsp red curry paste','4 garlic cloves, minced','2 onions','600 ml coconut milk','2 tsp fish sauce','1 tbsp fish sauce'])
 const result=mergeShopping(original,items,[0])
 assert.deepEqual(result.added,['600 ml coconut milk','fish sauce (2 tsp + 1 tbsp)'])
 assert.equal(original.items.length,5)
 assert.equal(result.payload.notes,original.notes)
 assert.equal(mergeShopping(result.payload,items,[0]).added.length,0)
 assert.notEqual(groceryKey('garlic powder'),groceryKey('garlic'))
 assert.deepEqual(shoppingLines(['½ tsp each salt and black pepper']),['½ tsp salt','½ tsp black pepper'])
 assert.throws(()=>mergeShopping({...original,items:Array(100).fill('sauce')},['lemon'],[]),RangeError)
})
test('both newspapers may add the same ingredients concurrently',async()=>{
 let row={version:1,payload:{version:1,items:[],completed:[]}}
 const read=async()=>row
 const write=async(version,payload)=>{
  if(row.version!==version)throw Error('The shared copy changed.')
  row={version:version+1,payload}
 }
 await Promise.all([publishShopping(['3 cloves garlic','pasta'],[],read,write),publishShopping(['Garlic','lemon'],[],read,write)])
 assert.deepEqual(row.payload.items,['3 cloves garlic','pasta','lemon'])
})