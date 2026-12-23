import DevelopmentNotes,{HelpUpdateLabel} from './DevelopmentNotes.jsx'
import React,{useState,useEffect,useRef} from 'react'
import {ordered,labels,labelOptions} from './adminOrder.js'
import {accountStorage,readSetupEvents,getAccountSnapshot,feedbackCall,helpReplies,helpUser,signIn,forgetHelp} from './accountStorage.js'
import {localDay,matchesLog} from './logFilters.js'
const palette={Progress:'#9ae0c1',Testing:'#9bd9ff',Design:'#e6b9fa',Security:'#ffad9c',Feature:'#f9d78f',Fix:'#f5b5cf',General:'#bbc9df',Bug:'#ffad9c',Idea:'#f9d78f',Question:'#9bd9ff'}
const groups=['Progress','Testing','Design','Security','Feature','Fix','General']
const topic=x=>x.category==='Dev note'?(groups.includes(x.section)?x.section:'General'):x.category
export function Inbox({audit}){
 const [tab,switchTab]=useState('Progress Notes'),[group,G]=useState('Progress'),[filter,F]=useState(''),[busy,B]=useState(false)
 const [paper,P]=useState(''),[target,T]=useState('ti')
 const mine=x=>x.sender?x.sender===getAccountSnapshot().user?.id:x.category==='Dev note'&&!x.contact
 const titles={ti:'Ti Times',solafliy:'Solafliy Times'}
 const papers=Object.entries(titles).map(([id,label])=><option key={id} value={id}>{label}</option>)
 const [rows,set]=useState([]),[q,Q]=useState(''),[note,N]=useState(''),[err,E]=useState(''),[hide,H]=useState(false)
 const [sort,order]=useState('Newest'),[focus,focusOn]=useState(''),[events,record]=useState([]),[issue,warn]=useState('')
 const tagKey='ti-admin-labels-v1'
 const [manual,tag]=useState(()=>{try{return JSON.parse(accountStorage.getItem(tagKey)||'{}')||{}}catch{return {}}})
 async function toggleLabel(id,label){
  const old=manual[id]||[],next={...manual,[id]:old.includes(label)?old.filter(x=>x!==label):[...old,label]}
  B(true)
  try{if(await accountStorage.setItem(tagKey,JSON.stringify(next))){tag(next);E('')}else E('Label could not be saved.')}finally{B(false)}
 }
 const setups=tab==='Security events'
 const notes=tab==='Progress Notes'
 async function load(){readSetupEvents().then(x=>{record(x||[]);warn('')}).catch(()=>{record([]);warn('Setup events unavailable. Refresh to retry.')});try{set(await feedbackCall('?select=*&order=created_at.desc'));E('')}catch{E('Could not load feedback. Retry.')}}
 useEffect(()=>{load();let t=setInterval(load,60000);return()=>clearInterval(t)},[])
 async function change(id,body){if(busy)return;B(true);try{await feedbackCall(id?'?id=eq.'+id:'',id?'PATCH':'POST',body);if(!id){N('');clear()}await load()}catch{E('Could not save. Please retry.')}finally{B(false)}}
 const [from,start]=useState(''),[to,end]=useState(''),[user,selectUser]=useState(''),[page,show]=useState(0)
 const entryUser=x=>mine(x)?'Me':x.contact||x.sender||'Unknown'
 const entries=setups?events.map((e,i)=>({...e,id:'event-'+i,category:'Security',section:e.feature,message:e.feature+' setup completed',contact:'System'})):rows.filter(x=>(x.category==='Dev note')===notes)
 const users=[...new Set(entries.map(entryUser))].sort()
 const visible=ordered(entries.filter(x=>(!filter||topic(x)===filter)&&(!paper||paper===x.paper)&&(!user||entryUser(x)===user)&&(!hide||!x.done)&&matchesLog(q,from,to,x.created_at,[x.message,x.contact,x.sender,entryUser(x),x.section,topic(x),titles[x.paper],x.done?'done':'open'])),sort,focus,manual)
 const last=Math.max(0,Math.ceil(visible.length/8)-1),current=Math.min(last,page)
 useEffect(()=>show(0),[from,to,user,filter,hide,paper,q,tab,sort,focus])
 function clear(){order('Newest');focusOn('');start('');end('');selectUser('');Q('');H(false);F('');P('');show(0)}
 return <section className="dev-room">
 <nav aria-label="Admin/Dev">{['Progress Notes','Feedback','Audit Log','Security events'].map((t,i)=><button key={t} style={{'--tone':['#99e1cb','#e4b7fc','#ffc78d','#91cfee'][i]}} aria-pressed={tab===t} onClick={()=>{switchTab(t);clear()}}>{t}</button>)}</nav>
 {tab==='Audit Log'?audit:<div className="panel paper-log">
 {notes&&<details className="dev-compose"><summary>New progress note</summary><form onSubmit={e=>{e.preventDefault();change(null,{paper:target,category:'Dev note',section:group,message:note.trim()})}}>
 <textarea aria-label="Private developer note" disabled={busy} value={note} required maxLength={1800} placeholder="What changed? What still needs testing?" onChange={e=>N(e.target.value)}/>
 <div className="dev-line"><select aria-label="New Note Paper" value={target} onChange={e=>T(e.target.value)}>{papers}</select>
 <select aria-label="Note Category" style={{color:palette[group]}} value={group} onChange={e=>G(e.target.value)}>{groups.map(g=><option key={g}>{g}</option>)}</select>
 <button disabled={busy||!note.trim()}>Save Note</button></div></form></details>}
 {setups?<p>First successful encrypted setup per account, paper, and feature since logging began. Only the feature, newspaper, and time appear here. Unlocks and edits are excluded. {issue}</p>:<p>Ideas count as feature requests and fixes as bugs. Security keywords and a leading [Critical] or Critical prefix apply automatically. Expand an entry to add private labels.</p>}
 <div className="log-grid">
 <select aria-label="Sort entries" value={sort} onChange={e=>order(e.target.value)}>{(setups?['Newest','Oldest']:['Newest','Oldest','Open',...labelOptions]).map(v=><option key={v} value={v}>{v} first</option>)}</select>
 {!setups&&<select aria-label="Filter labels" value={focus} onChange={e=>focusOn(e.target.value)}><option value="">All labels</option>{labelOptions.map(v=><option key={v}>{v}</option>)}</select>}
 <input type="search" aria-label="Search Entries" placeholder="Keywords, user, or date" value={q} onChange={e=>Q(e.target.value)}/>
 <select aria-label="Request type" value={filter} onChange={e=>F(e.target.value)} style={{color:palette[filter]}}><option value="">All {notes?'categories':'request types'}</option>{[...new Set([...(notes?groups:['Bug','Question','Idea']),...entries.map(topic)])].map(g=><option key={g}>{g}</option>)}</select>
 <select aria-label="Filter by Author" value={user} onChange={e=>selectUser(e.target.value)}><option value="">All users</option>{users.map(u=><option key={u}>{u}</option>)}</select>
 <select aria-label="Filter by Newspaper" value={paper} onChange={e=>P(e.target.value)}><option value="">Both newspapers</option>{papers}</select>
 <label>From<input type="date" max={to} value={from} onChange={e=>start(e.target.value)}/></label>
 <label>To<input type="date" min={from} value={to} onChange={e=>end(e.target.value)}/></label>
 </div>
 <div className="log-tools">{!setups&&<label><input type="checkbox" checked={hide} onChange={e=>H(e.target.checked)}/> Open only</label>}
 <button onClick={clear}>Clear filters</button><button onClick={load}>Refresh</button>
 <span role="status">{err||visible.length+' '+(visible.length===1?'entry':'entries')}</span>
 {last>0&&<><button disabled={!current} onClick={()=>show(current-1)}>Previous</button>{current+1} / {last+1}<button disabled={current===last} onClick={()=>show(current+1)}>Next</button></>}</div>
 {visible.slice(current*8,current*8+8).map(x=><div className="dev-result" key={x.id}>
 {setups?<span aria-hidden="true">✓</span>:<input type="checkbox" aria-label={'Mark '+x.message.slice(0,45)+' done'} disabled={busy} checked={!!x.done} onChange={()=>change(x.id,{done:!x.done})}/>}
 <details><summary><b style={{color:palette[topic(x)]}}>{topic(x)}</b><span>{!setups&&labels(x,manual[x.id]).filter(v=>v!==topic(x)).map(v=><strong key={v} style={{color:v==='Critical'?'#ffacaa':'#9ad8ff'}}>{v} · </strong>)}{x.message.split('\n')[0]||'View entry'}</span><small>{entryUser(x)}</small><time>{localDay(x.created_at)}</time></summary>
 <small>{titles[x.paper]} · {entryUser(x)} · {x.section} · {new Date(x.created_at).toLocaleString('en-US',{timeZone:'America/Denver'})} MT</small>
 <div style={{whiteSpace:'pre-wrap'}}>{x.message}</div>{!setups&&<section className="dev-line" aria-label="Private labels">{labelOptions.map(v=><button type="button" disabled={busy||labels(x,[]).includes(v)} key={v} aria-pressed={labels(x,manual[x.id]).includes(v)} onClick={()=>toggleLabel(x.id,v)}>{v}</button>)}</section>}{!notes&&x.sender&&<Respond report={x}/>}</details></div>)}</div>}</section>
}
function readerKey(who){return who?.id||(who?'help-only':null)}
function useReplies(reader){
 const [items,set]=useState([]),[error,E]=useState(''),seq=useRef(0)
 async function refresh(item){
  if(!reader)return
  const run=++seq.current
  try{
   const rows=await helpReplies(item?'read':'inbox',item)
   if(run===seq.current && reader===readerKey(helpUser())){set(Array.isArray(rows)?rows:[]);E('')}
  }catch{if(run===seq.current)E('Could not check replies. Try again or sign back in.')}
 }
 useEffect(()=>{
  set([]);E('')
  if(!reader)return
  const poll=()=>{if(!document.hidden)refresh()}
  poll()
  const timer=setInterval(poll,60000)
  window.addEventListener('focus',poll)
  return ()=>{++seq.current;clearInterval(timer);window.removeEventListener('focus',poll)}
 },[reader])
 const unread=items.filter(r=>!r.seen).length
 const inbox=<div style={{overflowWrap:'anywhere'}}>
 {error&&<small role="status">{error} <button onClick={()=>refresh()}>Retry</button></small>}
 {items.length>0&&<><h4>Private replies from Ti</h4>
 {items.map(r=><details key={r.id} style={{padding:'8px 0'}} onToggle={e=>{if(e.currentTarget.open&&!r.seen)refresh(r.id)}}>
 <summary style={{cursor:'pointer'}}>{!r.seen&&<b style={{color:'#ffda93'}}>New · </b>}{r.category} · {r.section} · {new Date(r.created).toLocaleDateString()}</summary>
 <small>You wrote</small><p style={{whiteSpace:'pre-wrap'}}>{r.question}</p><strong>Ti replied</strong><p style={{whiteSpace:'pre-wrap'}}>{r.message}</p>
 </details>)}</>}
 </div>
 return {unread,inbox,refresh}
}
function Respond({report}){
 const [draft,D]=useState(''),[history,H]=useState([]),[busy,B]=useState(false),[status,S]=useState('')
 const address=report.contact||''
 const valid=/^[a-z0-9.!_+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(address)
 function email(text){
  return valid&&text&&<a style={{color:'#a4dbff',textDecoration:'underline'}} href={'mailto:'+address+'?subject='+encodeURIComponent((report.paper==='ti'?'The Ti Times':'The Solafliy Times')+' · Re: '+report.category)+'&body='+encodeURIComponent(text)}>Draft email</a>
 }
 async function load(publish){
  if(busy)return
  B(true);S('')
  try{
   const rows=await helpReplies(publish?'publish':'history',report.id,report.paper,publish?draft.trim():null)
   if(!Array.isArray(rows))throw Error()
   H(rows)
   if(publish){D('');S('Posted privately in Help. No email sent.')}
  }catch{S('Could not confirm. Reopen reply history before retrying.')}
  finally{B(false)}
 }
 return <details style={{marginTop:12,overflowWrap:'anywhere'}} onToggle={e=>{if(e.currentTarget.open)load(false)}}>
 <summary style={{display:"flex",color:"#a4dbff"}}>Reply & history</summary>
 <form onSubmit={e=>{e.preventDefault();load(true)}}>
 <textarea aria-label="Private reply" placeholder="Ask for details, share a fix, or say thanks…" value={draft} onChange={e=>D(e.target.value)} maxLength={1800} disabled={busy} required/>
 <small>Only this reader gets your Help reply. Draft email opens your mail app for review.</small>
 <div><button disabled={busy||!draft.trim()}>Post private reply</button> {email(draft.trim())}</div>
 </form><span role="status">{status}</span>
 {history.map(r=><div key={r.id}><small>{new Date(r.created).toLocaleString()} · {r.seen?'Read':'Unread'}</small>
 <p style={{whiteSpace:'pre-wrap'}}>{r.message}</p>{email(r.message)}</div>)}
 </details>
}
export default function Help({tab}){
 const ref=useRef(),[msg,M]=useState(''),[busy,B]=useState(false),[sent,S]=useState(''),[error,E]=useState(''),[kind,K]=useState('Bug')
 const who=helpUser()
 const {unread,inbox,refresh}=useReplies(readerKey(who))
 useEffect(()=>{if(sessionStorage.getItem('feedback-open')){sessionStorage.removeItem('feedback-open');ref.current.showModal()}},[])
 async function send(e){e.preventDefault();B(true);E('');try{
 await feedbackCall('','POST',{category:kind,section:tab.slice(0,90)+(innerWidth<720?' · mobile':' · desktop'),message:msg.trim()})
 const name=who.user_metadata?.given_name||''
 S(/^[A-Z][a-z]{1,18}$/.test(name)&&!/poop|stink|test|user|admin|guest/i.test(name)?'Thank you, '+name+'!':'Thank you!');M('')
 }catch{E('Could not send. Copy your note and sign in again.')}finally{B(false)}}
 return <><button type="button" className="paper-help" onClick={()=>{S('');refresh();ref.current.showModal()}}>Help <HelpUpdateLabel/>{unread>0&&<strong role="status" style={{color:'#ffdc99'}}> · {unread} new</strong>}</button><dialog ref={ref} className="paper-dialog" aria-label="Help and feedback"><button style={{float:'right'}} onClick={()=>ref.current.close()}>Close</button><h3>Help & feedback</h3><DevelopmentNotes/>{who&&inbox}
 {sent?<p role="status">{sent} Your message is in Ti’s inbox. Check Help while signed in for replies.</p>:<><p>I keep this newspaper free and plan to maintain it at least monthly. Tell me what happened or what you’d like to see.</p>
 {!who?<button onClick={()=>{sessionStorage.setItem('feedback-open','1');signIn(false,{returnToTab:true})}}>Sign in with Google to send feedback</button>:<form onSubmit={send}><select aria-label="Request type" value={kind} onChange={e=>K(e.target.value)}>{['Bug','Idea','Question'].map(x=><option key={x}>{x}</option>)}</select><textarea required maxLength={1800} aria-label="Message" placeholder="What did you try? What would help?" value={msg} onChange={e=>M(e.target.value)}/><small>Ti receives your email for follow-up, this page ({tab}), and screen category. Leave out passwords and private details.</small><p role="alert">{error}</p><button disabled={busy||!msg.trim()}>Send feedback</button>{!getAccountSnapshot().user&&<button type="button" onClick={forgetHelp}>Sign out</button>}</form>}</>}</dialog></>
}

