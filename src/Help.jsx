import React,{useState,useEffect,useRef} from 'react'
import {getAccountSnapshot,feedbackCall,helpUser,signIn,forgetHelp} from './accountStorage.js'
const palette={Progress:'#9ae0c1',Testing:'#9bd9ff',Design:'#e6b9fa',Security:'#ffad9c',Feature:'#f9d78f',Fix:'#f5b5cf',General:'#bbc9df',Bug:'#ffad9c',Idea:'#f9d78f',Question:'#9bd9ff'}
const groups=['Progress','Testing','Design','Security','Feature','Fix','General']
const topic=x=>x.category==='Dev note'?(groups.includes(x.section)?x.section:'General'):x.category
export function Inbox({audit}){
 const [tab,switchTab]=useState('Progress Notes'),[group,G]=useState('Progress'),[filter,F]=useState(''),[busy,B]=useState(false)
 const [paper,P]=useState(''),[author,A]=useState(''),[target,T]=useState('ti')
 const mine=x=>x.sender?x.sender===getAccountSnapshot().user?.id:x.category==='Dev note'&&!x.contact
 const titles={ti:'Ti Times',solafliy:'Solafliy Times'}
 const papers=Object.entries(titles).map(([id,label])=><option key={id} value={id}>{label}</option>)
 const [rows,set]=useState([]),[q,Q]=useState(''),[note,N]=useState(''),[err,E]=useState(''),[hide,H]=useState(false)
 const notes=tab==='Progress Notes'
 async function load(){try{set(await feedbackCall('?select=*&order=created_at.desc'));E('')}catch{E('Could not load feedback. Retry.')}}
 useEffect(()=>{load();let t=setInterval(load,60000);return()=>clearInterval(t)},[])
 async function change(id,body){if(busy)return;B(true);try{await feedbackCall(id?'?id=eq.'+id:'',id?'PATCH':'POST',body);if(!id){N('');F('');Q('');P('');A('')}await load()}catch{E('Could not save. Please retry.')}finally{B(false)}}
 const visible=rows.filter(x=>(x.category==='Dev note')===notes&&(!filter||topic(x)===filter)&&(!paper||paper===x.paper)&&(!author||mine(x)===(author==='me'))&&(!hide||!x.done)&&[x.message,x.contact,x.section,topic(x),titles[x.paper]].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
 return <section className="dev-room">
 <nav aria-label="Admin/Dev">{['Progress Notes','Feedback','Audit Log'].map((t,i)=><button key={t} style={{'--tone':['#99e1cb','#e4b7fc','#ffc78d'][i]}} aria-pressed={tab===t} onClick={()=>{switchTab(t);F('');Q('');A('');P('')}}>{t}</button>)}</nav>
 {tab==='Audit Log'?audit:<div className="panel paper-log">
 {notes&&<form onSubmit={e=>{e.preventDefault();change(null,{paper:target,category:'Dev note',section:group,message:note.trim()})}}>
 <textarea aria-label="Private developer note" disabled={busy} value={note} required maxLength={1800} placeholder="What changed? What still needs testing?" onChange={e=>N(e.target.value)}/>
 <div className="dev-line"><select aria-label="New Note Paper" value={target} onChange={e=>T(e.target.value)}>{papers}</select>
 <select aria-label="Note Category" style={{color:palette[group]}} value={group} onChange={e=>G(e.target.value)}>{groups.map(g=><option key={g}>{g}</option>)}</select>
 <button disabled={busy||!note.trim()}>Save Note</button></div></form>}
 <div className="dev-line">{(notes?groups:['Bug','Question','Idea']).map(g=><button key={g} style={{'--tone':palette[g]}} aria-pressed={filter===g} onClick={()=>F(filter===g?'':g)}>{g}</button>)}</div>
 <div className="dev-line"><input type="search" aria-label="Search Entries" placeholder="Search notes, pages, or email" value={q} onChange={e=>Q(e.target.value)}/>
 <select aria-label="Filter by Newspaper" value={paper} onChange={e=>P(e.target.value)}><option value="">Both Newspapers</option>{papers}</select>
 <select aria-label="Filter by Author" value={author} onChange={e=>A(e.target.value)}><option value="">Everyone</option><option value="me">Submitted by Me</option><option value="other">Others</option></select>
 <label><input type="checkbox" checked={hide} onChange={e=>H(e.target.checked)}/> Open Only</label><button onClick={load}>Refresh</button></div>
 <span role="status">{err||visible.length+' '+(visible.length===1?'entry':'entries')}</span>
 {visible.map(x=><p key={x.id}><label><input type="checkbox" disabled={busy} checked={x.done} onChange={()=>change(x.id,{done:!x.done})}/> <b style={{color:palette[topic(x)]}}>{topic(x)} · {titles[x.paper]} · {mine(x)?'Me':'Other'}</b> <small>{new Date(x.created_at).toLocaleString()}</small></label>
 <span style={{display:'block',whiteSpace:'pre-wrap'}}>{x.message}</span><small>{(!notes||topic(x)!==x.section)&&x.section} {x.contact}</small></p>)}</div>}</section>
}
export default function Help({tab}){
 const ref=useRef(),[msg,M]=useState(''),[busy,B]=useState(false),[sent,S]=useState(''),[error,E]=useState(''),[kind,K]=useState('Bug')
 const who=helpUser()
 useEffect(()=>{if(sessionStorage.getItem('feedback-open')){sessionStorage.removeItem('feedback-open');ref.current.showModal()}},[])
 async function send(e){e.preventDefault();B(true);E('');try{
 await feedbackCall('','POST',{category:kind,section:tab.slice(0,90)+(innerWidth<720?' · mobile':' · desktop'),message:msg.trim()})
 const name=who.user_metadata?.given_name||''
 S(/^[A-Z][a-z]{1,18}$/.test(name)&&!/poop|stink|test|user|admin|guest/i.test(name)?'Thank you, '+name+'!':'Thank you!');M('')
 }catch{E('Could not send. Copy your note and sign in again.')}finally{B(false)}}
 return <><button type="button" className="paper-help" onClick={()=>{S('');ref.current.showModal()}}>Help</button><dialog ref={ref} className="paper-dialog" aria-label="Help and feedback"><button style={{float:'right'}} onClick={()=>ref.current.close()}>Close</button><h3>Help & feedback</h3>
 {sent?<p role="status">{sent} Your message is in Ti’s inbox.</p>:<><p>I keep this newspaper free and plan to maintain it at least monthly. Tell me what happened or what you’d like to see.</p>
 {!who?<button onClick={()=>{sessionStorage.setItem('feedback-open','1');signIn(false,{returnToTab:true})}}>Sign in with Google to send feedback</button>:<form onSubmit={send}><select aria-label="Request type" value={kind} onChange={e=>K(e.target.value)}>{['Bug','Idea','Question'].map(x=><option key={x}>{x}</option>)}</select><textarea required maxLength={1800} aria-label="Message" placeholder="What did you try? What would help?" value={msg} onChange={e=>M(e.target.value)}/><small>Ti receives your email for follow-up, this page ({tab}), and screen category. Leave out passwords and private details.</small><p role="alert">{error}</p><button disabled={busy||!msg.trim()}>Send feedback</button>{!getAccountSnapshot().user&&<button type="button" onClick={forgetHelp}>Sign out</button>}</form>}</>}</dialog></>
}

