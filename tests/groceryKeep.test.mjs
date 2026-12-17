import test from 'node:test';
import assert from 'node:assert/strict';
import {parseKeepListURL,parseSnapshot,readGroceryPanel} from '../src/groceryKeep.js';
test('exact Keep URL and alternate Google account slot normalize without changing note ID',()=>{
 const id='ExampleNote_1-ABCdef';
 assert.equal(parseKeepListURL('https://keep.google.com/u/1/#LIST/'+id),'https://keep.google.com/#LIST/'+id);
 assert.equal(parseKeepListURL('https://keep.google.com/#NOTE/'+id),'https://keep.google.com/#NOTE/'+id);
});
test('reject non-Keep domains, credentials, redirects and missing note IDs',()=>{
 for(const value of ['https://keep.google.com.evil.test/#LIST/ExampleNote','http://keep.google.com/#LIST/ExampleNote','https://user:pass@keep.google.com/#LIST/ExampleNote','https://keep.google.com/?token=secret#LIST/ExampleNote','https://keep.google.com/','javascript:alert(1)'])assert.throws(()=>parseKeepListURL(value));
});
test('snapshot is read-only data, strips checkbox prefixes and excludes checked entries',()=>{
 assert.deepEqual(parseSnapshot('- [ ] Milk\n- [x] Bread\n☐ Eggs\n☑ Butter\n• Tomatoes'),['Milk','Eggs','Tomatoes']);
 assert.deepEqual(readGroceryPanel(null).items,[]);
 assert.deepEqual(readGroceryPanel({version:1,url:'https://evil.test/',items:['Secret']}).items,[]);
 assert.throws(()=>parseSnapshot('a'.repeat(301)));
});
