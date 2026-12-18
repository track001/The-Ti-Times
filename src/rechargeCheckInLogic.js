export const FEELINGS=[
 ['well','Doing well','I’m feeling good today.'],
 ['okay','Okay','I’m feeling okay today.'],
 ['busy','Mentally busy','My mind feels busy today.'],
 ['overwhelmed','Overwhelmed','I’m feeling overwhelmed today.'],
 ['drained','Low energy','I’m feeling low on energy today.'],
 ['disconnected','Feeling disconnected','I’m feeling a little disconnected today.'],
 ['unsure','Not sure yet','I’m not quite sure how I’m feeling yet.']
];
export const SOLO=[
 ['cook','Cook something','cooking something'],
 ['tidy','Tidy or organize a little','tidying or organizing a little'],
 ['piano','Play piano','playing piano'],
 ['climb','Climb on my own','climbing on my own'],
 ['walk','Walk or spend time with my dog','taking a walk or spending time with my dog'],
 ['rest','Rest without a plan','resting without a plan']
];
export const TOGETHER=[
 ['reassure','Reassurance or a hug','a little reassurance or a hug'],
 ['listen','Talk and feel heard','a conversation where we can listen to each other'],
 ['quiet','Quiet time together','quiet time together'],
 ['cook-together','Cook dinner together','cooking dinner together'],
 ['climb-together','Climb together','climbing together'],
 ['show','Watch a show together','watching a show together'],
 ['reconnect','Plan time to reconnect later','making a plan to reconnect later']
];
export const OPEN_OPTIONS=[['unsure-help','Not sure yet'],['just-sharing','Just sharing']];
const choices=new Set([...SOLO,...TOGETHER,...OPEN_OPTIONS].map(([id])=>id));
const neutral=new Set(OPEN_OPTIONS.map(([id])=>id));
export function toggleRecharge(selected,id){
 const safe=(Array.isArray(selected)?selected:[]).filter(x=>choices.has(x));
 if(!choices.has(id))return safe;
 if(safe.includes(id))return safe.filter(x=>x!==id);
 if(neutral.has(id))return [id];
 return [...safe.filter(x=>!neutral.has(x)),id];
}
function naturalList(items){
 if(items.length<2)return items[0]||'';
 if(items.length===2)return items.join(' and ');
 return items.slice(0,-1).join(', ')+', and '+items.at(-1);
}
export function rechargeBody({mood='',selected=[],note=''}={}){
 const chosen=new Set(Array.isArray(selected)?selected:[]);
 const solo=SOLO.filter(([id])=>chosen.has(id)).map(([, ,phrase])=>phrase);
 const together=TOGETHER.filter(([id])=>chosen.has(id)).map(([, ,phrase])=>phrase);
 const parts=[FEELINGS.find(([id])=>id===mood)?.[2]];
 if(solo.length)parts.push('Ways I might recharge on my own: '+naturalList(solo)+'.');
 if(together.length)parts.push('What might help me feel connected: '+naturalList(together)+'.');
 if(!solo.length&&!together.length){
  if(chosen.has('unsure-help'))parts.push('I’m not sure what would help yet.');
  else if(chosen.has('just-sharing'))parts.push('I don’t need anything right now. I just wanted to share how I’m doing.');
 }
 if(typeof note==='string'&&note.trim())parts.push(note.trim());
 return parts.filter(Boolean).join('\n\n');
}
export function rechargeSnapshot(body,when=new Date()){
 if(!body)return '';
 const stamp=new Intl.DateTimeFormat(undefined,{weekday:'short',year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(when);
 return 'Recharge check-in · '+stamp+'\n\n'+body;
}
