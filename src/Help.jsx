import React,{useState,useEffect,useRef} from 'react'
import {getAccountSnapshot,feedbackCall,helpUser,signIn,forgetHelp} from './accountStorage.js'
export function Inbox(){
 const [paper,P]=useState(''),[author,A]=useState(''),[target,T]=useState('ti')
 const mine=x=>x.sender?x.sender===getAccountSnapshot().user?.id:x.category==='Dev note'&&!x.contact
 const titles={ti:'Ti Times',solafliy:'Solafliy Times'}
 const papers=Object.entries(titles).map(([id,label])=><option key={id} value={id}>{label}</option>)

 const [rows,set]=useState([]),[q,Q]=useState(''),[note,N]=useState(''),[err,E]=useState(''),[hide,H]=useState(true)
 async function load(){try{set(await feedbackCall('?select=*&order=created_at.desc'));E('')}catch{E('Could not load feedback. Retry.')}}
 useEffect(()=>{load();let t=setInterval(load,60000);return()=>clearInterval(t)},[])
 async function change(id,body){try{await feedbackCall(id?'?id=eq.'+id:'',id?'PATCH':'POST',body);if(!id)N('');await load()}catch{E('Could not save. Please retry.')}}
 return <details className="panel paper-log" open><summary>Dev log & feedback · {rows.filter(x=>!x.done).length} open</summary>
 <form onSubmit={e=>{e.preventDefault();change(null,{paper:target,category:'Dev note',section:'Admin',message:note.trim()})}}><select aria-label="New Note Paper" value={target} onChange={e=>T(e.target.value)}>{papers}</select><textarea aria-label="Private developer note" value={note} required maxLength={1800} placeholder="Private dev note or test…" onChange={e=>N(e.target.value)}/><button disabled={!note.trim()}>Add dev note</button></form>
 <select aria-label="Filter by Newspaper" value={paper} onChange={e=>P(e.target.value)}><option value="">Both Newspapers</option>{papers}</select>
 <select aria-label="Filter by Author" value={author} onChange={e=>A(e.target.value)}><option value="">Everyone</option><option value="me">Submitted by Me</option><option value="other">Others</option></select>
 <input type="search" placeholder="Search reports, pages, or email" value={q} onChange={e=>Q(e.target.value)}/> <button onClick={load}>Refresh</button> <label><input type="checkbox" checked={hide} onChange={e=>H(e.target.checked)}/> Open only</label><span role="status">{err}</span>
 <div style={{maxHeight:'45vh',overflow:'auto'}}>{rows.filter(x=>(!paper||paper===x.paper)&&(!author||mine(x)===(author==='me'))&&(!hide||!x.done)&&JSON.stringify(x).toLowerCase().includes(q.toLowerCase())).map(x=><p key={x.id}><label><input type="checkbox" checked={x.done} onChange={()=>change(x.id,{done:!x.done})}/> <b>{x.category} · {titles[x.paper]} · {mine(x)?'Me':'Other'} · {x.section}</b> {x.message}</label><br/><small>{new Date(x.created_at).toLocaleString()} {x.contact}</small></p>)}</div></details>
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
