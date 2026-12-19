// Encrypted per-entry diary. Keys exist only in the unlocked browser's memory.
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
export const VAULT_KEY='ti-private-diary-vault',ENTRY_PREFIX='ti-private-diary-entry:';
export const CATEGORIES=['Relationship','Mental health','ADHD / OCD','Everyday reflection'];
export const MAX_NOTE=10000;
const ITERATIONS=600000,MAX_BYTES=64000;
const b64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)};
function bytes(s,max){
 if(typeof s!=='string'||s.length>Math.ceil(max/3)*4||!/^([A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(s))throw Error('Invalid diary envelope');
 const value=Uint8Array.from(atob(s),c=>c.charCodeAt(0));if(value.length>max)throw Error('Invalid diary envelope');return value;
}
function readEnvelope(s){
 if(typeof s!=='string'||s.length>90000)throw Error('Invalid diary envelope');
 const v=JSON.parse(s);
 if(v?.v!==1||v.kdf!=='PBKDF2-SHA256'||v.iterations!==ITERATIONS)throw Error('Invalid diary envelope');
 const salt=bytes(v.salt,16),iv=bytes(v.iv,12),ciphertext=bytes(v.ciphertext,MAX_BYTES+16);
 if(salt.length!==16||iv.length!==12||ciphertext.length<17)throw Error('Invalid diary envelope');
 return {salt,iv,ciphertext};
}
async function derive(pass,salt,owner){
 if(typeof owner!=='string'||!owner)throw Error('Sign in first');
 if(typeof pass!=='string'||pass.length<12||pass.length>256)throw Error('Use a separate passphrase of 12–256 characters.');
 const input=enc.encode(pass);
 try{
  const key=await crypto.subtle.importKey('raw',input,'PBKDF2',false,['deriveKey']);
  return {owner,salt,key:await crypto.subtle.deriveKey({name:'PBKDF2',salt,hash:'SHA-256',iterations:ITERATIONS},key,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])};
 }finally{input.fill(0)}
}
const aad=(ctx,key)=>enc.encode(JSON.stringify(['newspaper-diary-v1','ti',ctx.owner,key]));
async function seal(ctx,key,value){
 const plain=enc.encode(JSON.stringify(value)),iv=crypto.getRandomValues(new Uint8Array(12));
 try{
  if(plain.length>MAX_BYTES)throw Error('Diary entry is too long');
  const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(ctx,key),tagLength:128},ctx.key,plain);
  return JSON.stringify({v:1,kdf:'PBKDF2-SHA256',iterations:ITERATIONS,salt:b64(ctx.salt),iv:b64(iv),ciphertext:b64(new Uint8Array(ciphertext))});
 }finally{plain.fill(0)}
}
async function open(ctx,key,value){
 const {salt,iv,ciphertext}=readEnvelope(value);
 if(b64(salt)!==b64(ctx.salt))throw Error('Diary key mismatch');
 const plain=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad(ctx,key),tagLength:128},ctx.key,ciphertext));
 try{return JSON.parse(dec.decode(plain))}finally{plain.fill(0)}
}
export async function createDiaryVault(pass,owner){
 const context=await derive(pass,crypto.getRandomValues(new Uint8Array(16)),owner);
 return {context,value:await seal(context,VAULT_KEY,{v:1,kind:'diary'})};
}
export async function unlockDiaryVault(value,pass,owner){
 const context=await derive(pass,readEnvelope(value).salt,owner);
 const marker=await open(context,VAULT_KEY,value);
 if(marker?.v!==1||marker.kind!=='diary')throw Error('Invalid diary');
 return context;
}
function validEntry(entry){
 if(!entry||!/^ti-private-diary-entry:[0-9a-f-]{36}$/.test(entry.id)||!CATEGORIES.includes(entry.category)||typeof entry.text!=='string'||!entry.text.trim()||entry.text.length>MAX_NOTE||!Number.isFinite(Date.parse(entry.createdAt))||!Number.isFinite(Date.parse(entry.updatedAt))||typeof entry.zone!=='string'||entry.zone.length>100)throw Error('Invalid diary entry');
 return entry;
}
export function makeEntry(text,category,prior=null,now=new Date()){
 return validEntry({id:prior?.id||ENTRY_PREFIX+crypto.randomUUID(),category,text:text.trim(),createdAt:prior?.createdAt||now.toISOString(),updatedAt:now.toISOString(),zone:prior?.zone||Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'});
}
export const encryptDiaryEntry=(context,entry)=>seal(context,validEntry(entry).id,entry);
export async function decryptDiaryEntry(context,key,value){
 const entry=validEntry(await open(context,key,value));
 if(entry.id!==key)throw Error('Diary ID mismatch');
 return entry;
}
export function formatDiaryTime(entry){
 const options={weekday:'short',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'};
 try{return new Intl.DateTimeFormat('en-US',{...options,timeZone:entry.zone}).format(new Date(entry.createdAt))}
 catch{return new Intl.DateTimeFormat('en-US',{...options,timeZone:'UTC'}).format(new Date(entry.createdAt))}
}
export const copyEntryText=entry=>formatDiaryTime(entry)+' · '+entry.category+'\n\n'+entry.text;
export function filterEntries(entries,query='',category='All'){
 const q=query.trim().toLowerCase();
 return entries.filter(e=>(category==='All'||e.category===category)&&(!q||(e.text+' '+e.category+' '+formatDiaryTime(e)).toLowerCase().includes(q))).sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
}
