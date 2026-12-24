import GoogleMark from './GoogleMark.jsx';
import DevelopmentNotes,{HelpUpdateLabel} from './DevelopmentNotes.jsx'
import {formatFeedbackContext,suggestedSection} from './feedbackContext.js'
import {HelpAlert,notificationLabel,useHelpUpdates,ReaderReplies,PublishAnnouncement,Respond,AdminMailOverview} from './HelpDispatch.jsx'
import React,{useState,useEffect,useRef} from 'react'
import {ordered,labels,labelOptions} from './adminOrder.js'
import {accountStorage,readSetupEvents,getAccountSnapshot,feedbackCall,helpUser,signIn,forgetHelp} from './accountStorage.js'
import {matchesLog} from './logFilters.js'
import {DevRecord} from './AdminRecord.jsx'
const palette={Progress:'#9ae0c1',Testing:'#9bd9ff',Design:'#e6b9fa',Security:'#ffad9c',Feature:'#f9d78f',Fix:'#f5b5cf',General:'#bbc9df',Bug:'#ffad9c',Idea:'#f9d78f',Question:'#9bd9ff'}
const groups=['Progress','Testing','Design','Security','Feature','Fix','General']
const topic=x=>x.category==='Dev note'?(groups.includes(x.section)?x.section:'General'):x.category
export function Inbox({audit}){
 const [tab,switchTab]=useState('Feedback'),[group,G]=useState('Progress'),[filter,F]=useState(''),[busy,B]=useState(false)
 const [paper,P]=useState(''),[target,T]=useState('ti')
 const mine=x=>x.sender?x.sender===getAccountSnapshot().user?.id:x.category==='Dev note'&&!x.contact
 const titles={ti:'Ti Times',solafliy:'Solafliy Times'}
 const papers=Object.entries(titles).map(([id,label])=><option key={id} value={id}>{label}</option>)
 const [rows,set]=useState([]),[q,Q]=useState(''),[note,N]=useState(''),[err,E]=useState(''),[hide,H]=useState(true)
 const [sort,order]=useState('Open'),[focus,focusOn]=useState(''),[events,record]=useState([]),[issue,warn]=useState('')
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
 const entryUser=x=>mine(x)?'Ti':x.contact||'Unknown reader'
 const entries=setups?events.map((e,i)=>({...e,id:'event-'+i,category:'Security',section:e.feature,message:e.feature+' setup completed',contact:'System'})):rows.filter(x=>(x.category==='Dev note')===notes)
 const users=[...new Set(entries.map(entryUser))].sort()
 const visible=ordered(entries.filter(x=>(!filter||topic(x)===filter)&&(!paper||paper===x.paper)&&(!user||entryUser(x)===user)&&(!hide||!x.done)&&matchesLog(q,from,to,x.created_at,[x.message,x.contact,x.sender,entryUser(x),x.section,topic(x),titles[x.paper],x.done?'done':'open'])),sort,focus,manual)
 const last=Math.max(0,Math.ceil(visible.length/8)-1),current=Math.min(last,page)
 useEffect(()=>show(0),[from,to,user,filter,hide,paper,q,tab,sort,focus])
 function clear(){order('Open');focusOn('');start('');end('');selectUser('');Q('');H(true);F('');P('');show(0)}
 return <section className="dev-room">
 <AdminMailOverview rows={rows} onChoose={which=>{clear();switchTab(which==='dev'||which==='security'?'Progress Notes':'Feedback');if(which==='bugs')F('Bug');if(which==='security')Q('Security')}}/><nav aria-label="Admin/Dev">{['Feedback','Progress Notes','Audit Log','Security events'].map((t,i)=><button key={t} style={{'--tone':['#e4b7fc','#99e1cb','#ffc78d','#91cfee'][i]}} aria-pressed={tab===t} onClick={()=>{switchTab(t);clear()}}>{t}</button>)}</nav>
 {tab==='Audit Log'?audit:<div className="panel paper-log">
 {!setups&&<PublishAnnouncement/>}
 {notes&&<details className="dev-compose"><summary>New progress note</summary><form onSubmit={e=>{e.preventDefault();change(null,{paper:target,category:'Dev note',section:group,message:note.trim()})}}>
 <textarea aria-label="Private developer note" disabled={busy} value={note} required maxLength={1800} placeholder="What changed? What still needs testing?" onChange={e=>N(e.target.value)}/>
 <div className="dev-line"><select aria-label="New Note Paper" value={target} onChange={e=>T(e.target.value)}>{papers}</select>
 <select aria-label="Note Category" style={{color:palette[group]}} value={group} onChange={e=>G(e.target.value)}>{groups.map(g=><option key={g}>{g}</option>)}</select>
 <button disabled={busy||!note.trim()}>Save Note</button></div></form></details>}
 {setups?<p>Encrypted setup events record feature, newspaper, and time only. No user details or unlocks are collected. {issue}</p>:null}
 <div className="admin-search">
 <input type="search" aria-label="Search Entries" placeholder="Search feedback and notes" value={q} onChange={e=>Q(e.target.value)}/>

 </div>
 <details className="admin-filters"><summary>Filters &amp; sorting</summary>
 <div className="admin-filter-grid"><label>Type <select aria-label="Request type" value={filter} onChange={e=>F(e.target.value)} style={{color:palette[filter]}}><option value="">All {notes?'categories':'request types'}</option>{[...new Set([...(notes?groups:['Bug','Question','Idea']),...entries.map(topic)])].map(g=><option key={g}>{g}</option>)}</select></label>
 <label>Sort<select aria-label="Sort entries" value={sort} onChange={e=>order(e.target.value)}>{(setups?['Newest','Oldest','Open']:['Newest','Oldest','Open',...labelOptions]).map(v=><option key={v} value={v}>{v} first</option>)}</select></label>
 {!setups&&<label>Label<select aria-label="Filter labels" value={focus} onChange={e=>focusOn(e.target.value)}><option value="">All labels</option>{labelOptions.map(v=><option key={v}>{v}</option>)}</select></label>}
 <label>Submitter<select aria-label="Filter by Author" value={user} onChange={e=>selectUser(e.target.value)}><option value="">All users</option>{users.map(u=><option key={u}>{u}</option>)}</select></label>
 <label>Newspaper<select aria-label="Filter by Newspaper" value={paper} onChange={e=>P(e.target.value)}><option value="">Both newspapers</option>{papers}</select></label>
 <label>From<input type="date" max={to} value={from} onChange={e=>start(e.target.value)}/></label>
 <label>To<input type="date" min={from} value={to} onChange={e=>end(e.target.value)}/></label>
 </div><button onClick={clear}>Clear filters</button></details>
 <div className="admin-log-actions">{!setups&&<label><input type="checkbox" checked={hide} onChange={e=>H(e.target.checked)}/> Open only</label>}
 <button onClick={load}>Refresh</button><span role="status">{err||(setups?visible.length+' events':visible.filter(x=>!x.done).length+' open · '+visible.length+' shown')}</span></div>
 <div className="admin-record-list">{visible.slice(current*8,current*8+8).map(x=><DevRecord key={x.id} report={x} author={entryUser(x)} category={topic(x)} tags={setups?[]:labels(x,manual[x.id])} setup={setups}>
 {!setups&&<><div className="admin-log-actions"><label><input type="checkbox" aria-label={'Mark '+x.message.slice(0,45)+' done'} disabled={busy} checked={!!x.done} onChange={()=>change(x.id,{done:!x.done})}/> Mark resolved</label></div>
 <details className="admin-filters"><summary>Private labels</summary><div className="dev-line" aria-label="Private labels">{labelOptions.map(v=><button type="button" disabled={busy||labels(x,[]).includes(v)} key={v} aria-pressed={labels(x,manual[x.id]).includes(v)} onClick={()=>toggleLabel(x.id,v)}>{v}</button>)}</div></details>
 {!notes&&['Bug','Idea','Question'].includes(x.category)&&<Respond report={x}/>}</>}
 </DevRecord>)}</div>
 {!visible.length&&<p role="status">No matching entries.</p>}
 {last>0&&<div className="admin-log-actions"><div className="admin-pager"><button disabled={!current} onClick={()=>show(current-1)}>Previous</button><span>{current+1} / {last+1}</span><button disabled={current===last} onClick={()=>show(current+1)}>Next</button></div></div>}</div>}</section>
}
export default function Help({tab}){
 const ref=useRef(),[msg,M]=useState(''),[busy,B]=useState(false),[sent,S]=useState(''),[error,E]=useState(''),[kind,K]=useState('Bug'),[specific,Specific]=useState('')
 const who=helpUser()
 const {unread,notes,replies,error:updatesError,pending,refresh,acknowledge}=useHelpUpdates(who?.id||null)
 useEffect(()=>{if(sessionStorage.getItem('feedback-open')){sessionStorage.removeItem('feedback-open');ref.current.showModal()}},[])
 async function send(e){e.preventDefault();B(true);E('');try{
 await feedbackCall('','POST',{category:kind,section:formatFeedbackContext(tab,specific,innerWidth<720?'mobile':'desktop'),message:msg.trim()})
 const name=who.user_metadata?.given_name||''
 S(/^[A-Z][a-z]{1,18}$/.test(name)&&!/poop|stink|test|user|admin|guest/i.test(name)?'Thank you, '+name+'!':'Thank you!');M('');Specific('')
 }catch{E('Could not send. Copy your note and sign in again.')}finally{B(false)}}
 return <><button type="button" className="paper-help" aria-label={notificationLabel(unread)} onClick={()=>{S('');if(!msg.trim())Specific(suggestedSection(document,tab));refresh();ref.current.showModal()}}><span className={replies.some(r=>!r.seen)?"mail-unread":undefined}>{replies.some(r=>!r.seen)?"Mail":"Help"}</span> <HelpUpdateLabel/><HelpAlert count={unread}/></button><dialog ref={ref} className="paper-dialog" aria-label="Help and feedback"><button style={{float:'right'}} onClick={()=>ref.current.close()}>Close</button><h3>Help & feedback</h3>{who&&<><ReaderReplies replies={replies} acknowledge={acknowledge} pending={pending} onFollowUp={r=>{S('');K('Question');Specific('Follow-up: '+String(r.section||r.category).slice(0,48));M('Regarding your reply on '+new Date(r.created).toLocaleDateString()+': '+String(r.question||'').slice(0,120)+'\n\n');requestAnimationFrame(()=>ref.current?.querySelector('textarea[aria-label="Message"]')?.focus())}}/>{updatesError&&<small role="status">{updatesError} <button type="button" onClick={refresh}>Retry</button></small>}</>}<DevelopmentNotes announcements={notes} onRead={id=>acknowledge('announcement',id)} pending={pending}/>
 {sent?<p role="status">{sent} Your message is in Ti’s inbox. Check your mail while signed in for replies.</p>:<><p>I keep this newspaper free and plan to maintain it at least monthly. Tell me what happened or what you’d like to see.</p>
 {!who?<button onClick={()=>{sessionStorage.setItem('feedback-open','1');signIn(false,{returnToTab:true})}}><GoogleMark/>Sign in with Google to send feedback</button>:<form onSubmit={send}><select aria-label="Request type" value={kind} onChange={e=>K(e.target.value)}>{['Bug','Idea','Question'].map(x=><option key={x}>{x}</option>)}</select><label>Specific section (optional)<input aria-label="Specific section" maxLength={60} value={specific} placeholder="For example, PDF editor or alerts" onChange={e=>Specific(e.target.value)}/></label><textarea required maxLength={1800} aria-label="Message" placeholder="What did you try? What would help?" value={msg} onChange={e=>M(e.target.value)}/><small>Ti receives your email for follow-up, the page ({tab}), the section you enter, and screen category. Leave out passwords and private details.</small><p role="alert">{error}</p><button disabled={busy||!msg.trim()}>Send feedback</button>{!getAccountSnapshot().user&&<button type="button" onClick={forgetHelp}>Sign out</button>}</form>}</>}</dialog></>
}

