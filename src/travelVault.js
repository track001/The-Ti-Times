// Browser-only encrypted travel vault. No passphrase, plaintext, or key is persisted.
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
const VERSION=1,ITERATIONS=600000,MAX_BYTES=500000;
const webCrypto=()=>{if(!globalThis.crypto?.subtle)throw Error('Secure browser encryption is unavailable.');return globalThis.crypto};
const encode64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)};
const decode64=(s,max)=>{if(typeof s!=='string'||s.length>Math.ceil(max/3)*4||!/^([A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(s))throw Error('Invalid vault');const bytes=Uint8Array.from(atob(s),c=>c.charCodeAt(0));if(bytes.length>max)throw Error('Invalid vault');return bytes};
const aad=(owner,scope)=>{if(typeof owner!=='string'||!owner||typeof scope!=='string'||!scope)throw Error('Invalid vault context');return encoder.encode(JSON.stringify(['newspaper-travel-vault',VERSION,owner,scope]))};
async function derive(pass,salt){
 if(typeof pass!=='string'||pass.length<12||pass.length>256)throw Error('Use a separate passphrase of at least 12 characters.');
 const bytes=encoder.encode(pass);
 try{const base=await webCrypto().subtle.importKey('raw',bytes,'PBKDF2',false,['deriveKey']);return await webCrypto().subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}finally{bytes.fill(0)}
}
export async function sealTravelVault(text,pass,owner,scope){
 const crypto=webCrypto(),plain=encoder.encode(String(text||''));
 if(!plain.length||plain.length>MAX_BYTES){plain.fill(0);throw Error('Choose a non-empty text file under 500 KB.')}
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 try{const key=await derive(pass,salt),encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(owner,scope),tagLength:128},key,plain);return JSON.stringify({v:VERSION,kdf:'PBKDF2-SHA256',iterations:ITERATIONS,salt:encode64(salt),iv:encode64(iv),ciphertext:encode64(new Uint8Array(encrypted))})}finally{plain.fill(0)}
}
export async function openTravelVault(serialized,pass,owner,scope){
 if(typeof serialized!=='string'||serialized.length>700000)throw Error('Invalid vault');
 const v=JSON.parse(serialized);
 if(v?.v!==VERSION||v.kdf!=='PBKDF2-SHA256'||v.iterations!==ITERATIONS)throw Error('Unsupported vault format');
 const salt=decode64(v.salt,16),iv=decode64(v.iv,12),encrypted=decode64(v.ciphertext,MAX_BYTES+16);
 if(salt.length!==16||iv.length!==12||encrypted.length<17)throw Error('Invalid vault');
 const key=await derive(pass,salt),plain=new Uint8Array(await webCrypto().subtle.decrypt({name:'AES-GCM',iv,additionalData:aad(owner,scope),tagLength:128},key,encrypted));
 try{return decoder.decode(plain)}finally{plain.fill(0)}
}
