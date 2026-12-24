import React,{useEffect,useRef,useState} from 'react'
import {MessageCircle,Mail} from 'lucide-react'
import './mailInbox.css'
import {helpAnnouncements,helpReplies,helpUser} from './accountStorage.js'
import {replyDraft,draftEmail,unreadTotal,notificationLabel} from './helpLogic.js'

const readerKey=()=>helpUser()?.id||null
const titles={ti:'The Ti Times',solafliy:'The Solafliy Times',both:'Both newspapers'}
export function useHelpUpdates(reader){
 const [notes,N]=useState([]),[replies,R]=useState([]),[error,E]=useState(''),[pending,P]=useState(false)
 const seq=useRef(0),active=useRef(null),loadedReader=useRef(null)
 const safe=()=>reader&&reader===readerKey()
 async function refresh(){
  if(!safe()||active.current)return
  const run=++seq.current;active.current=run
  const results=await Promise.allSettled([helpAnnouncements('inbox'),helpReplies('inbox')])
  if(run===seq.current&&safe()){
   if(results[0].status==='fulfilled')N(Array.isArray(results[0].value)?results[0].value:[])
   if(results[1].status==='fulfilled')R(Array.isArray(results[1].value)?results[1].value:[])
   E(results.some(r=>r.status==='rejected')?'Could not check all updates. Retry or sign in again.':'')
  }
  if(active.current===run)active.current=null
 }
 async function acknowledge(type,id){
  if(!safe()||pending)return
  // Invalidate an earlier poll so it cannot restore a stale unread count.
  const run=++seq.current;active.current=run;P(true)
  try{
   const rows=await (type==='announcement'?helpAnnouncements('read',id):helpReplies('read',id))
   if(run===seq.current&&safe()&&Array.isArray(rows)){(type==='announcement'?N:R)(rows);E('')}
  }catch{if(run===seq.current&&safe())E('Could not mark this message as read. Please retry.')}
  finally{if(active.current===run)active.current=null;if(run===seq.current)P(false)}
 }
 useEffect(()=>{
  N([]);R([]);E('');P(false);active.current=null;loadedReader.current=reader
  if(!reader)return
  const poll=()=>{if(!document.hidden)refresh()}
  poll()
  const t=setInterval(poll,45000)
  window.addEventListener('focus',poll);document.addEventListener('visibilitychange',poll)
  return()=>{++seq.current;active.current=null;clearInterval(t);window.removeEventListener('focus',poll);document.removeEventListener('visibilitychange',poll)}
 },[reader])
 const current=reader&&loadedReader.current===reader
 return {notes:current?notes:[],replies:current?replies:[],error:current?error:'',pending:current&&pending,refresh,acknowledge,unread:current?unreadTotal(notes,replies):0}
}
export function HelpAlert({count}){
 return count>0?<span className="help-unread" aria-hidden="true"><MessageCircle size={11}/>{count>9?'9+':count}</span>:null
}
export {notificationLabel}
export function ReaderReplies({replies,acknowledge,pending,onFollowUp}){
 const [filter,F]=useState('unread'),[query,Q]=useState(''),[page,P]=useState(0);
 const unread=replies.filter(r=>!r.seen).length;
 const selected=replies.filter(r=>(filter==='all'||!r.seen)&&[r.category,r.section,r.question,r.message].join(' ').toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>Number(!!a.seen)-Number(!!b.seen)||new Date(b.created)-new Date(a.created));
 const last=Math.max(0,Math.ceil(selected.length/5)-1),current=Math.min(page,last);
 return <section className="help-replies mail-triage" aria-label="Private replies from Ti"><h4 className="mail-label"><Mail size={18}/>{unread?'You have mail':'Your mail'} {unread>0&&<span className="mail-unread">· {unread} new</span>}</h4>
 <div className="mail-filter"><button type="button" aria-pressed={filter==='unread'} onClick={()=>{F('unread');P(0)}}>Unread ({unread})</button><button type="button" aria-pressed={filter==='all'} onClick={()=>{F('all');P(0)}}>All ({replies.length})</button><input type="search" aria-label="Search private replies" placeholder="Search mail" value={query} onChange={e=>{Q(e.target.value);P(0)}}/></div>
 {!selected.length&&<p role="status">{query?'No matching mail.':filter==='unread'?'You’re caught up.':'No private replies yet.'}</p>}
 {selected.slice(current*5,current*5+5).map(r=><details key={r.id} className="help-reply">
 <summary>{!r.seen&&<b className="help-new">New · </b>}{r.category} · {r.section} · {new Date(r.created).toLocaleDateString()}</summary>
 <small>You wrote</small><p>{r.question}</p><strong>Ti replied</strong><p>{r.message}</p>
 <div className="help-actions">{!r.seen&&<button type="button" disabled={pending} onClick={()=>acknowledge('reply',r.id)}>Mark reply read</button>}{onFollowUp&&<button type="button" onClick={()=>onFollowUp(r)}>Write a follow-up</button>}</div></details>)}
 {last>0&&<div className="mail-reply-pager"><button type="button" disabled={!current} onClick={()=>P(current-1)}>Previous</button><small>{current+1} / {last+1}</small><button type="button" disabled={current===last} onClick={()=>P(current+1)}>Next</button></div>}</section>
}
export function AdminMailOverview({rows,onChoose}){
 const open=rows.filter(r=>!r.done), reports=open.filter(r=>r.category!=='Dev note'),bugs=reports.filter(r=>r.category==='Bug'),security=open.filter(r=>/security/i.test(r.section||'')||r.category==='Security'),dev=open.filter(r=>r.category==='Dev note');
 return <section className="mail-triage" aria-label="Admin mail overview"><h4 className="mail-label"><Mail size={18}/> Admin mail</h4><p>{reports.length?reports.length+' open reader reports':'Reader reports are caught up.'}</p><div className="mail-triage-actions">
 <button type="button" onClick={()=>onChoose('bugs')}><strong>{bugs.length}</strong>Open bugs</button><button type="button" onClick={()=>onChoose('reports')}><strong>{reports.length}</strong>Reader reports</button><button type="button" onClick={()=>onChoose('security')}><strong>{security.length}</strong>Security review notes</button><button type="button" onClick={()=>onChoose('dev')}><strong>{dev.length}</strong>Open dev notes</button></div>
 <small>Security review notes are tracked requests, not a live intrusion-detection feed.</small></section>
}

