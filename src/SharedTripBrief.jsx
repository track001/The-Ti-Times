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
function FlightComparison({trip}){
 const c=trip.comparison
 const [diff,toggle]=useState(false),[loading,setLoading]=useState(''),[error,setError]=useState('')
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
 return <section className="pair-compare" aria-label="Compare flights">
 <style>{`
 .pair-compare{margin:15px 0 24px;line-height:1.5;font-size:.93rem;color:#edf3ff;background:#101723;padding:clamp(9px,2vw,20px);border-radius:16px;overflow-wrap:anywhere}
 .pair-compare .pc-line{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin:13px 0 6px}
 .pair-compare .pc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
 .pair-compare .pc-grid>div{background:#301f2c;color:#ffd5de;border-radius:11px;padding:9px;min-width:0}
 .pair-compare .pc-grid>div+div{background:#152d42;color:#c0e4ff}
 .pair-compare .pc-name{font-size:.8rem;letter-spacing:.035em;font-weight:700;color:#ffa4b9}
 .pair-compare .pc-grid>div+div .pc-name{color:#89cfff}
 .pair-compare .pc-time{display:block;font-variant-numeric:tabular-nums}
 .pair-compare .pc-flag{font-size:.8rem;color:#acdfca}
 .pair-compare .pc-flag.changed{color:#ffda91;font-weight:650}
 .pair-compare button{min-height:44px;padding:8px;border-radius:10px;background:#202d43;color:#ecf4ff;border:1px solid #526179;cursor:pointer;max-width:100%}
 .pair-compare button:hover,.pair-compare button[aria-pressed=true]{background:#354967;box-shadow:0 0 12px #92b2ff25}
 .pair-compare .pc-grid button small{display:block;color:#c4d3ea;margin-top:4px}
 .pair-compare .pc-title{font-weight:700;font-size:1rem}
 .pair-compare .pc-sub{color:#bdcbe0;font-size:.85rem}
 @media(max-width:480px){.pair-compare{font-size:.82rem}.pair-compare .pc-grid>div{padding:7px}.pair-compare .pc-grid button{font-size:.8rem}}
 `}</style>
 <div className="pc-sub">{c.heading}</div>
 <div className="pc-line"><strong className="pc-title">Compare itineraries</strong><button type="button" aria-pressed={diff} onClick={()=>toggle(!diff)}>{diff?'Show all flights':'Different schedules only'}</button></div>
 <div>{c.alert}</div>
 {c.rows.filter(r=>!diff||r.diff).map(r=><section key={r.label} aria-label={r.label}>
 <div className="pc-line"><b>{r.label}</b><span className={'pc-flag'+(r.diff?' changed':'')}>{r.flag}</span></div>
 <div className="pc-grid">{r.cells.map((lines,i)=><div key={i}>
 <div className="pc-name">{i?'Cameron':'Ti'}</div>
 {lines.map((line,k)=><span className="pc-time" key={k}>{k===0?<b>{line}</b>:lines.length===5&&(k===1||k===2)?<>{k===1?'Departs':'Arrives'} {line}</>:line}</span>)}
 </div>)}</div></section>)}
 <p>{c.warning}</p>
 <div className="pc-line"><b>Booking documents</b><span className="pc-sub">Private PDF downloads</span></div>
 <div className="pc-grid">{c.sources.map(([id,label,detail])=><button key={id} type="button" disabled={!!loading} onClick={()=>download(id)}>{loading===id?'Loading…':label}<small>{detail}</small></button>)}</div>
 {error&&<p role="alert">{error}</p>}
 </section>
}
export default function SharedTripBrief(){
 const [row,R]=useState(null),[draft,D]=useState(null),[busy,B]=useState(false),[msg,M]=useState(''),[conflict,C]=useState(null)
 const generation=useRef(0)
 const auth=React.useSyncExternalStore(subscribeAccount,getAccountSnapshot)
 const connected=auth.googleConnected
 const [stays,showStays]=useState(false)
 const hotelList=useRef(null)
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
 async function save(){
  if(busy||conflict||!draft?.trim())return
  B(true);M('')
  try{
   const next=await call({new_note:draft.trim(),expected_revision:row.revision})
   if(!next?.trip)throw Error()
   if(next.conflict){C(next);return}
   R(next);D(null);M('Note saved for both of you.')
  }catch{M('Could not save. Your draft is still here. Please retry.')}
  finally{B(false)}
 }
 return <section className="ft-card ft-pair-brief" aria-label="Shared trip">
  <style>{`.ft-pair-brief{overflow-wrap:anywhere;margin-block:14px}.ft-pair-brief .pair-text{white-space:pre-wrap;line-height:1.55}.ft-pair-brief textarea{width:100%;min-height:8em;display:block;box-sizing:border-box;margin:10px 0}.ft-pair-brief summary{cursor:pointer;color:var(--ft-accent);padding:10px 0}.ft-pair-brief summary:hover{text-decoration:underline}.ft-pair-brief .pair-rows{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr))}.ft-pair-brief article{padding:12px;border-radius:12px;border:1px solid #b7cdee33;background:#10162380}.ft-pair-brief .stay-draft{margin-top:12px;display:grid;gap:8px;font-size:.86rem}.ft-pair-brief .stay-draft input[type=checkbox]{width:auto;min-height:0}.ft-pair-brief button{white-space:normal;overflow-wrap:anywhere}.ft-pair-brief article small,.ft-pair-brief article span{display:block;line-height:1.55;margin-top:5px}`}</style>
  <small className="ft-muted">Shared trip · Both of you can edit this note</small>
  <h3>{trip.name}</h3><FlightComparison key={trip.id} trip={trip}/>
  {draft===null?<><p className="pair-text">{row.note}</p><button type="button" onClick={()=>{M('');D(row.note)}}>Edit shared note</button></>:<>
  <label>Shared note<textarea maxLength={1800} value={draft} disabled={busy} onChange={e=>D(e.target.value)}/></label>
  {conflict&&<div role="alert">The note changed while you were editing. Here’s the latest version.<p className="pair-text">{conflict.note}</p><button type="button" onClick={()=>{R(conflict);C(null);D(conflict.note+'\n'+draft)}}>Combine and review</button></div>}
  <div className="ft-actions"><button type="button" disabled={busy||!!conflict||!draft.trim()} onClick={save}>Save shared note</button>
  <button type="button" disabled={busy} onClick={()=>{if(conflict)R(conflict);C(null);D(null);M('')}}>Cancel</button></div></>}
  {msg&&<p role="status">{msg}</p>}
  {connected&&trip.hotels.length>0&&<p>Planning your stays? <button type="button" onClick={()=>{showStays(true);hotelList.current?.scrollIntoView({block:'start'})}}>Add hotel stays to Google Calendar</button></p>}
  <details ref={hotelList} open={stays} onToggle={e=>showStays(e.currentTarget.open)}>
   <summary>{trip.hotels.length} hotels · Reservations and calendar</summary>
   <p>{connected?'Review one event per stay, from check-in to checkout. Check the Google account, calendar, and privacy before you save. Nothing is added automatically.':'Connect Google services in My Desk to prepare a calendar event for each stay.'}</p>
   <div className="pair-rows">{trip.hotels.map(h=><Stay key={h.id} hotel={h} connected={connected}/>)}</div>
  </details>
  <details><summary>{trip.flights.length} flights · View shared itinerary</summary>
   <p>{trip.summary}</p><h4>Flights · Local times at each airport</h4>
   <div className="pair-rows">{trip.flights.map(f=><article key={f.number+f.departure}><strong>{f.number} · {f.from} to {f.to}</strong><span>{f.from} · {localTime(f.departure,f.from)}</span><span>{f.to} · {localTime(f.arrival,f.to)}</span><small>{f.details}</small></article>)}</div>

  </details>
 </section>
}