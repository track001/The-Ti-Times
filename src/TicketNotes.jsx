import React,{useState} from 'react';
import {FARE_TYPES,normalizeTicket,suggestedTicket} from './ticketNotes.js';
export default function TicketNotes({flight,onSave,busy=false}){
 const actual=normalizeTicket(flight.ticket),suggested=suggestedTicket(flight,actual.fare);
 const [open,setOpen]=useState(false),[draft,setDraft]=useState(actual),[msg,setMsg]=useState('');
 const prompt=suggestedTicket(flight,draft.fare);
 const edit=()=>{setDraft(actual);setOpen(true);setMsg('')};
 async function save(e){e.preventDefault();setMsg('Saving…');const ok=await onSave(normalizeTicket(draft));if(ok===false){setMsg('Not saved. Please retry.');return}setOpen(false);setMsg('Saved.')}
 return <div className="ticket-notes">
  <div className="ticket-note-head"><span className="ticket-fare">{actual.fare==='Not confirmed'?'Ticket type not confirmed':actual.fare}</span><button type="button" className="ticket-edit" onClick={open?()=>setOpen(false):edit}>{open?'Cancel':'Edit bags & ticket'}</button></div>
  {!open&&<><p>{actual.bags||suggested.bags}</p>{actual.requirements&&<small>{actual.requirements}</small>}<small className="ft-muted">{actual.confirmed?'Confirmed by you':actual.bags?'Your note · not confirmed':'Airline guidance · check ticket'}{!actual.bags&&suggested.source&&<> · <a href={suggested.source} target="_blank" rel="noopener noreferrer">Policy</a></>}</small></>}
  {open&&<form className="ticket-note-form" onSubmit={save}><label>Ticket type<select value={draft.fare} onChange={e=>setDraft(d=>({...d,fare:e.target.value,confirmed:false}))}>{FARE_TYPES.map(f=><option key={f}>{f}</option>)}</select></label><label>Included bags<textarea rows={2} maxLength={240} value={draft.bags} placeholder={prompt.bags} onChange={e=>setDraft(d=>({...d,bags:e.target.value,confirmed:false}))}/></label><label>Special requirements<textarea rows={2} maxLength={240} value={draft.requirements} placeholder={prompt.requirements} onChange={e=>setDraft(d=>({...d,requirements:e.target.value,confirmed:false}))}/></label><div className="ft-actions"><button type="button" onClick={()=>setDraft(d=>({...d,bags:prompt.bags,requirements:prompt.requirements,confirmed:false}))}>Use airline suggestion</button>{prompt.source&&<a href={prompt.source} target="_blank" rel="noopener noreferrer">Airline baggage policy</a>}</div><label className="ticket-confirm"><input type="checkbox" checked={draft.confirmed} disabled={!draft.bags.trim()} onChange={e=>setDraft(d=>({...d,confirmed:e.target.checked}))}/>Verified against my ticket</label><button disabled={busy}>Save ticket notes</button></form>}
  {msg&&<small role="status">{msg}</small>}
 </div>
}