export function PublishAnnouncement(){
 const [audience,A]=useState('both'),[heading,H]=useState(''),[message,M]=useState(''),[busy,B]=useState(false),[status,S]=useState(''),[confirm,C]=useState(false)
 function change(set,value){set(value);C(false);S('')}
 async function publish(e){
  e.preventDefault()
  if(!heading.trim()||!message.trim()||busy)return
  if(!confirm){C(true);return}
  B(true);S('')
  try{
   const result=await helpAnnouncements('publish',null,audience,heading.trim(),message.trim())
   if(result?.published!==true)throw Error('Unconfirmed')
   S('Published to '+titles[audience]+'. Signed-in readers will see an unread Help alert.');H('');M('');C(false)
  }catch{S('Could not confirm publication. Check Help before retrying.');C(false)}finally{B(false)}
 }
 return <details className="help-publisher"><summary>Publish Development Note</summary><form onSubmit={publish}>
 <p>Share a major change with signed-in readers. This is separate from private progress notes. Do not include personal details or private reports.</p>
 <label>Newspaper<select aria-label="Announcement newspaper" value={audience} disabled={busy} onChange={e=>change(A,e.target.value)}>{Object.entries(titles).map(([key,title])=><option key={key} value={key}>{title}</option>)}</select></label>
 <label>Title<input aria-label="Announcement title" required maxLength={120} value={heading} disabled={busy} onChange={e=>change(H,e.target.value)}/></label>
 <label>Development note<textarea aria-label="Announcement message" required maxLength={1800} value={message} disabled={busy} placeholder="Ti fixed… or Ti is working on…" onChange={e=>change(M,e.target.value)}/></label>
 {confirm&&<div className="help-publish-preview"><strong>{heading}</strong><p>{message}</p><small>Audience: {titles[audience]}</small></div>}
 <div className="help-actions"><button disabled={busy||!heading.trim()||!message.trim()}>{confirm?'Confirm publication':'Review announcement'}</button>{confirm&&<button type="button" disabled={busy} onClick={()=>C(false)}>Edit</button>}</div>
 <small role="status">{status}</small>
 </form></details>
}

export function Respond({report}){
 const [change,C]=useState(''),[ready,Y]=useState(!!report.done),[draft,D]=useState(''),[history,H]=useState([]),[busy,B]=useState(false),[status,S]=useState('')
 const canReply=!!report.sender&&['Bug','Idea','Question'].includes(report.category)
 const canEmail=!!draftEmail(report,'test')
 if(!canReply&&!canEmail)return null
 async function load(publish){
  if(busy||!canReply||publish&&!draft.trim())return
  B(true);S('')
  try{
   const rows=await helpReplies(publish?'publish':'history',report.id,report.paper,publish?draft.trim():null)
   if(!Array.isArray(rows))throw Error()
   H(rows)
   if(publish){D('');C('');S('Posted privately in Help. No email was sent.')}
  }catch{S('Could not confirm. Refresh reply history before retrying.')}finally{B(false)}
 }
 const email=text=>draftEmail(report,text)
 return <details className="help-response" onToggle={e=>{if(e.currentTarget.open&&canReply)load(false)}}>
 <summary>Reply &amp; email draft</summary>
 <form onSubmit={e=>{e.preventDefault();load(true)}}>
 <label>What changed or what is the next step?<textarea aria-label="Fix or next step" value={change} onChange={e=>C(e.target.value)} maxLength={650} placeholder="Describe the fix, improvement, or next step. Share only what you know." disabled={busy}/></label>
 <label className="help-check"><input type="checkbox" checked={ready} onChange={e=>Y(e.target.checked)} disabled={busy}/> The updated feature is ready to try</label>
 <button type="button" disabled={busy||!change.trim()} onClick={()=>{D(replyDraft(report,change,ready).slice(0,1800));S('Draft prepared. Edit or review before posting or opening email.')}}>Prepare polite draft</button>
 <label>Editable response<textarea aria-label="Private reply" placeholder="Prepare a draft above, or write a response." value={draft} onChange={e=>D(e.target.value)} maxLength={1800} disabled={busy} required/></label>
 <small>{canReply?'Only the reader who submitted this report receives your Help reply. ':''}Email drafts open your mail app for review; nothing is sent automatically.</small>
 <div className="help-actions">{canReply&&<button disabled={busy||!draft.trim()}>Post private reply</button>}{email(draft)&&<a className="help-email" href={email(draft)}>Draft email</a>}</div>
 </form>
 <small role="status">{status}</small>
 {history.map(r=><div className="help-reply" key={r.id}><small>{new Date(r.created).toLocaleString()} · {r.seen?'Read':'Unread'}</small><p>{r.message}</p>{email(r.message)&&<a className="help-email" href={email(r.message)}>Draft email from reply</a>}</div>)}
 </details>
}
