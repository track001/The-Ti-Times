import React,{useEffect,useRef,useState} from 'react'
import {pairRows} from './accountStorage.js'
import {localTime} from './flightTrackerLogic.js'

const call=(body={})=>pairRows('rpc/newspaper_trip_brief','','POST',body)
const date=value=>new Date(value+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
export default function SharedTripBrief(){
 const [row,R]=useState(null),[draft,D]=useState(null),[busy,B]=useState(false),[msg,M]=useState(''),[conflict,C]=useState(null)
 const generation=useRef(0)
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
  <style>{`.ft-pair-brief{overflow-wrap:anywhere;margin-block:14px}.ft-pair-brief .pair-text{white-space:pre-wrap;line-height:1.55}.ft-pair-brief textarea{width:100%;min-height:8em;display:block;box-sizing:border-box;margin:10px 0}.ft-pair-brief summary{cursor:pointer;color:var(--ft-accent);padding:10px 0}.ft-pair-brief summary:hover{text-decoration:underline}.ft-pair-brief .pair-rows{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr))}.ft-pair-brief article{padding:12px;border-radius:12px;border:1px solid #b7cdee33;background:#10162380}.ft-pair-brief article small,.ft-pair-brief article span{display:block;line-height:1.55;margin-top:5px}`}</style>
  <small className="ft-muted">Shared trip · Both of you can edit this note</small>
  <h3>{trip.name}</h3>
  {draft===null?<><p className="pair-text">{row.note}</p><button type="button" onClick={()=>{M('');D(row.note)}}>Edit shared note</button></>:<>
  <label>Shared note<textarea maxLength={1800} value={draft} disabled={busy} onChange={e=>D(e.target.value)}/></label>
  {conflict&&<div role="alert">The note changed while you were editing. Here’s the latest version.<p className="pair-text">{conflict.note}</p><button type="button" onClick={()=>{R(conflict);C(null);D(conflict.note+'\n'+draft)}}>Combine and review</button></div>}
  <div className="ft-actions"><button type="button" disabled={busy||!!conflict||!draft.trim()} onClick={save}>Save shared note</button>
  <button type="button" disabled={busy} onClick={()=>{if(conflict)R(conflict);C(null);D(null);M('')}}>Cancel</button></div></>}
  {msg&&<p role="status">{msg}</p>}
  <details><summary>{trip.flights.length} flights and {trip.hotels.length} hotels · View shared itinerary</summary>
   <p>{trip.summary}</p><h4>Flights · Local times at each airport</h4>
   <div className="pair-rows">{trip.flights.map(f=><article key={f.number+f.departure}><strong>{f.number} · {f.from} to {f.to}</strong><span>{f.from} · {localTime(f.departure,f.from)}</span><span>{f.to} · {localTime(f.arrival,f.to)}</span><small>{f.details}</small></article>)}</div>
   <h4>Hotels</h4><div className="pair-rows">{trip.hotels.map(h=><article key={h.id}><strong>{h.name}</strong><span>{date(h.checkIn)} to {date(h.checkOut)}</span><span>{h.address}</span><span>{h.price}</span><small>{h.notes}</small></article>)}</div>
  </details>
 </section>
}