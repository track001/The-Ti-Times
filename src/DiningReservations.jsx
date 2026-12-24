import GoogleMark from './GoogleMark.jsx';
import React,{useState,useSyncExternalStore,useRef,useEffect} from 'react';
import {subscribeAccount,getAccountSnapshot,signIn,googleAccessToken,clearGoogleAccess} from './accountStorage.js';
import {diningDate} from './diningPicks.js';
import {reservationInfo,restaurantQueries,matchingDiningEvent,mergeDiningMatches,diningSearchWindow,diningEventLabel,reservationCalendarURL} from './diningBookingLogic.js';

async function calendarGet(path,params,signal) {
  const token=await googleAccessToken();
  if(signal.aborted)throw new Error('Cancelled');
  const r=await fetch('https://www.googleapis.com/calendar/v3/'+path+'?'+new URLSearchParams(params),{redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.any([signal,AbortSignal.timeout(12000)]),headers:{Authorization:'Bearer '+token}});
  if(r.status===401)clearGoogleAccess(token);
  if(!r.ok)throw new Error(r.status===401||r.status===403?'Reconnect Google services or check calendar permissions.':'Calendar lookup could not finish.');
  return r.json();
}
async function calendarPages(path,params,signal) {
  let items=[],pageToken='';
  for(let n=0;n<10;n++){
    const d=await calendarGet(path,{...params,...(pageToken?{pageToken}:{})},signal);
    items.push(...(d.items||[]));
    pageToken=d.nextPageToken;
    if(!pageToken)return {items,complete:true};
  }
  return {items,complete:false};
}
const calendarName=c=>c.summaryOverride||c.summary||'Calendar';
const roles=new Set(['owner','writer','writerWithoutPrivateAccess','reader']);
export function useDiningCalendar(picks) {
  const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot);
  const [calendars,setCalendars]=useState([]),[selected,setSelected]=useState([]),[results,setResults]=useState({}),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[checked,setChecked]=useState(false);
  const controller=useRef(null);
  useEffect(()=>{controller.current?.abort();setCalendars([]);setSelected([]);setResults({});setChecked(false);setBusy(false);setStatus('');return()=>controller.current?.abort()},[auth.user?.id,auth.googleConnected]);
  const reset=()=>{setResults({});setChecked(false);setStatus('')};
  function run(fn) {
    controller.current?.abort();const ctl=new AbortController();controller.current=ctl;setBusy(true);setStatus('');
    Promise.resolve().then(()=>fn(ctl.signal)).catch(e=>{if(!ctl.signal.aborted)setStatus(e.message||'Calendar lookup failed.')}).finally(()=>{if(!ctl.signal.aborted)setBusy(false)});
  }
  const load=()=>run(async signal=>{
    const data=await calendarPages('users/me/calendarList',{minAccessRole:'reader',maxResults:'250',fields:'nextPageToken,items(id,summary,summaryOverride,primary,accessRole,hidden)'},signal);
    if(signal.aborted)return;
    const available=data.items.filter(c=>roles.has(c.accessRole)&&!c.hidden);
    setCalendars(available);setSelected(available.filter(c=>c.primary||calendarName(c).trim().toLowerCase()==='camendar').slice(0,6).map(c=>c.id));
    reset();if(!data.complete)setStatus('Calendar list is incomplete; only loaded calendars can be selected.');
    if(!available.length)setStatus('No readable calendars found. Connect or share a calendar in Google Calendar first.');
  });
  const toggle=id=>{setSelected(old=>old.includes(id)?old.filter(x=>x!==id):old.length<6?[...old,id]:old);reset()};
  const check=()=>run(async signal=>{
    reset();
    const out={};const range=diningSearchWindow();
    const chosen=calendars.filter(c=>selected.includes(c.id));
    for(const pick of picks){
      let matches=[],complete=true;
      for(const cal of chosen){
        for(const q of restaurantQueries(pick)){
          if(signal.aborted)return;
          try {
            const data=await calendarPages('calendars/'+encodeURIComponent(cal.id)+'/events',{...range,q,singleEvents:'true',showDeleted:'false',maxResults:'100',fields:'nextPageToken,items(id,iCalUID,status,visibility,summary,location,description,start(date,dateTime))'},signal);
            complete=complete&&data.complete;
            matches.push(...data.items.map(event=>matchingDiningEvent(pick,event,calendarName(cal))).filter(Boolean));
          } catch(e) {
            if(signal.aborted)return;
            if(!getAccountSnapshot().googleConnected)throw new Error('Calendar connection expired. Reconnect Google services.');
            complete=false;
          }
        }
      }
      out[pick.name]={matches:mergeDiningMatches(matches),complete};
    }
    if(signal.aborted)return;
    setResults(out);setChecked(true);
    if(Object.values(out).some(x=>!x.complete))setStatus('Some calendar searches could not finish. A missing match is not proof that dinner is unbooked.');
  });
  return {auth,calendars,selected,results,status,busy,checked,load,toggle,check};
}

