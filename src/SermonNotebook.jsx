import GoogleMark from './GoogleMark.jsx';
import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {Copy,NotebookPen,Plus,Save,Trash2} from 'lucide-react';
import {accountStorage,accountReady,getAccountSnapshot,subscribeAccount,signIn} from './accountStorage.js';
import {discordParts,discordText,noteFingerprint,noteHasContent,noteKey,NOTE_PREFIX,readNote,setupNote} from './sermonNotesLogic.js';
import {sermonDate} from './churchLogic.js';
import {displayTitle} from './editorialTypography.js';

const storedNotes=()=>accountStorage.keys(NOTE_PREFIX).map(k=>readNote(accountStorage.getItem(k))).filter(Boolean);
function savedFor(id){return readNote(accountStorage.getItem(noteKey(id)))}
export function useSermonArchive(){
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot);
 const [revision,refresh]=useState(0);
 return {saved:auth.user?storedNotes():[],refresh:()=>refresh(v=>v+1),revision};
}

export default function SermonNotebook({sermon,onSaved}){
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot),owner=auth.user?.id||null;
 const [draft,setDraft]=useState(()=>setupNote(sermon,savedFor(sermon.id)));
 const [status,setStatus]=useState(()=>savedFor(sermon.id)?'Saved to your account.':'');
 const [copyStatus,setCopyStatus]=useState(''),[fallback,setFallback]=useState(''),[preview,setPreview]=useState(false);
 const savedFingerprint=useRef(noteFingerprint(draft)),latest=useRef(draft),alive=useRef(true),version=useRef(0),inFlight=useRef(null),onSavedRef=useRef(onSaved);
 latest.current=draft;onSavedRef.current=onSaved;
 const fingerprint=noteFingerprint(draft),dirty=fingerprint!==savedFingerprint.current;
 const update=fn=>{setStatus('');setCopyStatus('');setFallback('');setDraft(fn)};
 function persist(record,show=true){
  if(!owner||getAccountSnapshot().user?.id!==owner||!accountReady())return Promise.resolve(false);
  const hash=noteFingerprint(record);
  if(hash===savedFingerprint.current)return Promise.resolve(true);
  if(inFlight.current?.hash===hash)return inFlight.current.promise;
  const requestVersion=++version.current;
  if(show&&alive.current)setStatus('Saving notes…');
  const value={...record,updatedAt:new Date().toISOString()};
  const promise=accountStorage.setItem(noteKey(record.id),JSON.stringify(value)).then(ok=>{
   if(ok&&requestVersion===version.current)savedFingerprint.current=hash;
   if(alive.current&&requestVersion===version.current){
    const stillCurrent=noteFingerprint(latest.current)===hash;
    if(ok){setStatus(stillCurrent?'Saved to your account.':'');onSavedRef.current?.()}
    else if(stillCurrent)setStatus('Could not save. Your draft is still here; retry Save notes.');
   }
   return ok;
  }).finally(()=>{if(inFlight.current?.promise===promise)inFlight.current=null});
  inFlight.current={hash,promise};
  return promise;
 }
 useEffect(()=>{
  if(!owner||!dirty)return;
  const timer=setTimeout(()=>persist(draft),900);
  return()=>clearTimeout(timer);
 },[owner,fingerprint,dirty]);
 // Flush edited content on navigation while the same account is still active.
 useEffect(()=>{
  alive.current=true;
  return()=>{alive.current=false;const record=latest.current;
   if(owner&&getAccountSnapshot().user?.id===owner&&noteFingerprint(record)!==savedFingerprint.current)persist(record,false);
  };
 },[owner]);
 const add=()=>update(old=>({...old,answers:[...old.answers,{id:'custom-'+crypto.randomUUID(),cue:'',answer:''}]}));
 const edit=(id,key,value)=>update(old=>({...old,answers:old.answers.map(p=>p.id===id?{...p,[key]:value}:p)}));
 const remove=id=>update(old=>({...old,answers:old.answers.filter(p=>p.id!==id)}));
 const output=discordText(draft),parts=discordParts(output);
 async function copy(value,label){
  setFallback('');
  try{await navigator.clipboard.writeText(value);if(alive.current)setCopyStatus(label+' copied. Paste it into Discord when ready.')}
  catch{if(alive.current){setFallback(value);setCopyStatus('Clipboard access is unavailable. Select and copy the text below.')}}
 }
 return <section className="church-notebook" aria-label="Sermon notebook">
  <div className="church-notebook-head"><div><h3><NotebookPen size={19} aria-hidden="true"/> Your sermon notes</h3><p className="church-note-meta">{sermonDate(draft.date)} · {displayTitle(draft.noteTitle||draft.title)}</p></div>{owner&&<span className="church-save-state">{dirty?'Unsaved changes':status==='Saved to your account.'?'Saved privately':''}</span>}</div>
  {!owner&&<p className="church-muted">Guest drafts can be copied, but are not saved. <button type="button" className="church-inline-action" onClick={()=>signIn(false,{returnToTab:true})}><GoogleMark/>Sign in before writing to sync notes.</button></p>}
  <label className="church-field">Speaker<input value={draft.speaker} maxLength={120} onChange={e=>update(old=>({...old,speaker:e.target.value}))} placeholder="Speaker's name"/></label>
  <h4>Fill in the blanks</h4>
  {draft.answers.some(p=>p.id.startsWith('blank-'))?<p className="church-muted">Short cues follow the published fill-in order. Fill each blank as you listen, or open the original worksheet for full wording.</p>:<p className="church-muted">No fill-in cues have been collected for this message. Add your own as you listen.</p>}
  <div className="church-fill-list">
   {draft.answers.map((prompt,i)=><div className="church-fill-row" key={prompt.id}>
    {prompt.id.startsWith('blank-')?<><label className="church-field">Blank {i+1}{prompt.cue?' · '+prompt.cue:''}<input aria-label={'Answer '+(i+1)} maxLength={2000} value={prompt.answer} onChange={e=>edit(prompt.id,'answer',e.target.value)} placeholder="Your answer"/></label><details className="church-prompt-edit"><summary>{prompt.customCue?'Edit your wording':'Add your own wording'}</summary><label className="church-field">Your version of this prompt<input aria-label={'Own wording for blank '+(i+1)} value={prompt.customCue||''} maxLength={500} onChange={e=>edit(prompt.id,'customCue',e.target.value)} placeholder={prompt.cue||'Use ____ where the answer goes'}/></label></details></>:<><label className="church-field">Your prompt<input aria-label={'Prompt '+(i+1)} maxLength={140} value={prompt.cue} onChange={e=>edit(prompt.id,'cue',e.target.value)} placeholder="Write the statement or question"/></label><label className="church-field">Answer<input aria-label={'Answer '+(i+1)} maxLength={2000} value={prompt.answer} onChange={e=>edit(prompt.id,'answer',e.target.value)} placeholder="Your answer"/></label><button type="button" className="church-note-button" aria-label={'Remove prompt '+(i+1)} onClick={()=>remove(prompt.id)}><Trash2 size={16} aria-hidden="true"/></button></>}
   </div>)}
  </div>
  <button className="church-note-button" type="button" onClick={add}><Plus size={17} aria-hidden="true"/> Add a blank</button>
  <label className="church-field">Sermon notes<textarea aria-label="Sermon notes" rows={6} maxLength={20000} value={draft.notes} onChange={e=>update(old=>({...old,notes:e.target.value}))} placeholder="Key points, Scripture insights, and what the speaker said in your own words…"/></label>
  <label className="church-field">Personal reflections<textarea aria-label="Personal reflections" rows={4} maxLength={20000} value={draft.reflection} onChange={e=>update(old=>({...old,reflection:e.target.value}))} placeholder="What stood out? How might you apply it this week?"/></label>
  <div className="church-actions">
   {owner&&<button className="church-note-button church-link-primary" type="button" onClick={()=>persist(draft)} disabled={!dirty}><Save size={17} aria-hidden="true"/> Save notes</button>}
   <button className="church-note-button church-link-primary" type="button" disabled={!noteHasContent(draft)} onClick={()=>copy(output,'Discord notes')}><Copy size={17} aria-hidden="true"/> Copy for Discord</button>
   <button className="church-note-button" type="button" aria-expanded={preview} onClick={()=>setPreview(v=>!v)}>{preview?'Hide preview':'Preview Discord text'}</button>
  </div>
  {owner&&<p className="church-muted" role="status">{status||'Notes autosave to your signed-in Ti Times account.'}</p>}
  <p className="church-muted" aria-live="polite">{copyStatus}</p>
  {parts.length>1&&<div className="church-actions" aria-label="Copy message parts">{parts.map((part,i)=><button className="church-note-button" type="button" key={i} onClick={()=>copy(part,'Part '+(i+1)+' of '+parts.length)}>Copy part {i+1} of {parts.length}</button>)}</div>}
  {preview&&<pre className="church-discord-preview">{output}</pre>}
  {fallback&&<textarea className="church-copy-fallback" aria-label="Discord text to copy manually" readOnly rows={6} value={fallback} onFocus={e=>e.target.select()}/>}
 </section>;
}
