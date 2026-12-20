// Account-owned drafts retain independent metadata even after the public feed rotates.
export const NOTE_PREFIX='ti-church-note:';
export const noteKey=id=>NOTE_PREFIX+String(id);
const safeText=(v,max=20000)=>typeof v==='string'?v.slice(0,max):'';
export function sourcePrompts(sermon){
 return (Array.isArray(sermon?.prompts)?sermon.prompts:[]).filter(p=>p&&/^blank-[1-9][0-9]*$/.test(p.id)).slice(0,100).map(p=>({id:p.id,cue:safeText(p.cue,140),answer:''}));
}
export function setupNote(sermon,prior=null){
 const old=prior&&prior.id===sermon.id?prior:null;
 const existing=(Array.isArray(old?.answers)?old.answers:[]).filter(p=>p&&typeof p.id==='string');
 const synced=sourcePrompts(sermon).map(p=>({...p,answer:safeText(existing.find(e=>e.id===p.id)?.answer,2000),customCue:safeText(existing.find(e=>e.id===p.id)?.customCue,500)}));
 const retained=existing.filter(p=>!synced.some(q=>q.id===p.id)).map(p=>({id:p.id,cue:safeText(p.cue,140),answer:safeText(p.answer,2000),...(p.id.startsWith('blank-')?{customCue:safeText(p.customCue,500)}:{})}));
 const videoId=sermon.videoId||old?.videoId;
 return {id:String(sermon.id),date:sermon.date,title:sermon.title,...(/^[\w-]{11}$/.test(videoId||'')?{videoId}:{}),noteTitle:sermon.noteTitle||'',speaker:old?.speaker??sermon.speaker??'',scriptures:(sermon.scriptures||[]).map(s=>({reference:s.reference,code:s.code})),prompts:sourcePrompts(sermon).map(({id,cue})=>({id,cue})),answers:[...synced,...retained],notes:safeText(old?.notes),reflection:safeText(old?.reflection),updatedAt:old?.updatedAt||''};
}
export function readNote(raw){
 try{const x=JSON.parse(raw);if(!x||!/^\d+$/.test(x.id)||!/^\d{4}-\d{2}-\d{2}$/.test(x.date)||typeof x.title!=='string')return null;return setupNote(x,x)}catch{return null}
}
export function noteHasContent(note){return Boolean(note.notes.trim()||note.reflection.trim()||note.answers.some(p=>p.answer.trim()||(!p.id.startsWith('blank-')&&p.cue.trim())))}
export function noteFingerprint(note){const {updatedAt,...rest}=note;return JSON.stringify(rest)}
export function discordText(note){
 const date=new Date(note.date+'T12:00:00Z');
 const stamp=new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}).format(date);
 const title=note.noteTitle&&note.noteTitle!==note.title?note.noteTitle+' ('+note.title+')':note.title;
 const lines=['**'+stamp+' | Journey Church**','**Speaker:** '+(note.speaker.trim()||'Not listed'),'**Sermon:** '+title];
 if(note.scriptures.length)lines.push('**Scripture:** '+note.scriptures.map(s=>s.reference+' (NIV)').join(', '));
 const answers=note.answers.filter(p=>p.answer.trim());
 if(answers.length){
  lines.push('','**Fill-in notes**');
  answers.forEach((p,i)=>{const cue=(p.customCue||p.cue).trim();lines.push('- '+(cue?cue.includes('____')?cue.replace('____','**'+p.answer.trim()+'**'):cue+': '+p.answer.trim():'Answer '+(i+1)+': '+p.answer.trim()))});
 }
 if(note.notes.trim())lines.push('','**Sermon notes**',note.notes.trim());
 if(note.reflection.trim())lines.push('','**Personal reflections**',note.reflection.trim());
 return lines.join('\n');
}
// Conservative message-sized pieces; preserve every character. No automatic sending.
export function discordParts(value,limit=1900){
 const result=[];let rest=value;
 while(rest.length>limit){
  let split=rest.lastIndexOf('\n',limit);
  if(split<limit/2)split=rest.lastIndexOf(' ',limit);
  if(split<limit/2)split=limit;
  if(split===limit&&/[\uD800-\uDBFF]/.test(rest[split-1]))split--;
  else if(split<limit&&rest[split]==='\n')split++;
  result.push(rest.slice(0,split));rest=rest.slice(split);
 }
 if(rest)result.push(rest);
 return result;
}
