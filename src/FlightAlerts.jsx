import React,{useEffect,useState,useRef} from 'react';
import {lookupFlightAlerts} from './accountStorage.js';
import {airport,TRACKER_LINK,tripEnd} from './flightTrackerLogic.js';
import {tripAlerts} from './flightAlertLogic.js';
import FlightShare from './FlightShare.jsx';
const link=(href,label)=><a href={href} target="_blank" rel="noreferrer">{label} ↗</a>;
const statusLabels={green:'NORMAL',yellow:'REVIEW',red:'HIGH PRIORITY'};
const stamp=value=>value?new Date(value).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}):null;
function AlertCard({title,status,headline,children}){
 return <details className={'ft-alert ft-alert-'+status}><summary><span className="ft-alert-status"><span aria-hidden="true" className="ft-alert-dot"/>{statusLabels[status]}</span><strong>{title}</strong><span className="ft-alert-headline">{headline}</span><span className="ft-panel-chevron" aria-hidden="true"/></summary><div className="ft-alert-detail">{children}</div></details>;
}
export default function FlightAlerts({trip,now}){
 const [data,setData]=useState(null),[busy,setBusy]=useState(false),[attempt,setAttempt]=useState(0),[error,setError]=useState(false);
 const last=useRef(0),hasFlights=!!trip?.flights?.length,active=hasFlights&&tripEnd(trip)>now&&trip.status!=='Completed';
 useEffect(()=>{
  if(!active)return;
  let cancelled=false,timer;
  async function run(){
   if(cancelled)return;
   if(document.visibilityState!=='visible'){timer=setTimeout(run,60000);return}
   const wait=15000-(Date.now()-last.current);
   if(wait>0){timer=setTimeout(run,wait);return}
   last.current=Date.now();setBusy(true);
   try{const response=await lookupFlightAlerts();if(!cancelled){setData(response);setError(false)}}catch{if(!cancelled){setData(null);setError(true)}}finally{if(!cancelled){setBusy(false);timer=setTimeout(run,300000)}}
  }
  run();return()=>{cancelled=true;clearTimeout(timer)};
 },[active,attempt]);
 if(!trip)return null;
 if(!active)return <div className="ft-card ft-alert-overview"><h3>Trip alerts</h3><p className="ft-muted">{hasFlights?'This itinerary is complete or past. Current monitoring is off.':'Add flight details to match current airport and destination notices.'}</p><FlightShare trip={trip}/></div>;
 const {faa,advisory,intl,codes}=tripAlerts(trip,data,now);
 return <section className="ft-card ft-alert-overview" aria-label="Trip alerts"><div className="ft-card-heading"><div><h3>Trip alerts</h3><p className="ft-muted">{trip.name} · {codes.join(' · ')}</p></div><button type="button" disabled={busy||now-last.current<15000} onClick={()=>setAttempt(x=>x+1)}>{busy?'Checking sources…':'Refresh alerts'}</button></div>
 <FlightShare trip={trip}/>
 <div className="ft-alert-grid">
 <AlertCard title={faa.title} status={faa.status} headline={faa.headline}>
 <p>{faa.codes.length?'U.S. airports on this trip: '+faa.codes.join(', '):'The FAA airport feed does not cover the international airports on this trip.'}</p>
 {faa.rows.map((r,i)=><div className="ft-alert-row" key={r.airport+'-'+i}><b>{r.airport} · {r.kind}</b>{r.reason&&<p>{r.reason}</p>}{r.timing&&<small>{r.timing}</small>}</div>)}
 {faa.rows.length>0&&<p className="ft-muted">A notice may apply to only certain operators, aircraft or times. Confirm whether your flight is affected.</p>}
 {faa.checked&&<small>FAA feed updated {stamp(faa.checked)}</small>}
 <p className="ft-muted">Current listed airport events only, including reported ground stops, delays, closures and disruptions. No matching notice does not rule out outages, other restrictions or future delays.</p>{link('https://nasstatus.faa.gov/','Official FAA NAS status')}
 </AlertCard>
 <AlertCard title={advisory.title} status={advisory.status} headline={advisory.headline}>
 {advisory.rows.map(r=><div key={r.country} className="ft-alert-row"><b className={'ft-alert-text-'+r.status}>{r.country} · {r.levelText||'Not verified'}</b>{r.risk&&<p>{r.risk}</p>}{r.date&&<small>Issued {r.date}</small>}{r.snapshot&&<small>Last verified {r.verifiedOn}. Live advisory not confirmed; check the official page before travel.</small>}{r.url&&link(r.url,'Official country advisory')}</div>)}
 {advisory.checked&&<small>Source checked {stamp(advisory.checked)}</small>}
 <p className="ft-muted">State Department country advisories for destinations and connections. Dated references are labeled when a current source is unavailable. Regional risks may differ. These are not flight disruption notices or a forecast.</p>{link('https://travel.state.gov/en/international-travel/travel-advisories.html','Official travel advisories')}
 </AlertCard>
 <AlertCard title="Airline, aircraft & airspace" status="yellow" headline="Flight-specific confirmation needed">
 <p>Aircraft assignments, mechanical issues, cancellations, gate changes, airline IT outages, international airport disruption and overflight restrictions require confirmation for the actual service and operating date.</p>
 {trip.flights.filter(f=>Date.parse(f.arrival)>=now).map(f=><div key={f.id} className="ft-alert-row"><b>{f.number} · {f.from} → {f.to}</b>{link(TRACKER_LINK(f),'Flight status / history')}</div>)}
 {intl.length>0&&<p>International airports to check: {intl.map(c=>c+' ('+airport(c)?.name+')').join(', ')}.</p>}
 <p className="ft-muted">Live aircraft position does not establish aircraft condition. The airline is the source for flight-specific confirmation.</p>{link('https://www.faa.gov/air_traffic/publications/us_restrictions','FAA airspace restrictions and notices')}
 </AlertCard>
 </div>
 <p className="ft-muted" role="status">{error?'Source connection unavailable. Unverified items are yellow. ':busy?'Refreshing official sources. ':''}Current conditions, not a prediction of your departure date. Refreshes about every five minutes while this page is open. Green applies only to the stated source and scope.</p>
 </section>;
}

