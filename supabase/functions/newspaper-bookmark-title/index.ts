import {authorizeBudget} from './accountBudget.mjs';
import {lookupPublicTitle} from './metadata.mjs';
const origin='https://track001.github.io';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
Deno.serve(async req=>{
 if(req.headers.get('origin')&&req.headers.get('origin')!==origin)return reply({title:null},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply({title:null},405);
 // The function also requires platform JWT verification; check a real user,
 // rejecting service/anonymous API keys. No keys are sent to publishers.
 const authorization=req.headers.get('authorization');
 if(!authorization?.startsWith('Bearer '))return reply({title:null},401);
 try{
  const user=await fetch(Deno.env.get('SUPABASE_URL')+'/auth/v1/user',{headers:{Authorization:authorization,apikey:Deno.env.get('SUPABASE_ANON_KEY')||''},signal:AbortSignal.timeout(3000)});
  if(!user.ok)return reply({title:null},401);
  const identity=await user.json();if(!identity?.id||identity.is_anonymous===true)return reply({title:null},401);
  const admission=await authorizeBudget(Deno.env.get('SUPABASE_URL'),Deno.env.get('SUPABASE_ANON_KEY'),authorization,'newspaper-bookmark-title');if(admission!==200)return reply({title:null},admission);
  if(Number(req.headers.get('content-length')||0)>5000)return reply({title:null},413);
  const reader=req.body?.getReader();if(!reader)return reply({title:null},400);
  let size=0,body='';const decoder=new TextDecoder();
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>5000){await reader.cancel();return reply({title:null},413)}body+=decoder.decode(value,{stream:true})}
  body+=decoder.decode();
  const {url}=JSON.parse(body);
  const title=await lookupPublicTitle(url);
  return reply({title});
 }catch{return reply({title:null})}
});