export function DiningCalendarControls({calendar}) {
  const {auth,calendars,selected,status,busy,checked,load,toggle,check}=calendar;
  return <details className="dining-calendar">
    <summary>Check shared calendars {checked?'· Checked for upcoming reservations':''}</summary>
    <div className="dining-calendar-content">
      <p>Look for these restaurants in the next 90 days on your own or shared calendars. Private events and unrelated details are not shown.</p>
      {!auth.googleConnected?<button type="button" onClick={()=>signIn(true,{returnToTab:true})}><GoogleMark/>Connect Google Calendar</button>:<>
        <button type="button" disabled={busy} onClick={load}>{calendars.length?'Refresh calendar list':'Choose calendars'}</button>
        {calendars.length>0&&<>
          <div className="dining-calendar-options" aria-label="Calendars to check">{calendars.map(c=><label key={c.id}><input type="checkbox" checked={selected.includes(c.id)} disabled={busy||(!selected.includes(c.id)&&selected.length>=6)} onChange={()=>toggle(c.id)}/><span>{calendarName(c)}{c.primary?' (primary)':''}</span></label>)}</div>
          <p className="dining-helper">Choose the calendar you both share (up to six). A booking on a calendar you cannot read will not appear.</p>
          <button type="button" disabled={busy||!selected.length} onClick={check}>{busy?'Checking…':checked?'Recheck reservations':'Check weekly picks'}</button>
        </>}
      </>}
      {status&&<p role="status" className="dining-helper">{status}</p>}
      {checked&&<p role="status" className="dining-helper">Look for notices on the cards below. Calendar matches are possible plans, not proof of a restaurant reservation.</p>}
    </div>
  </details>;
}
export function BookingPreview({result}) {
  if(!result)return null;
  if(result.matches.length)return <span className="dining-booking-badge">Possible existing booking</span>;
  return <span className="dining-booking-badge dining-booking-muted">{result.complete?'No calendar match':'Check incomplete'}</span>;
}
export function DiningReservation({pick,result,checked}) {
  const info=reservationInfo(pick);
  const [date,setDate]=useState(()=>diningDate()),[time,setTime]=useState(''),[duration,setDuration]=useState('120'),[party,setParty]=useState('2'),[confirmed,setConfirmed]=useState(false),[override,setOverride]=useState(false);
  const hasMatch=!!result?.matches?.length;
  useEffect(()=>setOverride(false),[result]);
  if(!info)return null;
  const url=reservationCalendarURL(pick,{date,time,duration,party,confirmed});
  return <div className="dining-reservation">
    <h4>Reservations</h4>
    {hasMatch&&<div className="dining-booking-alert" role="status"><strong>Check before booking again</strong>
      {result.matches.map(m=><p key={m.key}>{diningEventLabel(m.start)} · {m.calendarName}{m.explicit?' · reservation entry':''}</p>)}
      <p>A matching calendar event may already represent a plan. Confirm with each other and the restaurant before making another reservation.</p>
      <label><input type="checkbox" checked={override} onChange={e=>setOverride(e.target.checked)}/> I checked the existing plan and still need to book.</label>
    </div>}
    {!hasMatch&&<p className="dining-helper">{checked?(result?.complete?'No matching event found in the calendars checked.':'Calendar check incomplete.'):'Check shared calendars above before booking to reduce duplicate plans.'}</p>}
    {(!hasMatch||override)?<div className="dining-booking-links">
      <a className="dining-reserve-link" href={info.online?info.url:'tel:+'+'1'+info.phone} target={info.online?'_blank':undefined} rel="noreferrer">{info.online?'Make a reservation':'Call to request a reservation'}</a>
      {!info.online&&<a href={info.url} target="_blank" rel="noreferrer">Restaurant contact</a>}
    </div>:<p className="dining-helper">Reservation links are available after you acknowledge the existing plan.</p>}
    <details className="dining-calendar-form">
      <summary>Add to Google Calendar</summary>
      <p className="dining-helper">After the restaurant confirms your booking, enter the actual date and time. Choose your shared calendar in Google and save the event.</p>
      <div className="dining-form-grid">
        <label>Date<input type="date" min={diningDate()} value={date} onChange={e=>{setDate(e.target.value);setConfirmed(false)}}/></label>
        <label>Time (Mountain)<input type="time" value={time} onChange={e=>{setTime(e.target.value);setConfirmed(false)}}/></label>
        <label>Party size<input type="number" min="1" max="20" value={party} onChange={e=>{setParty(e.target.value);setConfirmed(false)}}/></label>
        <label>Duration<select value={duration} onChange={e=>setDuration(e.target.value)}>{[[60,'1 hour'],[90,'1.5 hours'],[120,'2 hours'],[150,'2.5 hours'],[180,'3 hours']].map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
      </div>
      <label className="dining-confirm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> The restaurant confirmed this reservation.</label>
      {url&&(!hasMatch||override)?<a className="dining-reserve-link" href={url} target="_blank" rel="noreferrer">Open Google Calendar</a>:<button type="button" disabled>Open Google Calendar</button>}
    </details>
  </div>;
}
