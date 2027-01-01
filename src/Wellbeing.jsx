import Cycle from './Cycle.jsx';
import './cycle.css';
import {cycleRequest} from './accountStorage.js';
import PrivateDialogue from './PrivateDialogue.jsx';
import PrivateRepayment from './PrivateRepayment.jsx';
import GoogleMark from './GoogleMark.jsx';
import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {BookOpen,Brain,Lock,LockKeyhole,Plus,Search,Copy,PenLine,Trash2,RefreshCw} from 'lucide-react';
import ADHD from './ADHD.jsx';
import QuickCheckIn from './QuickCheckIn.jsx';
import {subscribeAccount,getAccountSnapshot,signIn,accountStorage,loadDiaryRecords,createDiaryVaultRecord,saveDiaryRecord,deleteDiaryRecord} from './accountStorage.js';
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

function DiaryUnlocked({context,entries}){
 const owner=context.owner,mounted=useMounted();
 const [draft,setDraft]=useState(''),[category,setCategory]=useState('Relationship'),[editing,setEditing]=useState(null),[query,setQuery]=useState(''),[filter,setFilter]=useState('All'),[busy,setBusy]=useState(false),[feedback,setFeedback]=useState(''),[error,setError]=useState('');
 const [expanded,setExpanded]=useState(()=>new Set());
 const editor=useRef(null);
 const active=()=>mounted.current&&memory.context===context&&ownerIs(owner);
 function message(text){setFeedback(text);setError('')}
 function fail(text){setError(text);setFeedback('')}
 function cancel(){setEditing(null);setDraft('')}
 async function save(event){
  event.preventDefault();if(busy||!draft.trim())return;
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
 function edit(entry){setEditing(entry);setDraft(entry.text);setCategory(entry.category);editor.current?.focus()}
 const visible=filterEntries(entries,query,filter);
 return <div className="diary-unlocked">
  <div className="diary-toolbar"><span className="diary-private"><Lock size={15} aria-hidden="true"/> Encrypted · unlocked</span><div><button type="button" onClick={refresh} disabled={busy}><RefreshCw size={15} aria-hidden="true"/> Refresh</button><button type="button" onClick={()=>{if((!draft.trim()||window.confirm('Lock the journal and discard your unsaved draft?')))lockDiary()}}><Lock size={15} aria-hidden="true"/> Lock</button></div></div>
  <form className="diary-editor" onSubmit={save}>
   <div className="diary-editor-heading"><h3>{editing?'Edit entry':'A moment to yourself'}</h3><label>Topic <select value={category} onChange={e=>setCategory(e.target.value)} disabled={busy}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></label></div>
   {editing&&<small>Original entry: {formatDiaryTime(editing)}</small>}

   <label htmlFor="diary-note" className="diary-visually-hidden">Your thoughts</label>
   <textarea id="diary-note" ref={editor} value={draft} onChange={e=>setDraft(e.target.value)} maxLength={MAX_NOTE} placeholder="What's on your mind?" rows={5} disabled={busy} required/>
   <div className="diary-editor-actions"><small>{draft.length.toLocaleString()} / {MAX_NOTE.toLocaleString()}</small><div>{editing&&<button type="button" onClick={cancel} disabled={busy}>Cancel</button>}<button className="diary-save" type="submit" disabled={busy||!draft.trim()}><Plus size={16} aria-hidden="true"/>{busy?'Saving…':editing?'Save changes':'Save entry'}</button></div></div>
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

function CheckInLaunch({openDesk}){
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot);
 const [open,setOpen]=useState(false),[started,setStarted]=useState(false);
 const dialog=useRef(null);
 const owner=auth.state==='signed-in'?auth.user?.id:null;
 useEffect(()=>{const el=dialog.current;if(!el)return;if(open&&owner&&!el.open)el.showModal();else if((!open||!owner)&&el.open)el.close()},[open,owner]);
 useEffect(()=>{setOpen(false);setStarted(false)},[owner]);
 return <div className="diary-feedback-launch-panel">
  <button className="diary-check-in-launch" type="button" onClick={()=>{if(owner){setStarted(true);setOpen(true)}else signIn(false,{returnToTab:true})}}>Emotional Check-In · For Cameron</button>
  <p>Same check-in as Understanding Each Other. Copy and share only when you choose.</p>
  {owner&&<dialog className="diary-feedback-dialog" ref={dialog} aria-label="Emotional Check-In for Cameron" onCancel={e=>{e.preventDefault();setOpen(false)}} onClose={()=>setOpen(false)}>
   <header className="diary-feedback-heading"><div><h2>Emotional Check-In</h2><small>For Cameron · Private until shared</small></div><button type="button" onClick={()=>setOpen(false)}>Close</button></header>
   <div className="diary-feedback-body">{started&&<QuickCheckIn key={owner} openDesk={()=>{setOpen(false);openDesk?.()}}/>}</div>
  </dialog>}
 </div>
}

const READING_KEY='ti-personal-reading-v1';
function validReading(r){try{return !!r&&new URL(r.url).protocol==='https:'&&Array.isArray(r.highlights)}catch{return false}}
function readReadings(){try{const v=JSON.parse(accountStorage.getItem(READING_KEY)||'null');const rows=Array.isArray(v?.records)?v.records:validReading(v)?[v]:null;return rows?.filter(validReading).map(r=>({...r,id:r.id||r.url}))||null}catch{return null}}
const readingLayout={display:'flex',flexWrap:'wrap',gap:8,alignItems:'center'};
const readingText={width:'100%',boxSizing:'border-box',font:'inherit',padding:12,borderRadius:8,resize:'vertical'};
function ReadingNotebook({initial,owner,onSave,onReadStatus}){
 const [record,setRecord]=useState(initial),[open,setOpen]=useState(false),[draft,setDraft]=useState(initial.text||''),[note,setNote]=useState(''),[quote,setQuote]=useState(''),[selected,setSelected]=useState(null),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[edit,setEdit]=useState(null),[showSource,setShowSource]=useState(false);
 const reader=useRef(null),writing=useRef(false);
 useEffect(()=>{const capture=()=>{const s=window.getSelection();const el=reader.current;if(!s||s.isCollapsed||!el||!s.rangeCount)return;const r=s.getRangeAt(0);if(!el.contains(r.startContainer)||!el.contains(r.endContainer))return;const before=r.cloneRange();before.selectNodeContents(el);before.setEnd(r.startContainer,r.startOffset);const start=before.toString().length;const text=r.toString();if(text.trim())setSelected({start,end:start+text.length,text})};document.addEventListener('selectionchange',capture);return()=>document.removeEventListener('selectionchange',capture)},[]);
 async function save(next){if(writing.current||!ownerIs(owner))return false;writing.current=true;setBusy(true);setStatus('Saving…');try{const ok=await onSave(next);if(!ownerIs(owner))return false;if(ok){setRecord(next);setStatus('Saved privately to your account.');return true}setStatus('Unable to save. Your draft is still here; please retry.');return false}finally{writing.current=false;setBusy(false)}}
 async function importText(){if(draft===record.text)return;if(record.highlights.some(h=>Number.isInteger(h.start))&&!window.confirm('Replace the reader text? Existing highlights will be kept as saved excerpts, but their positions will reset.'))return;const highlights=record.highlights.map(({start,end,...h})=>h);if(await save({...record,text:draft,highlights}))setSelected(null)}
 async function addHighlight(){if(!selected||!selected.text.trim())return;const h={id:crypto.randomUUID(),...selected,note:'',createdAt:new Date().toISOString()};if(await save({...record,highlights:[...record.highlights,h]})){setSelected(null);window.getSelection()?.removeAllRanges()}}
 async function addNote(e){e.preventDefault();if(!note.trim()&&!quote.trim())return;const h={id:edit||crypto.randomUUID(),text:quote.trim(),note:note.trim(),createdAt:new Date().toISOString()};const old=record.highlights.find(x=>x.id===edit);const next=old?record.highlights.map(x=>x.id===edit?{...old,note:h.note,...(!Number.isInteger(old.start)?{text:h.text}:{})}:x):[...record.highlights,h];if(await save({...record,highlights:next})){setNote('');setQuote('');setEdit(null)}}
 const embeddable=(()=>{try{const u=new URL(record.url);return u.origin==='https://www.straitstimes.com'&&u.pathname.startsWith('/multimedia/graphics/')}catch{return false}})();
 const text=record.text||'',positions=[0,text.length];for(const h of record.highlights)if(Number.isInteger(h.start)&&Number.isInteger(h.end)&&h.start>=0&&h.end<=text.length&&h.end>h.start)positions.push(h.start,h.end);
 const boundaries=[...new Set(positions)].sort((a,b)=>a-b);
 return <article className="panel" style={{margin:'14px 0',padding:16,border:'1px solid #e6a9b888',borderRadius:14,minWidth:0,background:'#211c28',color:'#f9f0fb',textTransform:'none'}} aria-label="Personal reading notebook">
  <small style={{opacity:.8}}>Personal reading · {record.source}</small><h3 style={{margin:'8px 0'}}>{record.title}</h3>
  <p style={{margin:'5px 0 12px'}}><strong>{record.sharedBy}</strong> <span>· {record.sharedDate}</span></p>
  <div style={readingLayout}>{embeddable&&<button type="button" onClick={()=>{setShowSource(v=>!v);setOpen(true)}} aria-expanded={showSource}>{showSource?'Hide original article':'Read here'}</button>}<a href={record.url} target="_blank" rel="noopener noreferrer">Open publisher</a><button type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'Close notebook':'Highlights & notes'} ({record.highlights.length})</button><button type="button" disabled={busy} onClick={async()=>{const readAt=record.readAt?null:new Date().toISOString();if(await save({...record,readAt}))onReadStatus(readAt)}}>{record.readAt?'Mark as unread':'Mark as read'}</button></div>
  {record.readAt&&<p style={{fontSize:13}}>Read on {new Date(record.readAt).toLocaleDateString()}</p>}
  {record.warning&&<p className="muted" style={{fontSize:13}}>{record.warning}</p>}
  {showSource&&embeddable&&<div style={{display:'grid',gap:8,margin:'14px 0',minWidth:0}}><iframe title={'Original publisher: '+record.title} src={record.url} referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups" loading="lazy" style={{width:'100%',height:'70vh',border:'1px solid #766981',background:'#fff',borderRadius:8}}/><small>If the publisher does not allow its page to be embedded, use Open publisher above. Your notebook remains available here.</small></div>}
  {open&&<div style={{marginTop:16,display:'grid',gap:14,minWidth:0}}>
   <p className="muted">Read the original publisher's story above if embedding is supported. Paste an authorized copy into your private reader to select and highlight text directly. Your notes sync with your account.</p>
   <details><summary>Paste text into your reader</summary><label style={{display:'block',marginTop:10}}>Article text<textarea style={readingText} rows={7} maxLength={60000} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Paste text from your own copy here."/></label><button type="button" disabled={busy||draft===text} onClick={importText}>Save reader text</button></details>
   {text&&<div><h4>Reading view</h4><p className="muted">Select words in the reader, then save a highlight.</p><div ref={reader} style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',lineHeight:1.8,maxHeight:'65vh',overflowY:'auto',padding:14,border:'1px solid #8885',borderRadius:9,userSelect:'text'}}>{boundaries.slice(0,-1).map((a,i)=>{const b=boundaries[i+1],marked=record.highlights.some(h=>Number.isInteger(h.start)&&h.start<=a&&h.end>=b);return marked?<mark key={a} style={{background:'#f6d980',color:'#292519'}}>{text.slice(a,b)}</mark>:<React.Fragment key={a}>{text.slice(a,b)}</React.Fragment>})}</div><button type="button" style={{marginTop:8}} disabled={busy||!selected} onClick={addHighlight}>Save selected highlight</button>{selected&&<p className="muted" style={{overflowWrap:'anywhere'}}>Selected: {selected.text.slice(0,100)}{selected.text.length>100?'…':''}</p>}</div>}
   <form onSubmit={addNote} style={{display:'grid',gap:8}}><h4>{edit?'Edit annotation':'Add a highlight or note'}</h4><label>Passage (optional)<textarea style={readingText} rows={3} maxLength={6000} value={quote} disabled={busy||!!record.highlights.find(x=>x.id===edit&&Number.isInteger(x.start))} onChange={e=>setQuote(e.target.value)} placeholder="Paste a selected passage"/></label><label>My thoughts<textarea style={readingText} rows={4} maxLength={12000} value={note} disabled={busy} onChange={e=>setNote(e.target.value)} placeholder="What stood out to me?"/></label><div style={readingLayout}><button type="submit" disabled={busy||(!note.trim()&&!quote.trim())}>{edit?'Save changes':'Save annotation'}</button>{edit&&<button type="button" onClick={()=>{setEdit(null);setQuote('');setNote('')}}>Cancel</button>}</div></form>
   <section aria-label="Saved highlights and notes"><h4>Saved highlights & notes</h4>{!record.highlights.length&&<p className="muted">Nothing saved yet.</p>}{record.highlights.map(h=><div key={h.id} style={{padding:12,border:'1px solid #8885',borderRadius:9,margin:'8px 0',overflowWrap:'anywhere'}}>{h.text&&<p style={{whiteSpace:'pre-wrap'}}><mark style={{background:'#f6d980',color:'#292519'}}>{h.text}</mark></p>}{h.note&&<p style={{whiteSpace:'pre-wrap'}}>{h.note}</p>}<div style={readingLayout}><button type="button" disabled={busy} onClick={()=>{setEdit(h.id);setQuote(h.text||'');setNote(h.note||'')}}>Edit note</button><button type="button" disabled={busy} onClick={async()=>{if(window.confirm('Delete this annotation?')&&await save({...record,highlights:record.highlights.filter(x=>x.id!==h.id)})&&edit===h.id){setEdit(null);setNote('');setQuote('')}}}>Delete</button></div></div>)}</section>
  </div>}
  <p role="status" style={{fontSize:13}}>{status}</p>
 </article>
}
function ReadingCollection({owner,initial}){
 const [records,setRecords]=useState(initial),[mode,setMode]=useState('queue'),[selected,setSelected]=useState(''),[query,setQuery]=useState(''),[adding,setAdding]=useState(false),[title,setTitle]=useState(''),[link,setLink]=useState(''),[sender,setSender]=useState(''),[source,setSource]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const current=useRef(initial),writing=useRef(false);
 async function saveRows(next){if(writing.current||!ownerIs(owner))return false;writing.current=true;setBusy(true);try{const ok=await accountStorage.setItem(READING_KEY,JSON.stringify({records:next}));if(!ok||!ownerIs(owner)){setNotice('Unable to confirm sync. Please retry.');return false}current.current=next;setRecords(next);return true}finally{writing.current=false;setBusy(false)}}
 async function saveRecord(record){return saveRows(current.current.map(r=>r.id===record.id?record:r))}
 async function add(e){e.preventDefault();let u;try{u=new URL(link.trim());if(u.protocol!=='https:')throw Error()}catch{setNotice('Enter a valid HTTPS article link.');return}if(current.current.some(r=>r.url===u.href)){setNotice('This article is already in your collection.');return}const id=crypto.randomUUID();const r={id,title:title.trim()||u.hostname,source:source.trim()||u.hostname,url:u.href,sharedBy:sender.trim()?'Sent to me by '+sender.trim():'Saved by me',sharedDate:new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}),text:'',highlights:[]};if(await saveRows([r,...current.current])){setMode('queue');setSelected(id);setTitle('');setLink('');setSender('');setSource('');setAdding(false);setNotice('Added to your reading queue.')}}
 const shown=records.filter(r=>Boolean(r.readAt)===(mode==='archive')&&[r.title,r.source,r.sharedBy,r.text].join(' ').toLowerCase().includes(query.toLowerCase().trim()));const active=shown.find(r=>r.id===selected)||shown[0];
 return <section aria-label="Personal reading collection" style={{background:'#191620',color:'#f9f0fb',border:'1px solid #786178',borderRadius:14,padding:14,margin:'14px 0',minWidth:0,overflowWrap:'anywhere'}}><h3 style={{margin:'0 0 8px'}}>Personal Reading</h3><p style={{margin:'0 0 10px'}}>Articles sent to me, my notes, and my reading history.</p><div style={{...readingLayout,marginBottom:12}}><button type="button" aria-pressed={mode==='queue'} onClick={()=>{setMode('queue');setSelected('')}}>To read ({records.filter(r=>!r.readAt).length})</button><button type="button" aria-pressed={mode==='archive'} onClick={()=>{setMode('archive');setSelected('')}}>Read archive ({records.filter(r=>r.readAt).length})</button><button type="button" aria-expanded={adding} onClick={()=>setAdding(v=>!v)}>Add article</button></div>
 {adding&&<form onSubmit={add} style={{display:'grid',gap:8,marginBottom:14}}><label>Article link<input type="url" required value={link} onChange={e=>setLink(e.target.value)} style={{width:'100%',boxSizing:'border-box'}}/></label><label>Title<input value={title} onChange={e=>setTitle(e.target.value)} style={{width:'100%',boxSizing:'border-box'}}/></label><label>Sent by<input value={sender} onChange={e=>setSender(e.target.value)} style={{width:'100%',boxSizing:'border-box'}}/></label><label>Publication (optional)<input value={source} onChange={e=>setSource(e.target.value)} style={{width:'100%',boxSizing:'border-box'}}/></label><button disabled={busy} type="submit">Save to reading queue</button></form>}
 {records.length>1&&<label style={{display:'grid',gap:4}}>Search reading history<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Title, sender, or words"/></label>}{shown.length>1&&<div style={{display:'grid',gap:8,margin:'12px 0'}}>{shown.map(r=><button type="button" key={r.id} aria-pressed={active?.id===r.id} onClick={()=>setSelected(r.id)} style={{textAlign:'left',padding:12,background:'#292330',overflowWrap:'anywhere'}}>{r.title}<br/><small>{r.sharedBy} · {r.sharedDate}</small></button>)}</div>}
 {active?<ReadingNotebook key={active.id} initial={active} owner={owner} onSave={saveRecord} onReadStatus={readAt=>{setMode(readAt?'queue':'archive');setSelected('');setNotice(readAt?'Moved to your read archive.':'Returned to the reading queue.')}}/>:<p style={{padding:'12px 0'}}>{mode==='archive'?'No finished articles here yet.':'Your reading queue is clear.'}</p>}<p role="status" style={{fontSize:13}}>{notice}</p></section>
}
function PrivateReading(){const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot);const owner=auth.state==='signed-in'&&!auth.diningOnly?auth.user?.id:null;const records=owner?readReadings():null;return records?<ReadingCollection key={owner} owner={owner} initial={records}/>:null}

