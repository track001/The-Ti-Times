// Client-side presentation of the user's imported text. No private constants or network calls.
const FIELD=/^([A-Za-z][A-Za-z0-9\s/()&'’.,–-]{0,90}):\s*(.*)$/;
const isURL=s=>/^https:\/\/[^\s]+$/i.test(s);
export function safeTravelLink(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&![...u.searchParams.keys(),...new URLSearchParams(u.hash.slice(1)).keys()].some(k=>/^(access_token|refresh_token|id_token|oauth_token|password|client_secret|signature|x-amz-signature)$/i.test(k))?u.href:''}catch{return ''}}
const normalizeLabel=label=>{
 if(/^(login|username|user name|user id|uid)$/i.test(label))return 'Username / login';
 if(/password|\b2fa\b|\bfa\b|passcode|hint/i.test(label))return 'Password / authentication note';
 if(/membership.*passid|^passid$/i.test(label))return 'Membership number / PASSID';
 if(/expiration|expiry|expires/i.test(label))return label;
 return label;
};
// Label/value tables often export as one label line followed by values. Keep those together.
export function travelFields(blocks){
 const fields=[];let entry=null;
 function push(label,value){if(!value.trim())return;fields.push({label,value:value.trim(),url:isURL(value.trim())?safeTravelLink(value.trim()):''})}
 function flush(){if(!entry)return;const {label,values}=entry;const clean=values.filter(Boolean);
  if(/^Username \/ login$/.test(label)&&clean.length>1){push(label,clean[0]);push('Login note / hint (as recorded)',clean.slice(1).join('\n'))}
  else if(clean.length)push(label,clean.join('\n'));entry=null;}
 for(const b of blocks){
  for(let i=0;i<b.lines.length;i++){
   const line=b.lines[i].trim();if(!line)continue;
   if(isURL(line)){flush();push('Website',line);continue}
   const m=line.match(FIELD);
   // A first line is sometimes a category heading ending with a colon; skip only when empty.
   if(i===0&&m&&!m[2]&&/airlines|rewards number|program|passport information|priority pass login/i.test(m[1])&&!/^(login|username|member|password)/i.test(m[1])){flush();continue}
   if(i===0&&!m&&line===b.lines[0]&&/^(?:[A-Z /&–-]{5,90}|(?:[A-Z][\w-]*\s*)+(?:account number|information|login|program|rewards number))$/i.test(line)&&!/@|\d/.test(line)&&!entry){continue}
   if(m){flush();entry={label:normalizeLabel(m[1].trim()),values:m[2]?[m[2]]:[]};continue}
   if(entry)entry.values.push(line);
   else if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(line))push('Email / login',line);
   else push('Note',line);
  }
  flush();
 }
 const rank=f=>/username|email \/ login/i.test(f.label)?0:/password|hint|authentication/i.test(f.label)?1:/member|passid|known traveler|account id|rewards number/i.test(f.label)?2:/issuance|expiration|expiry/i.test(f.label)?3:f.url?4:/^note$/i.test(f.label)?6:5;
 const seen=new Set();const result=fields.filter(f=>{const k=f.label+'\0'+f.value;if(seen.has(k))return false;seen.add(k);return true});return blocks.some(b=>/passport|license|vehicle/i.test(b.title))?result:result.sort((a,b)=>rank(a)-rank(b));
}
export function combineTravelHits(hits){
 const groups=new Map();for(const b of hits){if(!groups.has(b.title))groups.set(b.title,[]);groups.get(b.title).push(b)}
 return [...groups].map(([title,blocks])=>({title,fields:travelFields(blocks)}));
}

// Only explicit, non-secret HTTPS URLs and recognized login providers become links.
export function travelFieldHref(label,value){
 const name=String(label||''),raw=String(value||'').trim();
 if(/password|hint|passcode|token|authentication code|username|email|number|membership|passid|ktn/i.test(name))return '';
 if(/login|website|url|link|provider/i.test(name)&&/^login\.gov$/i.test(raw))return 'https://secure.login.gov/';
 const safe=safeTravelLink(raw);if(!safe)return '';
 const u=new URL(safe);
 return !u.search&&!u.hash?safe:'';
}
