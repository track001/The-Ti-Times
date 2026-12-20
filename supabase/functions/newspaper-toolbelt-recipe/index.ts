import {authorizeBudget} from './accountBudget.mjs';
import {retrieveRecipe} from './recipe.mjs';
const origin='https://track001.github.io';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
Deno.serve(async req=>{
 if(req.headers.get('origin')&&req.headers.get('origin')!==origin)return reply({},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply({},405);
 const auth=req.headers.get('authorization'),base=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_ANON_KEY');
 if(!auth?.startsWith('Bearer ')||!base||!key)return reply({},401);
 try{
  const user=await fetch(base+'/auth/v1/user',{headers:{Authorization:auth,apikey:key},signal:AbortSignal.timeout(3000)});
  if(!user.ok)return reply({},401);const identity=await user.json();if(!identity?.id||identity.is_anonymous)return reply({},401);
  // Share the existing per-member metadata endpoint budget.
  const admission=await authorizeBudget(base,key,auth,'newspaper-bookmark-title');if(admission!==200)return reply({},admission);
  const reader=req.body?.getReader();if(!reader)return reply({},400);let size=0,body='';const d=new TextDecoder();
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>5000){await reader.cancel();return reply({},413)}body+=d.decode(value,{stream:true})}body+=d.decode();
  const {url}=JSON.parse(body);return reply(await retrieveRecipe(url));
 }catch{return reply({error:'Recipe import unavailable. Paste the recipe text instead.'})}
});