export function UsAndHome({openDesk}){
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot);
 if(auth.state!=='signed-in'||auth.diningOnly||!auth.user?.id)return null;
 return <section className="wellbeing" aria-label="Us & Home">
  <header className="wellbeing-heading"><h2>Us &amp; Home</h2></header>
  <PrivateDialogue/>
  <CheckInLaunch openDesk={openDesk}/>
  <PrivateRepayment/>
 </section>
}

export default function Wellbeing({saved,onSave,openDesk}){
 const [tab,setTab]=useState('Diary');
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot);
 const uid=auth.state==='signed-in'&&!auth.diningOnly?auth.user?.id:null;
 const [granted,grant]=useState(null);
 useEffect(()=>{let active=true;grant(null);setTab('Diary');
 if(uid)cycleRequest('available').then(ok=>{if(active&&ok===true)grant(uid)}).catch(()=>{});
 return()=>{active=false}
 },[uid]);
 const allowed=uid&&granted===uid;
 return <section className="wellbeing"><header className="wellbeing-heading"><h2>Wellbeing</h2><p>A quiet place for reflection and everyday care.</p></header>
  <nav className="wellbeing-nav" aria-label="Wellbeing sections"><button type="button" aria-pressed={tab==='Diary'} onClick={()=>setTab('Diary')}><BookOpen size={17} aria-hidden="true"/> Personal Journal</button><button type="button" aria-pressed={tab==='Neurodiversity'} onClick={()=>setTab('Neurodiversity')}><Brain size={17} aria-hidden="true"/> Neurodiversity</button>{allowed&&<button type="button" aria-pressed={tab==='Cycle'} onClick={()=>setTab('Cycle')}>Period Tracker</button>}</nav>
  {tab==='Cycle'&&allowed?<Cycle key={uid} request={cycleRequest}/>:tab==='Diary'?<><PrivateReading/><Diary/></>:<ADHD saved={saved} onSave={onSave}/>}
 </section>
}
export function DiaryDesk({openWellbeing}){
 const [open,setOpen]=useState(false);
 return <><PrivateReading/><details className="diary-desk panel" onToggle={e=>setOpen(e.currentTarget.open)}><summary><BookOpen size={17} aria-hidden="true"/> Private Journal</summary>{open&&<><button className="diary-open-wellbeing" type="button" onClick={openWellbeing}>Open Wellbeing</button><CheckInLaunch/><Diary/></>}</details></>
}

