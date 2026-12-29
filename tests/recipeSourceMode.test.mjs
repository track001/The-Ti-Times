import test from 'node:test'
import assert from 'node:assert/strict'
import {recipeSourceMode} from '../src/recipeSourceMode.js'
test('only the verified print endpoint may embed',()=>{
 assert.equal(recipeSourceMode('https://www.scrambledchefs.com/wp-json/mv-create/v1/creations/123/print'),'embed')
 assert.equal(recipeSourceMode('https://www.scrambledchefs.com.evil.example/wp-json/mv-create/v1/creations/123/print'),'tab')
 assert.equal(recipeSourceMode('https://www.scrambledchefs.com:8443/wp-json/mv-create/v1/creations/123/print'),'tab')
 assert.equal(recipeSourceMode('https://www.scrambledchefs.com/other/print'),'tab')
})
test('print links open a direct new tab; regular sources stay original',()=>{
 for(const u of ['https://example.com/wprm_print/curry','https://example.com/print/pasta','https://example.com/recipe.pdf'])assert.equal(recipeSourceMode(u),'tab')
 assert.equal(recipeSourceMode('https://www.youtube.com/watch?v=abc'),'original')
 assert.equal(recipeSourceMode('https://example.com/recipe'),'original')
 for(const u of ['',null,'javascript:alert(1)','http://example.com/print','https://user@example.com/print'])assert.equal(recipeSourceMode(u),'none')
})
