import {uniqueHotelRows,isPastFlight} from './tripFinderLogic.js';
import {travelerName,travelerMatches,FlightBrands} from './travelIdentity.jsx';
import GoogleMark from './GoogleMark.jsx';
import FlightShare from './FlightShare.jsx'
import React,{useEffect,useRef,useState} from 'react'
import {checkLegStatus,googleAccessToken,signIn,pairRows,getAccountSnapshot,subscribeAccount} from './accountStorage.js'
import {localTime,localDate,airport} from './flightTrackerLogic.js'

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
async function importPlan(plan,owner,signal,progress){
 const valid=()=>!signal.aborted&&getAccountSnapshot().state==='signed-in'&&getAccountSnapshot().user?.id===owner
 const token=await googleAccessToken()
 async function api(path,body){
  if(!valid())throw Error('Stopped')
  const response=await fetch('https://tasks.googleapis.com/tasks/v1/'+path,{
   method:body?'POST':'GET',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',
   signal:AbortSignal.any([signal,AbortSignal.timeout(20000)]),
   headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   body:body?JSON.stringify(body):undefined
  })
  if(!response.ok)throw Error([401,403].includes(response.status)?'Connect':'Retry')
  return response.json()
 }
 async function all(path){
  let page='',rows=[]
  do{
   const data=await api(path+(page?'&pageToken='+encodeURIComponent(page):''))
   rows.push(...(data.items||[]))
   page=data.nextPageToken
  }while(page)
  return rows
 }
 const lists=await all('users/@me/lists?maxResults=100')
 const list=lists.find(x=>x.title===plan.title)||await api('users/@me/lists',{title:plan.title})
 if(!list.id)throw Error('Retry')
 const path='lists/'+encodeURIComponent(list.id)+'/tasks'
 const existing=await all(path+'?maxResults=100&showCompleted=true&showHidden=true')
 let added=0,skipped=0
 for(const t of [...plan.tasks].reverse()){
  if(existing.some(x=>x.title===t.title||x.notes?.includes('['+t.id+']'))){skipped++;continue}
  await api(path,{title:t.title,due:t.due+'T00:00:00.000Z',notes:[t.notes,'',...t.urls,'','['+t.id+']'].join('\n')})
  added++;progress(added+skipped)
 }
 return added+' added, '+skipped+' already on the list.'
}
function TaskPlan({auth,plan}){
 const [message,M]=useState(''),[busy,B]=useState(false),[reconnect,R]=useState(false)
 const pending=useRef(null)
 useEffect(()=>{
  const stop=()=>pending.current?.abort()
  window.addEventListener('paper-lock',stop)
  return()=>{stop();window.removeEventListener('paper-lock',stop)}
 },[])
 if(!plan?.tasks?.length||!auth.user)return null
 async function add(){
  if(pending.current)return
  const controller=new AbortController(),owner=auth.user.id
  pending.current=controller;B(true);M('Checking existing Google Tasks…')
  const run=()=>importPlan(plan,owner,controller.signal,count=>M(count+' of '+plan.tasks.length+' checked'))
  try{
   const result=navigator.locks?await navigator.locks.request('travel-tasks-'+owner,{signal:controller.signal},run):await run()
   if(!controller.signal.aborted)M(result)
  }catch(err){
   const connect=err.message==='Connect'
   R(connect);M(connect?'Reconnect Google Tasks, then try again.':'Import stopped. Retry to add only missing tasks.')
  }finally{pending.current=null;B(false)}
 }
 return <div>
 <p>{plan.title} · Suggested due dates. Review the list, then import it to {auth.user.email}. Existing tasks keep their dates and completion status.</p>
 <div className="ft-actions">{auth.googleConnected&&!reconnect?
 <button type="button" disabled={busy} onClick={add}>{busy?'Importing…':'Import '+plan.tasks.length+' tasks'}</button>:
 <button type="button" onClick={()=>signIn(true,{returnToTab:true,travelDocs:false})}><GoogleMark/>Connect Google to import</button>}
 <a href="https://tasks.google.com/" rel="noopener noreferrer" target="_blank">Open Google Tasks</a></div>
 <p role="status">{message}</p>
 </div>
}
function ActionLists({q,auth,owner}){
 const [person,setPerson]=useState(owner)
 const plan=person==='Ti'?q.tiPlan:q.plan
 if(!plan||!q.tiPlan||!q.plan)return null
 return <details className="prep"><summary>Before departure · {owner==='Ti'?q.tiPlan.tasks.length:q.plan.tasks.length} actions for {owner} <small>Google Tasks</small></summary>
 <div className="switches">{['Ti','Cameron'].map(p=><button key={p} type="button" aria-pressed={person===p} onClick={()=>setPerson(p)}>{p} · {(p==='Ti'?q.tiPlan:q.plan).tasks.length}</button>)}</div>
 {person===owner?<TaskPlan key={plan.id} plan={plan} auth={auth}/>:<p>{person} can import this list in their own newspaper. Google Tasks completion stays private.</p>}
 {plan.tasks.map(t=><details key={t.id}><summary><time dateTime={t.due}>{date(t.due)}</time> · {t.title}</summary><p>{t.notes}</p>
 {t.urls.map(u=>/^https:\/\//.test(u)?<a href={u} target="_blank" rel="noreferrer" key={u}>{new URL(u).hostname} </a>:null)}</details>)}
 </details>
}
const clean=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/([a-z])0+(\d)/g,'$1$2').replace(/[^a-z0-9]+/g,' ').trim()
function day(d){
 return d?new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}):''
}
function clock(value,code){
 return new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone:airport(code)?.tz||'UTC'}).format(new Date(value))
}
export function LegStatus({f,start}){
 const [data,set]=useState(null),[attempt,retry]=useState(0)
 const code=f.number.replace(/\s/g,'').toUpperCase(),carrier=code.slice(0,2),num=code.slice(2)
 const href=carrier==='AS'?'https://www.alaskaair.com/status/'+num+'/'+start:carrier==='UA'?'https://www.united.com/en/us/flightstatus/details/'+num+'/'+start+'/'+f.from+'/'+f.to+'/UA':'https://www.flightstats.com/v2/flight-tracker/'+carrier+'/'+num+'?year='+start.slice(0,4)+'&month='+start.slice(5,7)+'&date='+start.slice(8)
 const [now,tick]=useState(Date.now)
 const active=!f.archived&&Date.parse(f.departure)-now<36*3600000&&now-Date.parse(f.arrival)<12*3600000
 useEffect(()=>{
  let live=true,pending=false
  async function update(){
   if(document.hidden||pending)return
   tick(Date.now())
   if(!active)return
   try{
    pending=true
    const result=await checkLegStatus({number:code,date:start,from:f.from,to:f.to})
    if(live)set(result?.state?result:false)
   }catch{if(live)set(false)}finally{pending=false}
  }
  update()
  const timer=setInterval(update,120000)
  document.addEventListener('visibilitychange',update);window.addEventListener('focus',update)
  return()=>{live=false;clearInterval(timer);document.removeEventListener('visibilitychange',update);window.removeEventListener('focus',update)}
 },[active,code,start,f.from,f.to,attempt])
 const fresh=active&&data&&Date.now()-data.at<300000
 const label=fresh?data.state:!active?(now>Date.parse(f.arrival)?'Past schedule':'Scheduled · Live check starts 36 hours before departure'):data===null?'Checking status…':'Live status unavailable'
 return <div className="leg-status" style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}><strong aria-live="polite" style={{color:/delay|cancel|divert|late/i.test(label)?'#ffc280':/on time/i.test(label)?'#98e9bf':'inherit'}}>{label}</strong>
 {fresh&&<small>{data.source} · {new Date(data.at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit',timeZoneName:'short'})}</small>}
 <a href={href} target="_blank" rel="noreferrer">{carrier==='AS'?'Alaska':carrier==='UA'?'United':'FlightStats'} status</a>
 {active&&<button type="button" onClick={()=>{set(null);retry(x=>x+1)}}>Refresh status</button>}</div>
}
function Finder({activeTrip,chooseTrip,shortcut,row,auth,trips,onPick,owner,save,disabled,note,toolsOpen,openTools}){
 const [query,Q]=useState(''),[who,W]=useState(''),[when,D]=useState(''),[choice,T]=useState(null),[leg,L]=useState(''),[view,V]=useState('Overview')
 const shared=row?.trip,q=shared?.quick
 const which=choice??(who||when||query.trim()||view==='Past flights'?'':shared?'shared':activeTrip?'mine:'+activeTrip:'')
 const picked=which==='shared'?shared:trips.find(t=>'mine:'+t.id===which)
 const legKey=f=>f.number+'-'+f.departure
 useEffect(()=>{if(toolsOpen){T(null);L('');W('');Q('');D('');V('Overview')}},[activeTrip,toolsOpen])
 function selectTrip(id){
  T(id);L('');Q('');D('');V('Overview')
  const t=trips.find(t=>'mine:'+t.id===id)
  if(t)chooseTrip(t)
 }
 const items=[],people=new Set(['Ti','Cameron'])
 const all=[...(shared?[shared]:[]),...trips]
 function add(t,kind,entry,person,start,end,stuff){
  const own=t===shared
  person=travelerName(person||t.traveler,owner)
  people.add(person);person.split(/\s+(?:and|&)\s+/).forEach(p=>people.add(p))
  const terms=[t.name,own?q?.keywords:'',kind,person,person==='Ti & Cameron'?'Ti Cameron together shared':'',start,end,day(start),day(end),...stuff]
  const index=clean(terms.join(' '))
  items.push({t,kind,entry,person,start,end,index,own})
 }
 for(const t of all){
  const home=t.flights[0]?.from, destination=t.flights.at(-1)?.to
  const back=home===destination?t.flights.findIndex((f,i)=>i>0&&(f.from===t.flights[0].to&&t.flights.length===2||Date.parse(f.departure)-Date.parse(t.flights[i-1].arrival)>36*3600000)):-1
  for(const [idx,raw] of t.flights.entries()){
   const f=raw.group||back<1?raw:{...raw,group:idx<back?'Outbound':'Return'}
   const start=localDate(f.departure,f.from),end=localDate(f.arrival,f.to)
   add(t,'Flights',f,f.person||f.traveler||t.traveler,start,end,['flight','leg '+(idx+1),f.group,f.number,f.from,f.to,f.seats,f.stop,f.airline,f.operator,f.details,q?.airports?.[f.from],q?.airports?.[f.to],airport(f.from)?.name,airport(f.to)?.name,clock(f.departure,f.from),clock(f.arrival,f.to)])
  }
  for(const h of t.hotels||[])add(t,'Hotels',h,h.person||t.traveler,h.checkIn,h.checkOut,['hotel overnight',h.airport,h.name,h.address,h.phone,h.room,h.notes,h.approval,h.confirmation])
  if(t!==shared&&!t.flights.length&&!t.hotels?.length)add(t,'Trip',t,t.traveler,t.startDate,t.endDate,[t.status])
 }
 for(const h of q?.stops||[])add(shared,'Hotels',h,h.person,h.checkIn,h.checkOut,['hotel overnight',h.label,h.description,row.note.split('\n').find(v=>v.startsWith(h.key+' · '))])
 const words=clean(query).split(' ').filter(Boolean)
 const hits=uniqueHotelRows(items.filter(r=>(!leg||r.kind==='Flights'&&legKey(r.entry)===leg)&&(!which||which===(r.own?'shared':'mine:')+r.t.id)&&travelerMatches(r.person,who,owner)&&(!when||r.start<=when&&when<=(r.end||r.start))&&words.every(w=>(w==='ti'?travelerMatches(r.person,'Ti',owner):r.index.includes(w)))&&
 (view==='Overview'||view===r.kind||view===r.entry.group||view==='Past flights'&&isPastFlight(r))))
 const reset=()=>{Q('');W('');D('');L('');T(null);V('Overview');openTools(false)}
 const filtering=!!(words.length||when||who||leg||which&&which!=="shared")
 function render({entry:f,t,kind,person,start,end,own,linkedTrips=[]}){
  const tone=person==='Ti & Cameron'?'joint':person==='Ti'?'ti':person==='Cameron'?'cam':''
  const edit=!own&&<button type="button" onClick={()=>onPick(t)}>Open itinerary</button>
  if(kind==='Trip')return <div key={t.id}>{t.name} · {person} {edit}</div>
  if(kind==='Hotels'&&f.key)return <Overnight key={f.key} stop={f} row={row} save={save} disabled={disabled}/>
  if(kind==='Hotels')return <details className={'leg '+tone} key={t.id+f.id+f.name+start}>
   <summary><b>{f.airport?f.airport+' · ':''}{f.name}</b><span>{person} · {day(start)} to {day(end)} · {f.approval||'Stay'}</span></summary>
   {own?<Stay hotel={f} connected={auth.googleConnected}/>:<><p>{t.name} · {f.address}</p><p>{f.confirmation} {f.price}</p>{edit}</>}
   {own&&f.name===t.hotels[0]?.name&&<p>{q?.guest}</p>}{linkedTrips.filter(x=>x.id!==t.id).map(x=><button key={x.id} type="button" onClick={()=>onPick(x)}>Open saved itinerary · {x.name}</button>)}
  </details>
  return <div key={t.id+f.number+f.departure+person}><details key={t.id+f.number+f.departure+person} className={'leg '+tone}>
   <summary><span className="route"><b>{f.from} to {f.to}</b> {f.number} · {person}</span>
   <span>{day(start)} · {clock(f.departure,f.from)} to {start!==end?day(end)+' · ':''}{clock(f.arrival,f.to)}</span>
   {f.seats&&<span className="seatline">{f.seats.split('   ').map(v=><strong key={v}>{v}</strong>)}</span>}</summary>
   <p>{person} · {t.name} · {f.operator||f.airline} {f.group}</p>
   <p>{localTime(f.departure,f.from)} to {localTime(f.arrival,f.to)}</p>
   <p>{f.details||f.ticket?.requirements}</p><p>{f.stop} {f.tip}</p>{edit}
  </details><FlightBrands flight={f}/><LegStatus f={f} start={start}/></div>
 }
 const categories=['Overview',...(items.some(r=>(!picked||r.t===picked)&&r.entry.group)?['Outbound','Return']:[]),'Flights','Past flights','Hotels',...(shared?['Documents']:[]),'Tools']
 const sections=[['Outbound',r=>r.entry.group==='Outbound'],['Return',r=>r.entry.group==='Return'],[picked&&picked!==shared?'Flight legs':'Other flights',r=>r.kind==='Flights'&&!r.entry.group],['Hotels',r=>r.kind==='Hotels'],['Saved trips',r=>r.kind==='Trip']]
 return <section className="journey" aria-label="Trip finder">
 <div className="switches">{categories.map(k=><button type="button" key={k} aria-pressed={toolsOpen?k==='Tools':view===k} onClick={()=>{openTools(k==='Tools');V(k);L('');if(k==='Past flights'){T('');Q('');D('')}if(k==='Documents'){T('shared');Q('');W('');D('')}}}>{k}</button>)}</div>
 {!toolsOpen&&view!=='Tools'&&<>
 {shared&&view!=='Documents'&&which!=='shared'&&<button type="button" onClick={()=>selectTrip('shared')}>Shared trip · {shared.name}</button>}
 {view==='Documents'&&shared?<><FlightComparison trip={shared}/>{note}</>:<>
 <div className="ft-actions" aria-label="Quick traveler filters">{['',...Array.from(people).filter(p=>!p.includes(' & ')&&!p.includes(' and '))].map(p=><button key={p||'all'} type="button" aria-pressed={who===p} onClick={()=>{W(p);L('');T(null)}} style={{borderColor:who===p?'var(--ft-accent)':undefined}}>{p||'Everyone'}</button>)}</div>
 <div className="find-fields">
 <label>Search<input type="search" placeholder="Flight or city" autoComplete="off" value={query} onChange={e=>Q(e.target.value)}/></label>
 <label>Trip<select aria-label="Trip" value={which} onChange={e=>selectTrip(e.target.value)}><option value="">All trips</option>{all.map(t=>{const id=(t===shared?'shared':'mine:')+t.id;return <option key={id} value={id}>{t.name}</option>})}</select></label>
 {picked?.flights?.length>0&&<label>Flight<select aria-label="Flight" value={leg} onChange={e=>{L(e.target.value);Q('');D('');V(e.target.value?'Flights':'Overview')}}><option value="">All legs in this trip</option>{picked.flights.filter(f=>travelerMatches(f.person||f.traveler||picked.traveler,who,owner)).map(f=><option key={legKey(f)} value={legKey(f)}>{f.number} · {f.from} to {f.to} · {day(localDate(f.departure,f.from))}</option>)}</select></label>}
 <label>Traveler<select aria-label="Traveler" value={who} onChange={e=>{W(e.target.value);L('');if(choice===null)T(null)}}><option value="">Everyone</option>{[...people].map(p=><option key={p}>{p}</option>)}</select></label>
 <label>Local date<input type="date" value={when} onChange={e=>D(e.target.value)}/></label>
 </div>
 {picked&&picked.flights?.some(f=>!f.archived&&travelerMatches(f.person||f.traveler||picked.traveler,who,owner))&&!toolsOpen&&<FlightShare key={picked.id+'-'+who} trip={{...picked,flights:picked.flights.filter(f=>!f.archived&&travelerMatches(f.person||f.traveler||picked.traveler,who,owner))}}/>}
 {picked&&picked!==shared&&<div className="leg-status"><b>{picked.name}</b><select aria-label="Trip shortcuts" value="" onChange={e=>shortcut(e.target.value)}><option value="">Trip tools…</option>{['Your itineraries','Route globe','Find or add a flight','Trip alerts','Departure planning','Connections and layovers','International travel checklist'].map(x=><option key={x}>{x}</option>)}</select></div>}
 {picked&&picked!==shared&&view==='Overview'&&<small>{travelerName(picked.traveler,owner)} · {day(picked.startDate)} to {day(picked.endDate)} · {picked.status} · Local airport times</small>}
 {(words.length>0||when||who||leg||choice!==null)&&<div role="status">{hits.length} matches <button type="button" onClick={reset}>Clear filters</button></div>}
 {q&&view==='Overview'&&!filtering&&<>
 <div className="brief-title"><b>{shared.name}</b><span>{q.summary}</span></div>
 <ActionLists q={q} auth={auth} owner={owner}/>
 {hits.filter(r=>r.kind==='Hotels'&&r.entry.key).map(render)}
 </>}
 {view==='Flights'&&<small>Local airport times · In departure order</small>}{view==='Past flights'&&<small>Past scheduled arrivals · Most recent first. Historical schedules are not proof of arrival; live status may no longer be available.</small>}
 {!hits.length&&<p>{items.length?'No matches. Try a different date or traveler.':'Open Tools to add a trip or import an itinerary.'}</p>}
 {view==='Overview'?sections.map(([label,test])=>{
   const matches=hits.filter(test).filter(r=>filtering||!r.entry.key)
   if(!matches.length)return null
   return <details className="trip-section" key={label+filtering+which} open={filtering||label==='Outbound'||!shared}>
    <summary><b>{label}</b> · {matches.length} {picked===shared?(label==='Outbound'?'shared':label==='Return'?'separate':''):''}</summary>
    {label==='Return'&&picked===shared&&<p>{shared?.comparison?.alert}</p>}{matches.map(render)}
   </details>
 }):[...hits].sort((a,b)=>view==='Past flights'?Date.parse(b.entry.arrival)-Date.parse(a.entry.arrival):String(a.entry.departure||a.start).localeCompare(String(b.entry.departure||b.start))).map(render)}
 {q&&['Overview','Hotels'].includes(view)&&!filtering&&<details><summary>Baggage and parking</summary><p>{q.bags}</p><p>{q.parking}</p></details>}
 </>}
 </>}
 </section>
}
function Overnight({stop,row,save,disabled}){
 const prefix=stop.key+' · '
 const saved=row.note.split('\n').find(v=>v.startsWith(prefix))?.slice(prefix.length)||''
 const [draft,set]=useState(null)
 const [base,remember]=useState(null)
 const stale=base!==null&&base!==row.revision
 const rest=row.note.split('\n').filter(v=>!v.startsWith(prefix)).join('\n').trim()
 const value=(draft??saved).trim()
 const next=[rest,value&&prefix+value].filter(Boolean).join('\n')
 return <details className="pending-room">
 <summary><b>{stop.label}</b><span>{travelerName(stop.person)} · {saved?'Hotel details saved':'Hotel needed · Add reservation'}</span></summary>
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
 return <section aria-label="Travel documents">
 <details><summary>Airline codes and ticket numbers</summary>
 {q?.refs.map(([name,id])=><div className="ref-line" key={name}><span>{name}</span><code>{id}</code></div>)}
 {q?.links.map(([name,url])=><a key={name} target="_blank" rel="noreferrer" href={url}>{name} </a>)}
 </details>
 <details><summary>{q?.docs||'Booking documents'} · {c.sources.length} PDFs</summary>
 <p>{q?.warning||c.warning}</p>
 {c.sources.map(([id,label,detail])=><button key={id} type="button" disabled={!!loading} onClick={()=>download(id)}>{loading===id?'Loading…':label}<span>{detail}</span></button>)}
 {error&&<p role="alert">{error}</p>}
 </details>
 </section>
}
export default function SharedTripBrief({activeTrip,chooseTrip,shortcut,trips=[],onPick,toolsOpen,openTools}){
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
  <style>{`
.journey .leg-status{display:flex;flex-wrap:wrap;gap:6px 13px;align-items:center;font-size:.86rem;padding:6px 4px 13px}.journey .leg-status select{max-width:100%;min-height:38px}.journey .leg-status a{text-decoration:underline;color:inherit}.journey .leg-status button{font-size:.82rem}
.ft-pair-brief{overflow-wrap:anywhere;margin-block:14px}.ft-pair-brief .pair-text{white-space:pre-wrap;line-height:1.55}.ft-pair-brief textarea{width:100%;min-height:8em;display:block;box-sizing:border-box;margin:10px 0}.ft-pair-brief summary{cursor:pointer;color:var(--ft-accent);padding:10px 0}.ft-pair-brief summary:hover{text-decoration:underline}.ft-pair-brief .pair-rows{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr))}.ft-pair-brief article{padding:12px;border-radius:12px;border:1px solid #b7cdee33;background:#10162380}.ft-pair-brief .stay-draft{margin-top:12px;display:grid;gap:8px;font-size:.86rem}.ft-pair-brief .stay-draft input[type=checkbox]{width:auto;min-height:0}.ft-pair-brief button{white-space:normal;overflow-wrap:anywhere}.ft-pair-brief article small,.ft-pair-brief article span{display:block;line-height:1.55;margin-top:5px}.ft-pair-brief{line-height:1.5;min-width:0}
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
.ft-root .ft-pair-brief{margin:0;padding:0;border:none;background:transparent}
.ft-root .journey{background:rgba(13,22,35,.94);border:1px solid #abcaff29;border-radius:18px;padding:clamp(10px,2vw,22px);display:grid;grid-template-columns:minmax(0,1fr);gap:10px}
.ft-root .journey details{margin:0}
.ft-root .journey details[open]>details{margin-top:7px}
.ft-root .journey .leg{border:1px solid #bed5ff28;border-radius:12px;padding-inline:12px}
.ft-root .journey summary{color:#e8f1ff;text-decoration:none}
.ft-root .journey .ti summary{color:#ffcede}
.ft-root .journey .cam summary{color:#bee1ff}
.ft-root .journey .joint summary{color:#bef7e2}
.ft-root .journey .pending-room summary{color:#ffdc9e}
.ft-root .journey .switches{display:flex;flex-wrap:wrap;gap:5px}
.ft-root .journey .switches button{flex:1 1 auto;margin:0;background:transparent;border-color:transparent;color:#d1dfef;font-size:.9rem;line-height:1.25;padding:8px 10px;min-height:44px}
.ft-root .journey .switches button[aria-pressed=true]{color:var(--ft-accent);border-color:currentColor;background:color-mix(in srgb,var(--ft-accent) 9%,transparent)}
.ft-root .journey .switches button:hover{box-shadow:0 0 12px #a9d1ff25}
.find-fields{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1.3fr) minmax(0,1fr) minmax(160px,1fr);gap:9px}
.ft-root .journey .find-fields label{display:grid;gap:5px;font-size:.8rem;color:#bdcfe3;min-width:0}
.ft-root .journey .find-fields :is(input,select){color-scheme:dark;background:#182637;color:#fff;border:1px solid #7490ad66;border-radius:10px;padding:9px;min-height:44px;font-size:16px;width:100%;min-width:0;max-width:100%;box-sizing:border-box;text-overflow:ellipsis}
.find-fields input::placeholder{color:#b5c4d7}
.journey .brief-title{display:grid;gap:3px;margin:7px 0}
.journey .brief-title b{font-size:1.15rem}
.journey .brief-title span{font-size:.94rem;color:#c6d8ee}
.journey .leg summary .route{display:inline;font-size:1rem}
.journey .leg summary .seatline{display:flex;gap:6px 20px;flex-wrap:wrap}
.journey .leg summary .seatline strong{font-weight:550}
.journey .leg summary span{font-variant-numeric:tabular-nums}
.journey .prep small{display:inline-block;margin-left:6px;color:var(--ft-accent)}
.journey .prep time{color:#c2d9fa}
.ft-toolbox{display:grid;gap:12px;min-width:0}
.ft-toolbox[hidden]{display:none}
@media(min-width:950px){.journey .leg summary>span:nth-child(2){display:inline;margin-left:15px}}
@media(max-width:860px){.find-fields{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.ft-root .journey .switches{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.ft-root .journey .switches button{padding:6px 3px;font-size:.85rem}.ft-root .journey>.switches button:last-of-type:nth-of-type(7){grid-column:1/-1}.journey .leg summary .seatline{gap:3px 10px}.journey .leg summary .seatline strong{font-size:.83rem}.ft-root .journey .find-fields :is(input,select){padding-inline:5px}.ft-root .journey .leg{padding-inline:7px}}
@media(max-width:370px){.find-fields{grid-template-columns:1fr}.ft-root .journey .switches{grid-template-columns:repeat(2,minmax(0,1fr))}}
`}</style>
  <Finder activeTrip={activeTrip} chooseTrip={chooseTrip} shortcut={shortcut} trips={trips} row={row} auth={auth} onPick={onPick} owner="Ti" toolsOpen={toolsOpen} openTools={openTools} save={save} disabled={busy||draft!==null} note={row&&(
  <details><summary>Shared note and booking details</summary>
  {draft===null?<><p className="pair-text">{row.note}</p><button type="button" onClick={()=>{M('');D(row.note)}}>Edit shared note</button></>:<>
  <label>Shared note<textarea maxLength={1800} value={draft} disabled={busy} onChange={e=>D(e.target.value)}/></label>
  {conflict&&<div role="alert">The note changed while you were editing. Here’s the latest version.<p className="pair-text">{conflict.note}</p><button type="button" onClick={()=>{R(conflict);C(null);D(conflict.note+'\n'+draft)}}>Combine and review</button></div>}
  <div className="ft-actions"><button type="button" disabled={busy||!!conflict||!draft.trim()} onClick={()=>save()}>Save shared note</button>
  <button type="button" disabled={busy} onClick={()=>{if(conflict)R(conflict);C(null);D(null);M('')}}>Cancel</button></div></>}
  </details>)} />
  {msg&&<p role="status">{msg}</p>}
 </section>
}
