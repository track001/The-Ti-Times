import test from 'node:test';
import assert from 'node:assert/strict';
import {authorizeBudget} from '../supabase/functions/newspaper-bookmark-title/accountBudget.mjs';
const base='https://example.test',key='fixture-key',token='Bearer fixture-token',endpoint='newspaper-bookmark-title';
test('quota check forwards caller token only to the project RPC and accepts known results',async()=>{
 for(const status of [200,403,429,400]){
 const actual=await authorizeBudget(base,key,token,endpoint,async(url,opts)=>{
 assert.equal(url,base+'/rest/v1/rpc/newspaper_endpoint_budget');assert.equal(opts.headers.Authorization,token);
 assert.equal(opts.redirect,'error');assert.deepEqual(JSON.parse(opts.body),{p_endpoint:endpoint});
 return new Response(JSON.stringify(status));});assert.equal(actual,status);
 }
});
test('quota errors or malformed responses fail closed',async()=>{
 assert.equal(await authorizeBudget(base,key,token,endpoint,async()=>{throw Error('network')}),503);
 assert.equal(await authorizeBudget(base,key,token,endpoint,async()=>new Response('{}')),503);
 assert.equal(await authorizeBudget(base,key,token,endpoint,async()=>new Response('{}',{status:401})),401);
 assert.equal(await authorizeBudget(base,key,token,endpoint,async()=>new Response('{}',{status:500})),503);
});
