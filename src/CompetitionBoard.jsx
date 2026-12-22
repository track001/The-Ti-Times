import {competitionCountdown} from './sharedCompetitions.js';
import React from 'react';
import SharedCompetitions from './SharedCompetitions.jsx';
import initialData from '../public/data/climbing-competitions.json';
import {FIELD_STATUS,EVENT_STATUS,localCompetitionDay,upcomingCompetitions,eventDateLabel,fieldStatus,fieldValue,registrationLink,safeCompetitionLink,competitionBookmark} from './climbingCompetitions.js';
import './competitionBoard.css';

function Evidence({field}){
 const status=fieldStatus(field);
 return <span className={'comp-evidence comp-'+status} title={FIELD_STATUS[status]}>{status==='confirmed'?'Confirmed':status==='estimated'?'Estimate':'Unverified'}</span>
}
function FactGroup({title,fields,sources=[]}){
 if(!fields?.length)return null;
 return <section className="comp-fact-group"><h4>{title}</h4><dl>{fields.map((field,i)=><div key={field.label+'-'+i} className="comp-fact"><dt>{field.label}</dt><dd><div>{fieldValue(field)} <Evidence field={field}/></div>{field.note&&<small>{field.note}</small>}{field.sources?.length>0&&<small className="comp-fact-sources">{field.sources.map(id=>{const s=sources.find(x=>x.id===id);return s&&safeCompetitionLink(s.url)?<a key={id} href={safeCompetitionLink(s.url)} target="_blank" rel="noreferrer">{id==='registration'?'Booking':id==='organizer'?'Organizer':s.label}</a>:null})}</small>}</dd></div>)}</dl></section>
}
function CompetitionCard({event,saved,toggle}){
 const id='competition:'+event.id,bookmark=competitionBookmark(event),url=registrationLink(event),status=Object.hasOwn(EVENT_STATUS,event.status)?event.status:'reported';
 const checkins=(event.schedule||[]).filter(f=>/check.in|checkin/i.test(f.label));
 return <div className="comp-card comp-embedded">
  <div className="comp-card-heading">
   <div><p className="comp-location">{event.discipline}{event.dateStatus!=='confirmed'&&<span className="comp-evidence comp-estimated">Verify date</span>}</p></div>
   <div className="comp-card-actions"><span className={'comp-event-status comp-event-'+status}>{EVENT_STATUS[status]}</span>{toggle&&<button type="button" className="comp-star" onClick={()=>toggle(id,bookmark)} aria-pressed={!!saved[id]} aria-label={(saved[id]?'Remove saved competition: ':'Save competition: ')+event.title}>{saved[id]?'★':'☆'}</button>}</div>
  </div>
  {event.overview&&<p className="comp-overview">{event.overview}</p>}
  <div className="comp-summary">
   {(event.fees||[]).length>0?<div className="comp-quick-facts">{event.fees.map((fee,i)=><div key={fee.label+'-'+i}><small>{fee.label}</small><strong>{fieldValue(fee)}</strong>{fieldStatus(fee)!=='confirmed'&&<Evidence field={fee}/>}</div>)}</div>:<p className="muted">Ticket pricing not verified.</p>}
   {checkins.length>0&&<div className="comp-checkin">{checkins.map((f,i)=><span key={f.label+'-'+i}><b>{f.label}</b> {fieldValue(f)}{fieldStatus(f)!=='confirmed'&&<Evidence field={f}/>}</span>)}</div>}
  </div>
  <div className="comp-links">{url&&status!=='cancelled'&&<a className="comp-register" href={url} target="_blank" rel="noreferrer">Registration & tickets</a>}<small>{event.registration?.value||'Registration not verified'}{event.checked&&' · Checked '+event.checked}</small></div>
  <details className="comp-details"><summary>Schedule, divisions &amp; event details</summary>
   {event.address&&<p className="comp-address">{event.address}</p>}
   <div className="comp-detail-grid">
    <FactGroup title="Schedule (local time)" fields={event.schedule} sources={event.sources}/>
    <div><FactGroup title="Competition divisions" fields={event.divisions} sources={event.sources}/><FactGroup title="Ticket prices" fields={event.fees} sources={event.sources}/></div>
   </div>
   <FactGroup title="Additional information" fields={event.details} sources={event.sources}/>
   {event.notes&&<p className="muted">{event.notes}</p>}{event.registration?.note&&<p className="muted">{event.registration.note}</p>}
   <div className="comp-source-list"><h4>Sources</h4>{(event.sources||[]).map(source=>safeCompetitionLink(source.url)?<a key={source.id} href={safeCompetitionLink(source.url)} target="_blank" rel="noreferrer">{source.label}</a>:null)}</div>
  </details>
 </div>
}
export default function CompetitionBoard({saved={},toggle,additional=[],renderAdditional}){
 const [data,setData]=React.useState(initialData),[date,setDate]=React.useState(()=>localCompetitionDay()),[fallback,setFallback]=React.useState(false);
 React.useEffect(()=>{let alive=true;const refresh=()=>{setDate(localCompetitionDay());fetch('https://track001.github.io/The-Solafliy-Times/data/climbing-competitions.json',{cache:'no-store',signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(next=>{if(!Array.isArray(next?.events))throw Error();if(alive){setData(next);setFallback(false)}}).catch(()=>{if(alive)setFallback(true)})};refresh();const t=setInterval(refresh,300000);const visible=()=>{if(document.visibilityState==='visible')refresh()};document.addEventListener('visibilitychange',visible);return()=>{alive=false;clearInterval(t);document.removeEventListener('visibilitychange',visible)}},[]);
 const events=upcomingCompetitions(data,'0000-01-01');
 return <SharedCompetitions reviewed={[...events.map(event=>({id:event.id,title:event.title,venue:event.venue,location:event.location,date:event.date,endDate:event.endDate,dateHint:event.dateHint,registration:registrationLink(event),original:{event,reviewed:true}})),...additional.map(item=>({...item,original:{event:item.original,reviewed:false}}))]} renderReviewed={item=>item.reviewed?<CompetitionCard event={item.event} saved={saved} toggle={toggle}/>:renderAdditional?.(item.event)} fallback={fallback}/>;
}
