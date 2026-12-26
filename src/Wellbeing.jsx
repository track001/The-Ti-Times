import GoogleMark from './GoogleMark.jsx';
import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {BookOpen,Brain,Lock,LockKeyhole,Plus,Search,Copy,PenLine,Trash2,RefreshCw} from 'lucide-react';
import ADHD from './ADHD.jsx';
import {subscribeAccount,getAccountSnapshot,signIn,loadDiaryRecords,createDiaryVaultRecord,saveDiaryRecord,deleteDiaryRecord} from './accountStorage.js';
import {VAULT_KEY,ENTRY_PREFIX,CATEGORIES,MAX_NOTE,createDiaryVault,unlockDiaryVault,makeEntry,encryptDiaryEntry,decryptDiaryEntry,formatDiaryTime,copyEntryText,filterEntries} from './diaryVault.js';
import './diary.css';

// A single unlocked session is shared by Wellbeing and My Desk. Never persist a key or note.
let memory={context:null,entries:[],revision:0};
const listeners=new Set();
const getMemory=()=>memory;
const subscribe=fn=>{listeners.add(fn);return()=>listeners.delete(fn)};
function publish(context,entries){memory={context,entries,revision:memory.revision+1};for(const fn of listeners)fn()}
function lockDiary(){publish(null,[])}
const ownerIs=owner=>getAccountSnapshot().state==='signed-in'&&getAccountSnapshot().user?.id===owner;
subscribeAccount(()=>{if(memory.context&&!ownerIs(memory.context.owner))lockDiary()});
window.addEventListener('pagehide',lockDiary);window.addEventListener('paper-lock',lockDiary);
async function decodeRecords(context,records){
 return Promise.all(records.filter(r=>r.key.startsWith(ENTRY_PREFIX)).map(r=>decryptDiaryEntry(context,r.key,r.value)));
}
function useMounted(){
 const mounted=useRef(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
 return mounted;
}

function DiaryGate({owner}){
 const [status,setStatus]=useState('loading'),[pass,setPass]=useState(''),[confirmPass,setConfirm]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const mounted=useMounted();
 const operation=useRef(0);
 async function inspect(){
  const id=++operation.current;
  setStatus('loading');setError('');
  try{
   const records=await loadDiaryRecords(owner);
   if(!mounted.current||id!==operation.current||!ownerIs(owner))return;
   if(records.some(r=>r.key===VAULT_KEY))setStatus('unlock');
   else if(records.length){setStatus('blocked');setError('The journal key record is missing. Existing entries have not been changed.')}
   else setStatus('create');
  }catch{if(mounted.current&&id===operation.current){setStatus('blocked');setError('Could not load your private journal. Retry before creating or unlocking it.')}}
 }
 useEffect(()=>{inspect();return()=>{operation.current++}},[owner]);
 useEffect(()=>{const clear=()=>{operation.current++;setPass('');setConfirm('');setBusy(false)};window.addEventListener('paper-lock',clear);window.addEventListener('pagehide',clear);return()=>(window.removeEventListener('paper-lock',clear),window.removeEventListener('pagehide',clear))},[]);
 async function submit(event){
  event.preventDefault();if(busy)return;
  if(pass.length<12||pass.length>256){setError('Choose a passphrase of at least 12 characters.');return}
  if(status==='create'&&pass!==confirmPass){setError('The passphrases do not match.');return}
  const secret=pass,id=++operation.current,revision=memory.revision;
  setPass('');setConfirm('');setBusy(true);setError('');
  const active=()=>mounted.current&&id===operation.current&&ownerIs(owner)&&memory.revision===revision;
  try{
   const records=await loadDiaryRecords(owner);
   if(!active())return;
   const marker=records.find(r=>r.key===VAULT_KEY);
   let context,entries;
   if(status==='create'){
    if(marker||records.length){setStatus('unlock');setError('A journal already exists. Unlock it with its original passphrase.');return}
    const created=await createDiaryVault(secret,owner);
    if(!active())return;
    await createDiaryVaultRecord(owner,created.value);
    context=created.context;entries=[];
   }else{
    if(!marker)throw Error('Missing journal');
    context=await unlockDiaryVault(marker.value,secret,owner);
    entries=await decodeRecords(context,records);
   }
   if(active())publish(context,entries);
  }catch{if(active())setError(status==='create'?'Could not create your journal. Retry to check whether a vault already exists.':'Could not unlock the journal. Check your passphrase, or retry if the connection failed.')}
  finally{if(mounted.current&&id===operation.current)setBusy(false)}
 }
 return <section className="diary-gate" aria-label="Encrypted journal access">
  <LockKeyhole size={24} aria-hidden="true"/><h3>{status==='create'?'Create your private journal':status==='unlock'?'Unlock your journal':'Private Journal'}</h3>
  {status==='loading'?<p role="status">Checking your account…</p>:status==='blocked'?<button type="button" onClick={inspect}>Retry</button>:<form onSubmit={submit} className="diary-gate-form" autoComplete="off">
   <p>{status==='create'?'Choose a separate passphrase. Your entries are encrypted before they leave this browser. There is no passphrase recovery, so keep it somewhere safe.':'Unlock once for this browser tab. The same journal is available in My Desk.'}</p>
   <label htmlFor="diary-pass">Journal passphrase</label><input id="diary-pass" type="password" maxLength={256} minLength={12} autoComplete={status==='create'?'new-password':'off'} value={pass} onChange={e=>setPass(e.target.value)} required disabled={busy}/>
   {status==='create'&&<><label htmlFor="diary-confirm">Confirm passphrase</label><input id="diary-confirm" type="password" maxLength={256} minLength={12} autoComplete="new-password" value={confirmPass} onChange={e=>setConfirm(e.target.value)} required disabled={busy}/></>}
   <button type="submit" disabled={busy}>{busy?'Working…':status==='create'?'Create encrypted journal':'Unlock journal'}</button>
   {status==='create'&&<button type="button" disabled={busy} onClick={inspect}>Check for an existing journal</button>}
  </form>}
  {error&&<p className="diary-feedback" role="alert">{error}</p>}
 </section>
}

const CHECK_IN_FIELDS=[
 ['event','What I want to talk about','Describe what happened without judging your character.'],
 ['feeling','How it affected me','I felt…'],
 ['meaning','Why this matters to me','I want you to understand why this is important to me…'],
 ['need','What I needed from you','I was hoping for…'],
 ['request','What I would like us to do differently','Next time, could we…'],
 ['share','Message for you (optional)','Write the exact message you want Cameron to read. Only this field is copied by Copy message.']
];
const blankCheckIn=()=>Object.fromEntries(CHECK_IN_FIELDS.map(([key])=>[key,'']));
function formatCheckIn(fields){
 return ['Feedback for Cameron',...CHECK_IN_FIELDS.filter(([key])=>fields[key]?.trim()).map(([key,label])=>label.replace(' (optional)','')+'\n'+fields[key].trim())].join('\n\n');
}

function DiaryUnlocked({context,entries}){
 const owner=context.owner,mounted=useMounted();
 const [draft,setDraft]=useState(''),[category,setCategory]=useState('Relationship'),[editing,setEditing]=useState(null),[query,setQuery]=useState(''),[filter,setFilter]=useState('All'),[busy,setBusy]=useState(false),[feedback,setFeedback]=useState(''),[error,setError]=useState('');
 const [expanded,setExpanded]=useState(()=>new Set());
 const [checkIn,setCheckIn]=useState(blankCheckIn),[checkInOpen,setCheckInOpen]=useState(false);
 const checkInDirty=Object.values(checkIn).some(value=>value.trim());
 const editor=useRef(null),checkInDialog=useRef(null);
 const [checkInStatus,setCheckInStatus]=useState('');
 useEffect(()=>{const dialog=checkInDialog.current;if(!dialog)return;if(checkInOpen&&!dialog.open)dialog.showModal();else if(!checkInOpen&&dialog.open)dialog.close()},[checkInOpen]);
 const active=()=>mounted.current&&memory.context===context&&ownerIs(owner);
 function message(text){setFeedback(text);setError('')}
 function fail(text){setError(text);setFeedback('')}
 function cancel(){setEditing(null);setDraft('');setCheckIn(blankCheckIn());setCheckInOpen(false)}
 function addCheckIn(){
  if(!checkInDirty||busy||!active())return;
  const next=[draft.trim(),formatCheckIn(checkIn)].filter(Boolean).join('\n\n');
  if(next.length>MAX_NOTE){setCheckInStatus('This feedback would exceed the journal entry limit. Shorten the draft or save it separately.');return;}
  setDraft(next);setCategory('Relationship');setCheckIn(blankCheckIn());setCheckInOpen(false);message('Feedback added to your private draft. Edit and save when ready. Nothing has been shared.');setCheckInStatus('');requestAnimationFrame(()=>editor.current?.focus());
 }
 async function copyFeedback(){
  if(!active()||!checkIn.share.trim())return;
  try{if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(checkIn.share.trim());if(active())setCheckInStatus('Message copied. Nothing has been sent.');}
  catch{if(active())setCheckInStatus('Could not copy. Select your message to copy it manually.');}
 }
 async function save(event){
  event.preventDefault();if(busy||!draft.trim()||checkInDirty)return;
  setBusy(true);setError('');setFeedback('');
  try{
   const entry=makeEntry(draft,category,editing);
   const value=await encryptDiaryEntry(context,entry);
   if(!active())return;
   await saveDiaryRecord(owner,entry.id,value);
   if(!active())return;
   publish(context,[entry,...memory.entries.filter(e=>e.id!==entry.id)]);
   setExpanded(old=>new Set([...old,entry.id]));setQuery('');setFilter('All');cancel();message('Saved to your private journal and My Desk.');
  }catch{if(active())fail('Could not save this entry. Your draft is still here; try again.')}
  finally{if(active())setBusy(false)}
 }
 async function refresh(){
  if(busy)return;
  setBusy(true);setError('');setFeedback('');
  try{
   const records=await loadDiaryRecords(owner);
   const marker=records.find(r=>r.key===VAULT_KEY);
   if(!marker)throw Error('Missing journal');
   const next=await decodeRecords(context,records);
   if(active()){publish(context,next);message('Journal refreshed.')}
  }catch{if(active())fail('Could not refresh the journal. Your current entries have not been changed.')}
  finally{if(active())setBusy(false)}
 }
 async function remove(entry){
  if(busy||!window.confirm('Delete this journal entry? This cannot be undone.'))return;
  setBusy(true);
  try{
   await deleteDiaryRecord(owner,entry.id);
   if(active()){publish(context,memory.entries.filter(e=>e.id!==entry.id));if(editing?.id===entry.id)cancel();message('Entry deleted.')}
  }catch{if(active())fail('Could not delete the entry. Try again.')}
  finally{if(active())setBusy(false)}
 }
 async function copy(entry){
  if(!active())return;
  try{await navigator.clipboard.writeText(copyEntryText(entry));if(active())message('Copied with its original timestamp. Nothing has been sent.')}
  catch{if(active())fail('Clipboard unavailable. Expand the entry and select the text to copy it manually.')}
 }
 function edit(entry){if(checkInDirty&&!window.confirm('Discard your unfinished check-in to edit this entry?'))return;setCheckIn(blankCheckIn());setCheckInOpen(false);setEditing(entry);setDraft(entry.text);setCategory(entry.category);editor.current?.focus()}
 const visible=filterEntries(entries,query,filter);
 return <div className="diary-unlocked">
  <div className="diary-toolbar"><span className="diary-private"><Lock size={15} aria-hidden="true"/> Encrypted · unlocked</span><div><button type="button" onClick={refresh} disabled={busy}><RefreshCw size={15} aria-hidden="true"/> Refresh</button><button type="button" onClick={()=>{if((!draft.trim()&&!checkInDirty||window.confirm('Lock the journal and discard your unsaved draft?')))lockDiary()}}><Lock size={15} aria-hidden="true"/> Lock</button></div></div>
  <div className="diary-feedback-launch-panel">
   <button className="diary-check-in-launch" type="button" onClick={()=>{setCheckInStatus('');setCheckInOpen(true)}}>{checkInDirty?'Resume feedback for Cameron':'Feedback for Cameron'}</button>
   {checkInDirty&&<small className="diary-check-in-resume">Unfinished feedback. Open it to add it to your journal draft or clear it.</small>}
   <p>Understanding Each Other · Guided relationship feedback</p>
  </div>
  <form className="diary-editor" onSubmit={save}>
   <div className="diary-editor-heading"><h3>{editing?'Edit entry':'A moment to yourself'}</h3><label>Topic <select value={category} onChange={e=>setCategory(e.target.value)} disabled={busy}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></label></div>
   {editing&&<small>Original entry: {formatDiaryTime(editing)}</small>}

   <dialog className="diary-feedback-dialog" ref={checkInDialog} aria-label="Feedback for Cameron" onCancel={e=>{e.preventDefault();setCheckInOpen(false)}} onClose={()=>setCheckInOpen(false)}>
    <header className="diary-feedback-heading"><div><h2>Feedback for Cameron</h2><small>Private draft · not sent</small></div><button type="button" onClick={()=>setCheckInOpen(false)}>Close</button></header>
    <div className="diary-feedback-body">
     <p className="diary-feedback-source">Inspired by Understanding Each Other, “Start With The Actual Problem.” Name what happened, how it affected you, and one reasonable request.</p>
     <div className="diary-check-in-fields">{CHECK_IN_FIELDS.map(([key,label,placeholder])=><label key={key}>{label}<textarea value={checkIn[key]} onChange={e=>{setCheckIn(old=>({...old,[key]:e.target.value}));setCheckInStatus('')}} rows={key==='share'?7:3} maxLength={key==='share'?3000:1400} placeholder={placeholder} disabled={busy}/></label>)}</div>
     <div className="diary-check-in-actions"><button type="button" onClick={copyFeedback} disabled={busy||!checkIn.share.trim()}>Copy message</button><button type="button" disabled={busy||!checkInDirty} onClick={()=>{if(window.confirm('Clear your unfinished feedback?')){setCheckIn(blankCheckIn());setCheckInStatus('')}}}>Clear responses</button></div>
     <p className="diary-feedback-source">Only your message is copied; the other responses remain private. Nothing is sent automatically.</p>
     {checkInStatus&&<p role="status" className="diary-feedback">{checkInStatus}</p>}
    </div>
    <div className="diary-feedback-footer"><button className="diary-save" type="button" onClick={addCheckIn} disabled={busy||!checkInDirty}>Add feedback to private journal draft</button></div>
   </dialog>
   <label htmlFor="diary-note" className="diary-visually-hidden">Your thoughts</label>
   <textarea id="diary-note" ref={editor} value={draft} onChange={e=>setDraft(e.target.value)} maxLength={MAX_NOTE} placeholder="What's on your mind?" rows={5} disabled={busy} required/>
   <div className="diary-editor-actions"><small>{draft.length.toLocaleString()} / {MAX_NOTE.toLocaleString()}</small><div>{editing&&<button type="button" onClick={cancel} disabled={busy}>Cancel</button>}<button className="diary-save" type="submit" disabled={busy||!draft.trim()||checkInDirty}><Plus size={16} aria-hidden="true"/>{busy?'Saving…':editing?'Save changes':'Save entry'}</button></div></div>
  </form>
  <div className="diary-timeline-heading"><h3>Past entries</h3><small>{entries.length} {entries.length===1?'entry':'entries'}</small></div>
  <div className="diary-filters"><label><Search size={16} aria-hidden="true"/><input type="search" aria-label="Search journal entries" placeholder="Find a thought…" value={query} onChange={e=>setQuery(e.target.value)}/></label><select aria-label="Filter journal topic" value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></div>
  <div aria-live="polite" className="diary-feedback">{feedback}</div>{error&&<p role="alert" className="diary-feedback">{error}</p>}
  <div className="diary-entries">{visible.length===0?<p className="diary-empty">{entries.length?'No matching entries.':'Your journal is ready for your first thought.'}</p>:visible.map(entry=><article key={entry.id} className="diary-entry"><details open={expanded.has(entry.id)} onToggle={event=>{const open=event.currentTarget.open;setExpanded(old=>{if(old.has(entry.id)===open)return old;const next=new Set(old);open?next.add(entry.id):next.delete(entry.id);return next})}}>
   <summary><div><span className="diary-entry-topic">{entry.category}</span><time dateTime={entry.createdAt}>{formatDiaryTime(entry)}</time></div><span className="diary-preview">{entry.text}</span></summary>
   <div className="diary-full-text">{entry.text}</div>
   {entry.updatedAt!==entry.createdAt&&<small>Edited {formatDiaryTime({...entry,createdAt:entry.updatedAt})}</small>}
  </details><div className="diary-entry-actions"><button type="button" onClick={()=>copy(entry)} title="Copy the entry with its original timestamp"><Copy size={15} aria-hidden="true"/> Copy with time</button><button type="button" disabled={busy} onClick={()=>edit(entry)}><PenLine size={15} aria-hidden="true"/> Edit</button><button type="button" disabled={busy} onClick={()=>remove(entry)}><Trash2 size={15} aria-hidden="true"/> Delete</button></div></article>)}</div>
 </div>
}
function Diary(){
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot),session=useSyncExternalStore(subscribe,getMemory);
 const owner=auth.state==='signed-in'?auth.user?.id:null;
 return <section className="private-diary" aria-label="Private Journal">
  {!owner?<div className="diary-gate"><LockKeyhole size={22} aria-hidden="true"/><h3>Your thoughts, just for you.</h3><p>Sign in to write, revisit, and copy private journal entries with their timestamps.</p><button type="button" onClick={()=>signIn(false,{returnToTab:true})}><GoogleMark/>Continue with Google</button></div>:session.context?.owner===owner?<DiaryUnlocked key={owner} context={session.context} entries={session.entries}/>:<DiaryGate key={owner} owner={owner}/>}
 </section>
}
export default function Wellbeing({saved,onSave}){
 const [tab,setTab]=useState('Diary');
 return <section className="wellbeing"><header className="wellbeing-heading"><h2>Wellbeing</h2><p>A quiet place for reflection and everyday care.</p></header>
  <nav className="wellbeing-nav" aria-label="Wellbeing sections"><button type="button" aria-pressed={tab==='Diary'} onClick={()=>setTab('Diary')}><BookOpen size={17} aria-hidden="true"/> Personal Journal</button><button type="button" aria-pressed={tab==='Neurodiversity'} onClick={()=>setTab('Neurodiversity')}><Brain size={17} aria-hidden="true"/> Neurodiversity</button></nav>
  {tab==='Diary'?<Diary/>:<ADHD saved={saved} onSave={onSave}/>}
 </section>
}
export function DiaryDesk({openWellbeing}){
 const [open,setOpen]=useState(false);
 return <details className="diary-desk panel" onToggle={e=>setOpen(e.currentTarget.open)}><summary><BookOpen size={17} aria-hidden="true"/> Private Journal</summary>{open&&<><button className="diary-open-wellbeing" type="button" onClick={openWellbeing}>Open Wellbeing</button><Diary/></>}</details>
}

