import React,{useState} from 'react';
import {accountStorage,getAccountSnapshot,subscribeAccount} from './accountStorage.js';
import {normalizeTrip,tripLabel} from './tripDates.js';
import './tripDates.css';
const KEY='ti-relationship-trip-dates-v1';
const empty=()=>({id:null,location:'',depart:'',returnDate:''});
function read(){try{const rows=JSON.parse(accountStorage.getItem(KEY)||'[]');return Array.isArray(rows)?rows.slice(0,30).flatMap(row=>{try{return row.id? [normalizeTrip(row)]:[]}catch{return []}}):[]}catch{return []}}
function TripList(){
 const [rows,R]=useState(read),[draft,D]=useState(empty),[busy,B]=useState(false),[notice,N]=useState('');
 let duration='';try{if(draft.depart&&draft.returnDate)duration=tripLabel(draft)}catch(e){duration=e.message}
 function field(name,value){D(d=>({...d,[name]:value}));N('')}
 async function persist(next,message){B(true);try{if(!await accountStorage.setItem(KEY,JSON.stringify(next)))throw Error('Could not save. Your current entry is unchanged.');R(next);N(message);D(empty())}catch(e){N(e.message)}finally{B(false)}}
 async function save(e){e.preventDefault();if(busy)return;try{const row=normalizeTrip({...draft,id:draft.id||crypto.randomUUID()});if(!draft.id&&rows.length>=30)throw Error('Save up to 30 trips.');await persist([...rows.filter(r=>r.id!==row.id),row].sort((a,b)=>a.depart.localeCompare(b.depart)),'Trip saved to your private account.')}catch(e){N(e.message)}}
 return <section className="panel trip-dates" aria-label="Trip dates and duration">
 <h3>Trip dates and duration</h3><p className="muted">Plan a trip by location and dates. These entries are private to your signed-in newspaper account; they do not change shared itineraries.</p>
 <form onSubmit={save}>
 <label>Trip location<input required maxLength={120} value={draft.location} onChange={e=>field('location',e.target.value)} placeholder="City or destination" disabled={busy}/></label>
 <div className="trip-date-grid"><label>Departure date<input required type="date" value={draft.depart} onChange={e=>field('depart',e.target.value)} disabled={busy}/></label><label>Return date<input required type="date" min={draft.depart||undefined} value={draft.returnDate} onChange={e=>field('returnDate',e.target.value)} disabled={busy}/></label></div>
 {duration&&<p role="status">{duration}</p>}<div className="trip-date-actions"><button disabled={busy} type="submit">{busy?'Saving…':draft.id?'Save changes':'Add trip'}</button>{draft.id&&<button type="button" disabled={busy} onClick={()=>{D(empty());N('')}}>Cancel edit</button>}</div>
 </form><p className="muted">Calendar days include departure and return. Nights are the date difference, regardless of time zones.</p>
 {notice&&<p role="status">{notice}</p>}
 <div className="trip-date-list">{rows.map(row=><article key={row.id}><strong>{row.location}</strong><span>{row.depart} to {row.returnDate}</span><span>{tripLabel(row)}</span><div className="trip-date-actions"><button type="button" disabled={busy} onClick={()=>{D(row);N('Editing '+row.location)}}>Edit trip</button><button type="button" disabled={busy} onClick={()=>{if(window.confirm('Remove this private trip entry?'))persist(rows.filter(r=>r.id!==row.id),'Trip removed.')}}>Remove trip</button></div></article>)}</div>
 </section>
}
export default function TripDates(){const auth=React.useSyncExternalStore(subscribeAccount,getAccountSnapshot);if(auth.state!=='signed-in'||!auth.user?.id||auth.diningOnly)return null;return <TripList key={auth.user.id}/>}
