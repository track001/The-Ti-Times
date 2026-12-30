import GoogleMark from './GoogleMark.jsx';
import DevelopmentNotes,{HelpUpdateLabel} from './DevelopmentNotes.jsx'
import {formatFeedbackContext,suggestedSection} from './feedbackContext.js'
import {HelpAlert,notificationLabel,useHelpUpdates,ReaderReplies} from './HelpDispatch.jsx'
import React,{useState,useEffect,useRef} from 'react'
import {readSetupEvents,getAccountSnapshot,feedbackCall,helpUser,signIn,forgetHelp} from './accountStorage.js'
import AdminInbox from './AdminInbox.jsx'
export function Inbox({audit}){return <AdminInbox audit={audit} readSetupEvents={readSetupEvents} defaultPaper="ti"/>}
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
 {sent?<p role="status">{sent} Your message is in Ti’s inbox. Check your mail while signed in for replies.</p>:<><p>I keep the newspaper free and plan to maintain it at least monthly. If something isn’t working or there’s a tool you’d find helpful, let me know.</p>
 {!who?<button onClick={()=>{sessionStorage.setItem('feedback-open','1');signIn(false,{returnToTab:true})}}><GoogleMark/>Sign in with Google to send feedback</button>:<form onSubmit={send}><select aria-label="Request type" value={kind} onChange={e=>K(e.target.value)}>{['Bug','Idea','Question'].map(x=><option key={x}>{x}</option>)}</select><label>Specific section (optional)<input aria-label="Specific section" maxLength={60} value={specific} placeholder="For example, PDF editor or alerts" onChange={e=>Specific(e.target.value)}/></label><textarea required maxLength={1800} aria-label="Message" placeholder="What happened, or what would make this easier to use?" value={msg} onChange={e=>M(e.target.value)}/><small>Ti receives your email for follow-up, the page ({tab}), the section you enter, and screen category. Leave out passwords and private details.</small><p role="alert">{error}</p><button disabled={busy||!msg.trim()}>Send feedback</button>{!getAccountSnapshot().user&&<button type="button" onClick={forgetHelp}>Sign out</button>}</form>}</>}</dialog></>
}

