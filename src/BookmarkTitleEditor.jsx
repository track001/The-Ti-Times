import React,{useId,useState} from 'react';
import {canRenameDeskRecord,MAX_DESK_TITLE} from './deskLinks.js';
import './bookmarkTitleEditor.css';

export default function BookmarkTitleEditor({item,onRename}){
 const id=useId();
 const [open,setOpen]=useState(false),[title,setTitle]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[status,setStatus]=useState('');
 if(!onRename||!canRenameDeskRecord(item))return null;
 async function submit(e){
  e.preventDefault();if(busy)return;
  const next=title.trim();if(!next||next.length>MAX_DESK_TITLE){setError('Enter a title from 1 to '+MAX_DESK_TITLE+' characters.');return}
  setBusy(true);setError('');
  try{
   const result=await onRename(next);
   if(!result?.ok){setError(result?.message||'Could not save the title. Please try again.');return}
   setOpen(false);setStatus('Title saved.');
  }catch{setError('Could not save the title. Please try again.')}
  finally{setBusy(false)}
 }
 return <div className="bookmark-title-editor">
  {!open?<button type="button" className="bookmark-title-edit" aria-expanded={false} onClick={()=>{setTitle(item.title||'');setError('');setStatus('');setOpen(true)}}>Edit title</button>:<form onSubmit={submit} aria-label="Edit bookmark title">
   <label htmlFor={id}>Saved title</label>
   <input id={id} value={title} onChange={e=>{setTitle(e.target.value);setError('')}} required maxLength={MAX_DESK_TITLE} disabled={busy} autoFocus/>
   <div className="bookmark-title-actions"><button type="submit" disabled={busy||!title.trim()}>{busy?'Saving…':'Save title'}</button><button type="button" disabled={busy} onClick={()=>{setOpen(false);setError('')}}>Cancel</button></div>
   {error&&<p role="alert">{error}</p>}
  </form>}
  {status&&<span className="muted" role="status">{status}</span>}
 </div>
}
