import {getPublicMusicMetadata,providerTargets,getYouTubeMatch,getMusicBrainzMatch} from './metadata.mjs';
const origin='https://track001.github.io';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
const reply=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers});
Deno.serve(async req=>{
 if(req.headers.get('origin')&&req.headers.get('origin')!==origin)return reply({error:'Origin not allowed'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply({error:'Method not allowed'},405);
 const authorization=req.headers.get('authorization');if(!authorization?.startsWith('Bearer '))return reply({error:'Sign in required'},401);
 try{
  if(Number(req.headers.get('content-length')||0)>1024)return reply({error:'Request too large'},413);
  const reader=req.body?.getReader();if(!reader)return reply({error:'Invalid request'},400);
  let body='',size=0;const decoder=new TextDecoder();
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>1024){await reader.cancel();return reply({error:'Request too large'},413)}body+=decoder.decode(value,{stream:true});}
  body+=decoder.decode();const {newspaper,key}=JSON.parse(body);
  if(!['ti','solafliy'].includes(newspaper)||!providerTargets(key))return reply({error:'Invalid song source'},400);
  const base=Deno.env.get('SUPABASE_URL'),apiKey=Deno.env.get('SUPABASE_ANON_KEY');
  if(!base||!apiKey)return reply({error:'Lookup unavailable'},503);
  const rpc=async(name:string,args:unknown)=>fetch(base+'/rest/v1/rpc/'+name,{method:'POST',headers:{Authorization:authorization,apikey:apiKey,'Content-Type':'application/json'},body:JSON.stringify(args),redirect:'error',signal:AbortSignal.timeout(3000)});
  const access=await rpc('newspaper_music_can_edit',{p_newspaper:newspaper});
  if(!access.ok||await access.json()!==true)return reply({error:'Editor permission required'},403);
  // Shared existing metadata lookup quota, including article title lookups.
  const budget=await rpc('newspaper_endpoint_budget',{p_endpoint:'newspaper-bookmark-title'});
  if(!budget.ok)return reply({error:'Lookup unavailable'},503);
  const status=await budget.json();if(status!==200)return reply({error:'Lookup temporarily unavailable'},status===429?429:403);
  const metadata=await getPublicMusicMetadata(key);
  if(key.startsWith('youtube:'))return reply({...metadata,youtubeId:key.slice(8),videoStatus:'matched'});
  const keyForSearch=Deno.env.get('YOUTUBE_DATA_API_KEY');
  const match=keyForSearch?await getYouTubeMatch(metadata.title,metadata.artist,keyForSearch):await getMusicBrainzMatch(metadata.title,metadata.artist);
  return reply({...metadata,...match});
 }catch{return reply({error:'Lookup unavailable'},503);}
});
