import test from 'node:test';
import assert from 'node:assert/strict';
import {textFromGoogleDoc,fetchTravelDocument,resolveTravelDocumentLink} from '../src/travelDocRefresh.js';
test('refresh reads all tabs, nested tables and child tabs without writing to the source',async()=>{
 const para=s=>({paragraph:{elements:[{textRun:{content:s+'\n'}}]}});
 const doc={tabs:[{documentTab:{body:{content:[para('EXAMPLE PASSPORT'),{table:{tableRows:[{tableCells:[{content:[para('Date: fictional')]}]}]}}]}},childTabs:[{documentTab:{body:{content:[para('VEHICLE INFORMATION')]}}}]}]};
 let called=false;const text=await fetchTravelDocument('https://docs.google.com/document/d/fixture_document_id123/edit','fixture-token',async(url,opts)=>{called=true;assert.equal(url,'https://docs.googleapis.com/v1/documents/fixture_document_id123?includeTabsContent=true');assert.equal(opts.method,'GET');assert.equal(opts.cache,'no-store');assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');assert.equal(opts.headers.Authorization,'Bearer fixture-token');return {ok:true,text:async()=>JSON.stringify(doc)}});
 assert.ok(called);assert.match(text,/EXAMPLE PASSPORT/);assert.match(text,/Date: fictional/);assert.match(text,/VEHICLE INFORMATION/);
 await assert.rejects(()=>fetchTravelDocument('https://evil.test/document/d/fixture_document_id123/edit','fixture-token',()=>{throw Error('must not call')}),/Connect Google Docs/);
 await assert.rejects(()=>fetchTravelDocument('https://docs.google.com/document/d/fixture_document_id123/edit','fixture-token',async()=>({status:403,ok:false})),/Google Docs access/);
 assert.throws(()=>textFromGoogleDoc({tabs:[]}),/No readable text/);
});

test('shared family document can be searched without copying its URL into personal storage',async()=>{
 const url='https://docs.google.com/document/d/fixture_document_id123/edit';
 assert.equal(await resolveTravelDocumentLink(async()=>'',async()=>url),url);
 assert.equal(await resolveTravelDocumentLink(async()=>{throw Error('no household access')},async()=>url),url);
 assert.equal(await resolveTravelDocumentLink(async()=>url,async()=>{throw Error('must not call')}),url);
 assert.equal(await resolveTravelDocumentLink(async()=>'',async()=>'https://example.test/document/d/fixture_document_id123/edit'),'');
});

test('document permission failures explain the next step without echoing private error text',async()=>{
 const url='https://docs.google.com/document/d/fixture_document_id123/edit'
 for(const [reason,match] of [['SERVICE_DISABLED',/Google Cloud/],['ACCESS_TOKEN_SCOPE_INSUFFICIENT',/select permission/],['RATE_LIMIT_EXCEEDED',/temporarily limited/]]){
  await assert.rejects(fetchTravelDocument(url,'example',async()=>({status:403,json:async()=>({error:{message:'sensitive fixture',details:[{reason}]}})})),e=>match.test(e.message)&&!e.message.includes('sensitive fixture'))
 }
})

test('Drive can recover a blocked Docs request without changing accounts',async()=>{
 for(const code of [0,403,404,503]){
  let calls=0
  const text=await fetchTravelDocument('https://docs.google.com/document/d/fixture_document_id123/edit','example',async(url,opts)=>{
   assert.equal(opts.headers.Authorization,'Bearer example')
   if(!calls++){if(!code)throw Error('offline');return {status:code,ok:false}}
   assert.match(url,/^https:\/\/www\.googleapis\.com\/drive\/v3\/files\/fixture_document_id123\/export\?mimeType=text%2Fplain$/)
   return {ok:true,text:async()=>'Example passport'}
  })
  assert.equal(text,'Example passport')
 }
})
test('separate API failures give a safe, actionable diagnostic',async()=>{
 const fail=reason=>({status:403,json:async()=>({error:{message:'private',details:[{reason}]}})})
 await assert.rejects(fetchTravelDocument('https://docs.google.com/document/d/fixture_document_id123/edit','example',async url=>fail(url.includes('docs.googleapis')?'SERVICE_DISABLED':'ACCESS_TOKEN_SCOPE_INSUFFICIENT')),e=>/Docs 403 disabled .*Drive 403 scope/.test(e.message)&&!e.message.includes('private'))
})
