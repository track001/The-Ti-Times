import {authorizeBudget} from './accountBudget.mjs';
import {FAA_URL,STATE_URL,parseFAA,parseState} from './sources.mjs';
const origin='https://track001.github.io';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type, prefer','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin','Cache-Control':'no-store','Content-Type':'application/json'};
const reply=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers});
type Feed={ok:boolean,checkedAt:string,rows:unknown[],publishedAt?:string};
let cache:{at:number, faa:Feed,state:Feed}|null=null;
let pending:Promise<{at:number,faa:Feed,state:Feed}>|null=null;
async function read(url:string,parse:(body:string,now:number)=>Feed):Promise<Feed>{
 try{
  const r=await fetch(url,{signal:AbortSignal.timeout(10000),headers:{Accept:'application/xml,text/html,*/*'}});
  if(!r.ok)throw Error('Source unavailable');
  const body=await r.text();if(body.length>5_000_000)throw Error('Unexpected feed size');
  return parse(body,Date.now());
 }catch{return {ok:false,checkedAt:new Date().toISOString(),rows:[]}}
}
Deno.serve(async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST'||req.headers.get('origin')&&req.headers.get('origin')!==origin)return reply({error:'Not allowed'},403);
 const token=req.headers.get('Authorization')||'';
 if(!token.startsWith('Bearer '))return reply({error:'Sign in required'},401);
 const base=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_ANON_KEY');
 if(!base||!key)return reply({error:'Unavailable'},503);
 let user;
 try{const res=await fetch(base+'/auth/v1/user',{headers:{Authorization:token,apikey:key},signal:AbortSignal.timeout(8000)});if(!res.ok)return reply({error:'Sign in required'},401);user=await res.json()}catch{return reply({error:'Authentication unavailable'},503)}
 if(!user.id||user.role!=='authenticated')return reply({error:'Sign in required'},401);
 const admission=await authorizeBudget(base,key,token,'newspaper-flight-alerts');if(admission!==200)return reply({error:admission===429?'Please wait before refreshing.':'Account access unavailable.'},admission);
 // Public source data only: no route, booking, location, dates or personal details are requested.
 const now=Date.now();
 if(!cache||now-cache.at>180000){
  if(!pending)pending=Promise.all([read(FAA_URL,parseFAA),read(STATE_URL,parseState)]).then(([faa,state])=>({at:Date.now(),faa,state})).finally(()=>{pending=null});
  cache=await pending;
 }
 return reply({faa:cache.faa,state:cache.state});
});

