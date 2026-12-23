import React,{useEffect,useRef,useState} from 'react'
import {pairRows,getAccountSnapshot,subscribeAccount} from './accountStorage.js'
import {localTime} from './flightTrackerLogic.js'

const call=(body={})=>pairRows('rpc/newspaper_trip_brief','','POST',body)
const date=value=>new Date(value+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
function Stay({hotel:h,connected}){
 const [include,I]=useState(false)
 const [shown,S]=useState(false)
 const [feedback,F]=useState('')
 const start=h.checkIn+'T'+h.arrivalTime,end=h.checkOut+'T'+h.exitTime
 const stamp=t=>t.replace(/[-:]/g,'')+'00'
 const text=[h.approval,h.room,h.price,'Check-in '+h.checkIn+' '+h.arrivalTime+' · Checkout '+h.checkOut+' '+h.exitTime+' ('+h.zone+')',h.notes,h.phone]
 function draft(){
  const lines=include?[...text,'Reservation number: '+h.confirmation]:text
  const query=new URLSearchParams({action:'TEMPLATE',text:'Stay at '+h.name,location:h.address,dates:stamp(start)+'/'+stamp(end),ctz:h.zone,details:lines.join('\n')})
  window.open('https://calendar.google.com/calendar/render?'+query,'_blank','noopener,noreferrer')
 }
 async function copy(){
  try{await navigator.clipboard.writeText(h.confirmation);F('Number copied. Paste it in the event description.')}
  catch{S(true);F('Select the number to copy it manually.')}
 }
 return <article>
  <strong>{h.name}</strong><small>{h.approval}</small>
  <span>Check-in · {date(h.checkIn)} at {h.arrivalTime}</span>
  <span>Checkout · {date(h.checkOut)} at {h.exitTime}</span>
  <small>Local time · {h.zone}</small>
  <span>{h.address}</span><span>{h.phone}</span><span>{h.room}</span><span>{h.price}</span><small>{h.notes}</small>
  {h.confirmation&&<details open={shown} onToggle={e=>S(e.currentTarget.open)}><summary>Reservation number</summary>
   <span>{h.confirmation}</span><button type="button" onClick={copy}>Copy number</button><small role="status">{feedback}</small></details>}
  {connected&&<div className="stay-draft">
   {h.confirmation&&<label><input type="checkbox" checked={include} onChange={e=>I(e.target.checked)}/> Include reservation number in the calendar link</label>}
   {include&&<small>The number may appear in your browser history and be visible to people with calendar access.</small>}
   <button type="button" onClick={draft}>Review in Google Calendar</button>
  </div>}
 </article>
}
function TripList({trip,auth,canImport}){
 const plan=trip.quick?.plan
 if(!plan?.tasks?.length)return null
 return <details className="journey-list">
 <summary><b>Cameron’s checklist</b> · {plan.tasks.length} tasks
 <span>{plan.tasks.slice(0,3).map(t=>t.title).join(' · ')}</span></summary>
 {<p>Cameron can import these reminders in his newspaper. Google Tasks completion stays private.</p>}
 {plan.tasks.map(t=><details key={t.id}><summary><time dateTime={t.due}>{date(t.due)}</time> · {t.title}</summary>
 <p>{t.notes}</p>{t.urls.map(u=>/^https:\/\//.test(u)?<a key={u} href={u} target="_blank" rel="noopener noreferrer">{new URL(u).hostname} </a>:null)}
 </details>)}
 </details>
}
function Overnight({stop,row,save,disabled}){
 const prefix=stop.key+' · '
 const saved=row.note.split('\n').find(v=>v.startsWith(prefix))?.slice(prefix.length)||''
 const [draft,set]=useState(null)
 const [base,remember]=useState(null)
 const stale=base&&base!==row.revision
 const rest=row.note.split('\n').filter(v=>!v.startsWith(prefix)).join('\n').trim()
 const value=(draft??saved).trim()
 const next=[rest,value&&prefix+value].filter(Boolean).join('\n')
 return <details className="pending-room">
 <summary><b>{stop.label}</b><span>{saved?'Hotel details saved':'Hotel needed · Add reservation'}</span></summary>
 <p>{stop.description}</p>
 <label>Hotel, dates, confirmation, phone, and shuttle
 <input type="text" value={draft??saved} disabled={disabled} onChange={e=>{if(draft===null)remember(row.revision);set(e.target.value)}}/></label>
 <small>Saved in the shared note. Both travelers can see these details.</small>
 {stale&&<p role="alert">The note changed. Review the latest details before editing again.</p>}
 {next.length>1800&&<p role="alert">Shorten the shared note by {next.length-1800} characters.</p>}
 <button type="button" disabled={disabled||!!stale||draft===null||!value||next.length>1800} onClick={async()=>{if(await save(next)){set(null);remember(null)}}}>Save hotel</button>
 {draft!==null&&<button type="button" disabled={disabled} onClick={()=>{set(null);remember(null)}}>Discard changes</button>}
 </details>
}
function FlightComparison({trip}){
 const c=trip.comparison
 const [loading,setLoading]=useState(''),[error,setError]=useState('')
 async function download(id){
  setLoading(id);setError('')
  try{
   const data=await pairRows('rpc/newspaper_trip_document','','POST',{request_trip:trip.id,request_doc:id})
   if(!data?.pdf)throw Error()
   const bytes=Uint8Array.from(atob(data.pdf),ch=>ch.charCodeAt(0))
   const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
   const link=document.createElement('a')
   link.href=url;link.download=data.filename;document.body.appendChild(link);link.click();link.remove()
   setTimeout(()=>URL.revokeObjectURL(url),60000)
  }catch{setError('Could not load the private PDF. Check your sign-in and try again.')}
  finally{setLoading('')}
 }
 if(!c)return null
 const q=trip.quick
 const flights=c.rows.filter(r=>r.cells.every(lines=>lines.length===5))
 const outward=flights.filter(r=>!r.diff),back=flights.filter(r=>r.diff)
 return <section className="pair-compare" aria-label="Compare flights">
 <b>{q?.summary||trip.summary}</b>
 <div className="journey-hint">{c.heading}</div>
 <details><summary>Airline codes and ticket numbers</summary>
 {q?.refs.map(([name,id])=><div className="ref-line" key={name}><span>{name}</span><code>{id}</code></div>)}
 {q?.links.map(([name,url])=><a key={name} target="_blank" rel="noreferrer" href={url}>{name} </a>)}
 </details>
 <details open><summary>Outbound · Same flights</summary>
 {outward.map(({label,cells:[ti,cam]},i)=><details className="leg joint" key={label}>
 <summary><b>{label}</b> · {ti[0]}<span>{ti[1]} to {ti[2]}</span>
 <span>Ti · {ti[3]} &nbsp; Cameron · {cam[3]}</span></summary>
 <p>{ti[4]}</p><p>{q?.tips[i]}</p>
 {trip.flights.filter(f=>f.number===ti[0].split(' ')[0]).map(f=><p key={f.number}>{f.details}</p>)}
 </details>)}
 </details>
 <details open><summary>Return · Separate flights</summary>
 <p>{c.alert}</p>
 {back.map(r=><details className="leg" key={r.label}>
 <summary><b>{r.label}</b> · {r.flag}
 <span className="duo">{r.cells.map(([num,dep,arr,seat],i)=><span key={i} className={i?'cam':'ti'}><b>{i?'Cameron':'Ti'} · {seat}</b><span>{num}</span><span>{dep}</span></span>)}</span>
 </summary>
 <div className="duo">{r.cells.map(([num,dep,arr,seat,stop],i)=><div key={i} className={i?'cam':'ti'}><b>{i?'Cameron':'Ti'} arrives</b><span>{arr}</span><span>{stop}</span></div>)}</div>
 </details>)}
 </details>
 <details><summary>All flights in departure order</summary>
 {[...trip.flights].sort((a,b)=>Date.parse(a.departure)-Date.parse(b.departure)).map(f=><article key={f.number+f.departure}>
 <b>{f.number} · {f.from} to {f.to}</b><span>{localTime(f.departure,f.from)} to {localTime(f.arrival,f.to)}</span><small>{f.details}</small></article>)}
 </details>
 <details><summary>Baggage and parking</summary>
 {c.rows.filter(r=>!flights.includes(r)&&r.label!=='Overnight stays').map(r=><div key={r.label}><b>{r.label}</b><div className="duo">{r.cells.map((lines,i)=><div key={i} className={i?'cam':'ti'}>{i?'Cameron':'Ti'}{lines.map(l=><span key={l}>{l}</span>)}</div>)}</div></div>)}
 <p>{q?.bags}</p><p>{q?.parking}</p>
 </details>
 <details><summary>{q?.docs||'Booking documents'} · {c.sources.length} PDFs</summary>
 <p>{q?.warning||c.warning}</p>
 {c.sources.map(([id,label,detail])=><button key={id} type="button" disabled={!!loading} onClick={()=>download(id)}>{loading===id?'Loading…':label}<span>{detail}</span></button>)}
 {error&&<p role="alert">{error}</p>}
 </details>
 </section>
}
export default function SharedTripBrief(){
 const [row,R]=useState(null),[draft,D]=useState(null),[busy,B]=useState(false),[msg,M]=useState(''),[conflict,C]=useState(null)
 const generation=useRef(0)
 const auth=React.useSyncExternalStore(subscribeAccount,getAccountSnapshot)
 const connected=auth.googleConnected


 useEffect(()=>{
  let live=true
  async function refresh(){
   if(document.hidden||busy||draft!==null)return
   const ticket=++generation.current
   try{
    const next=await call()
    if(live&&ticket===generation.current)R(next?.trip?.flights&&next.trip.hotels?next:null)
   }catch{if(live&&ticket===generation.current)R(null)}
  }
  refresh()
  const timer=setInterval(refresh,60000)
  window.addEventListener('focus',refresh)
  return()=>{live=false;clearInterval(timer);window.removeEventListener('focus',refresh)}
 },[busy,draft!==null])
 if(!row)return null
 const {trip}=row
 async function save(value=draft){
  if(busy||conflict||!value?.trim())return
  B(true);M('')
  try{
   const next=await call({new_note:value.trim(),expected_revision:row.revision})
   if(!next?.trip)throw Error()
   if(next.conflict){if(draft===null){R(next);M('The shared note changed. Check the latest version.')}else C(next);return}
   R(next);D(null);M('Saved for both travelers.');return true
  }catch{M('Could not save. Your draft is still here. Please retry.')}
  finally{B(false)}
 }
 return <section className="ft-card ft-pair-brief" aria-label="Shared trip">
  <style>{`.ft-pair-brief{overflow-wrap:anywhere;margin-block:14px}.ft-pair-brief .pair-text{white-space:pre-wrap;line-height:1.55}.ft-pair-brief textarea{width:100%;min-height:8em;display:block;box-sizing:border-box;margin:10px 0}.ft-pair-brief summary{cursor:pointer;color:var(--ft-accent);padding:10px 0}.ft-pair-brief summary:hover{text-decoration:underline}.ft-pair-brief .pair-rows{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr))}.ft-pair-brief article{padding:12px;border-radius:12px;border:1px solid #b7cdee33;background:#10162380}.ft-pair-brief .stay-draft{margin-top:12px;display:grid;gap:8px;font-size:.86rem}.ft-pair-brief .stay-draft input[type=checkbox]{width:auto;min-height:0}.ft-pair-brief button{white-space:normal;overflow-wrap:anywhere}.ft-pair-brief article small,.ft-pair-brief article span{display:block;line-height:1.55;margin-top:5px}.ft-pair-brief{line-height:1.5;min-width:0}
.ft-pair-brief .journey{color:#edf4ff;background:#101925;border-radius:16px;padding:clamp(10px,2vw,20px);font-size:.96rem;text-align:left}
.journey details{margin:8px 0;border:1px solid #adcbf138;padding:0 12px;border-radius:12px;min-width:0}
.journey details[open]{padding-bottom:10px}
.journey summary{color:#eef5ff;min-height:44px;box-sizing:border-box;line-height:1.48;font-weight:500}
.journey summary:hover{box-shadow:0 0 15px #87a8cb22;text-decoration:none}
.journey summary span,.journey button span,.journey .duo span{display:block;font-size:.9rem}
.journey .journey-hint,.journey small,.journey .journey-list summary span{color:#c6d5e6}
.journey .joint{background:#163834;border-color:#47776e}
.journey .joint summary,.journey .joint span{color:#bff6e1}
.journey .duo,.journey summary .duo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:6px}
.journey .ti,.journey .cam{padding:9px;border-radius:9px;background:#402637;color:#ffd9e6;font-variant-numeric:tabular-nums}
.journey .cam{background:#183657;color:#c4e6ff}
.journey .pending-room{background:#392d20;border-color:#85643d}
.journey .pending-room summary{color:#ffdc9e}
.journey input[type=text]{display:block;width:100%;box-sizing:border-box;min-height:44px;font-size:16px;color:white;background:#111c2a}
.journey .ref-line{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;padding:8px 0}
.journey .ref-line code{color:#b7f5e1;user-select:all}
.journey button,.journey a{display:inline-block;min-height:44px;box-sizing:border-box;max-width:100%;padding:10px;margin:4px 5px 4px 0;border:1px solid #516783;background:#20314a;color:#e1efff;border-radius:9px;cursor:pointer}
.journey button:disabled{opacity:.65}
.journey p{margin:8px 0;color:#d6e5f9}
.journey :focus-visible{outline:2px solid #ffd799;outline-offset:2px}
@media(max-width:540px){.journey details{padding-inline:7px}.journey .ti,.journey .cam{padding:6px}.journey .duo span{font-size:.84rem}.journey summary .duo{gap:4px}}
@media(max-width:365px){.journey .duo,.journey summary .duo{grid-template-columns:1fr}}
`}</style>
  <h3>{trip.name}</h3>
  <div className="journey">
  <TripList auth={auth} trip={trip} canImport={false}/>
  {trip.quick?.stops.map(stop=><Overnight key={stop.key} stop={stop} row={row} save={save} disabled={busy||draft!==null}/>)}
  {msg&&<p role="status">{msg}</p>}
  <FlightComparison key={trip.id} trip={trip}/>
  <b>Ti’s Concur hotels · {trip.hotels.length} booked</b>
  <p>{trip.quick?.guest}</p>
  {trip.hotels.map(h=><details key={h.id}><summary>{h.name}<span>{date(h.checkIn)} to {date(h.checkOut)} · {h.approval}</span></summary>
   <Stay hotel={h} connected={connected}/></details>)}
  <details><summary>Shared note and booking details</summary>
  {draft===null?<><p className="pair-text">{row.note}</p><button type="button" onClick={()=>{M('');D(row.note)}}>Edit shared note</button></>:<>
  <label>Shared note<textarea maxLength={1800} value={draft} disabled={busy} onChange={e=>D(e.target.value)}/></label>
  {conflict&&<div role="alert">The note changed while you were editing. Here’s the latest version.<p className="pair-text">{conflict.note}</p><button type="button" onClick={()=>{R(conflict);C(null);D(conflict.note+'\n'+draft)}}>Combine and review</button></div>}
  <div className="ft-actions"><button type="button" disabled={busy||!!conflict||!draft.trim()} onClick={()=>save()}>Save shared note</button>
  <button type="button" disabled={busy} onClick={()=>{if(conflict)R(conflict);C(null);D(null);M('')}}>Cancel</button></div></>}
  </details>
  </div>
 </section>
}
