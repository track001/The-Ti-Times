import test from 'node:test'
import assert from 'node:assert/strict'
import {filterRecipes,addedDay,recipeMinutes,recipeStatus,recipeInTab} from '../src/recipeFilters.js'
const r=[
 {id:'a',title:'Rigatoni',cuisine:'Italian',ingredients:['Tomatoes','Feta','Olive oil'],steps:['About 45 min · Serves 4'],added_at:'2026-12-21T20:00:00Z'},
 {id:'b',title:'Grilled cheese',cuisine:'American',ingredients:['Tomato sauce','Tillamook cheese','Olive oil'],steps:['About 30 min · Serves 2'],added_at:'2026-12-22T08:00:00Z'},
 {id:'c',title:'Sukiyaki rice',cuisine:'Japanese',ingredients:['White rice','Beef','Soy sauce','Mirin'],steps:['About 50 min · Serves 1'],added_at:'2026-12-22T09:00:00Z'},
 {id:'d',title:'Unmeasured',ingredients:[],steps:[],added_at:null}
]
const ids=f=>filterRecipes(r,f).map(x=>x.id)
test('ingredients are case insensitive and all terms must match, regardless of order',()=>{
 assert.deepEqual(ids({ingredients:'OLIVE OIL, tomato'}),['b','a'])
 assert.deepEqual(ids({ingredients:'beef, feta'}),[])
 assert.deepEqual(ids({ingredients:'rice mirin'}),['c'])
})
test('ingredient search does not match a title without an ingredient',()=>{
 assert.deepEqual(ids({ingredients:'grilled'}),[])
 assert.deepEqual(ids({query:'grilled'}),['b'])
})
test('filter by total time or missing time, and sort quickest',()=>{
 assert.deepEqual(ids({maxTime:'45'}),['b','a'])
 assert.deepEqual(ids({maxTime:'unknown'}),['d'])
 assert.deepEqual(ids({sort:'fastest'}),['b','a','c','d'])
 assert.equal(recipeMinutes(r[3]),null)
})
test('inclusive Mountain date range and combined filters',()=>{
 assert.equal(addedDay('2026-12-22T03:00:00Z'),'2026-12-21')
 assert.deepEqual(ids({from:'2026-12-22',to:'2026-12-22'}),['c','b'])
 assert.deepEqual(ids({ingredients:'tomato',maxTime:'45',from:'2026-12-22'}),['b'])
 assert.deepEqual(ids({sort:'oldest'}),['a','b','c','d'])
 assert.deepEqual(ids({}),['c','b','a','d'])
})


test('recipe collections distinguish classics, tried, new, and unknown',()=>{
 const rows=r.map((recipe,i)=>({...recipe,recipe_status:['classic','made','to_try','unclassified'][i]}))
 const collect=collection=>filterRecipes(rows,{collection}).map(x=>x.id)
 assert.deepEqual(collect('classics'),['a'])
 assert.deepEqual(collect('made'),['b','a'])
 assert.deepEqual(collect('to_try'),['c'])
 assert.deepEqual(collect('all'),['c','b','a','d'])
 assert.deepEqual(filterRecipes(rows,{collection:'to_try',ingredients:'beef'}).map(x=>x.id),['c'])
 assert.deepEqual(filterRecipes(rows,{collection:'classics',query:'grilled'}),[])
 assert.equal(recipeStatus({}), 'unclassified')
 assert.equal(recipeInTab({recipe_status:'made'},'classics'),false)
 assert.equal(recipeInTab({recipe_status:'classic'},'made'),true)
})
