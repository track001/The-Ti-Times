import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('../src/accountStorage.js',import.meta.url),'utf8')
const proof=async topic=>{
 const storage={getItem:()=>null,removeItem(){}}
 Object.assign(globalThis,{sessionStorage:storage,localStorage:storage,location:new URL('https://example.test/'),window:{addEventListener(){}}})
 globalThis.document={addEventListener(){},querySelector:()=>({dataset:{topic}})}
 try{
 const module=await import('data:text/javascript;base64,'+Buffer.from(source.replaceAll('import.meta.env.BASE_URL','"/"')+'\nexport {createProof}').toString('base64'))
 return await module.createProof('signin')
 }finally{delete globalThis.document}
}
test('Only known section labels survive sign-in',async()=>{
 for (const label of ['Feed','Career','The Garage']) assert.equal((await proof(label)).section,label)
 for (const label of [undefined,'Feed?code=private','My Desk/private','#token']) assert.equal((await proof(label)).section,'Other section')
})
