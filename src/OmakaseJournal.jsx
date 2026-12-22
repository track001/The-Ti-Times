import {MealPlan} from './MealPlan.jsx'
import React,{useState,useEffect,useSyncExternalStore,useRef} from 'react';
import {getAccountSnapshot,subscribeAccount,loadDiningAccess,loadOmakase,createOmakase,updateOmakase,saveOmakaseRating} from './accountStorage.js';
import './omakaseJournal.css';
import {service,locate,distances} from './omakasePlanning.js';
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const tried=v=>Boolean(v.visit_date||v.tried_undated);
const planning=[['address','Street address',300],['hours','Hours or seatings',500],['website','Website',600],['booking','Booking link',600],['reservation_details','Reservation details',800]];
function validLink(value){
 try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:null}catch{return null}
}
const blank={tried_undated:false,name:'',visit_date:'',kind:'Not classified',price:'',notes:'',promotion:'',occasion:''};
const map=n=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(n);
const cityOf=address=>String(address||'').match(/,\s*([^,]+),\s*[A-Z]{2}(?:\s+\d{5})?(?:-\d{4})?\s*$/)?.[1]?.trim()||'';
const present=v=>typeof v==='string'&&v.trim()&&!/^(not recorded|not classified|none|n\/a)$/i.test(v.trim());
const commute=v=>v.address&&v.commute_address===v.address&&Number.isFinite(v.commute_minutes)&&Number.isFinite(v.commute_miles);
function Stars({rating}){
 const units=Number(rating)||0;
 return <span className="omakase-stars" role="img" aria-label={units?units/2+' out of 5 stars':'Not rated'}>{Array.from({length:5},(_,i)=><span key={i} className="omakase-star" aria-hidden="true">★<span style={{width:Math.max(0,Math.min(100,(units-i*2)*50))+'%'}}>★</span></span>)}<small aria-hidden="true">{units?units/2+' / 5':'Not rated'}</small></span>
}
function Review({visit,uid,busy,save}){
 const ratings=visit.newspaper_omakase_ratings||[],mine=ratings.find(r=>r.user_id===uid),other=ratings.find(r=>r.user_id!==uid);
 const [rating,R]=useState(mine?.rating??''),[notes,N]=useState(mine?.notes||''),[feedback,U]=useState('');
 useEffect(()=>{R(mine?.rating??'');N(mine?.notes||'')},[mine?.rating,mine?.notes]);
 const changed=String(rating)!==String(mine?.rating??'')||notes!==(mine?.notes||'');
 async function submit(){U('Saving…');const ok=await save(visit.id,rating===''?null:Number(rating),notes);U(ok?'Review saved.':'Could not save review. Try again.')}
 return <div className="omakase-reviews"><div><h4>Your review</h4><Stars rating={rating}/><label>Rating out of 5<select value={rating} onChange={e=>{R(e.target.value);U('')}}><option value="">Not rated</option>{Array.from({length:10},(_,i)=><option key={i} value={i+1}>{(i+1)/2}/5</option>)}</select></label><label>Your notes<textarea value={notes} maxLength={3000} rows={3} onChange={e=>{N(e.target.value);U('')}} placeholder="What did you think?"/></label><button disabled={busy||!changed} onClick={submit}>Save my review</button>{feedback&&<p role="status">{feedback}</p>}</div><div><h4>Partner's review</h4><Stars rating={other?.rating}/>{present(other?.notes)&&<p className="omakase-wrap">{other.notes}</p>}</div></div>
}
function Today({visit,date,time}){
 const [now,setNow]=useState(()=>new Date())
 useEffect(()=>{
  const tick=()=>setNow(new Date())
  const timer=setInterval(tick,30000)
  document.addEventListener('visibilitychange',tick)
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick)}
 },[])
 const info=service(visit.hours,visit.promotion,now,date,time)
 const offers=date?info.matchingOffers:info.offers
 const warning=date?(info.notice||(!info.scheduled?'Check service for this date.':time&&!info.open?'Outside posted service hours.':'')):info.warning
 return <>
  {warning&&<strong className="om-alert">{warning}</strong>}
  {offers.map(({text,active},i)=><strong className={active?'om-live':'om-deal'} key={i}>{active?(time?'At this time':'On now'):'Offer'} · {text}</strong>)}
 </>
}
export function Origin({rows,route,setRoute}){
 const [value,input]=useState(''),[options,choose]=useState([]),[message,notify]=useState('')
 const cache=useRef(new Map()),pending=useRef(null)
 useEffect(()=>()=>pending.current?.abort(),[])
 function cancel(){pending.current?.abort();choose([]);notify('')}
 async function run(place){
  cancel()
  const ac=pending.current=new AbortController()
  const signal=ac.signal
  try{
   if(!place){
    notify('Finding addresses…')
    const choices=await locate(value.trim(),signal)
    if(signal.aborted)return
    choose(choices)
    notify(choices.length?'Choose your starting point.':'No match. Try adding a city and ZIP code.')
   }else{
    notify('Looking up restaurants…')
    const result=await distances(place.point,rows,cache.current,signal,n=>{if(!signal.aborted)notify('Matching restaurants · '+n+' found…')})
    if(signal.aborted)return
    setRoute({...result,...place});input('');notify('')
   }
  }catch{if(!signal.aborted)notify('Could not calculate distances. Check the address or try again. Your starting point is unchanged.')}
 }
 return <div className="om-origin">
  <div>From <strong>{route?.label||'Downtown Colorado Springs'}</strong> · {route?.mode==='straight line'?'Straight-line miles only. Driving routes unavailable.':'Estimated driving miles'}</div>
  <details><summary>Change starting address</summary>
   <form onSubmit={e=>{e.preventDefault();if(value.trim())run()}}>
    <label>Street address or place<input autoComplete="off" required maxLength={250} placeholder="Street, city, state, ZIP" value={value} onChange={e=>{cancel();input(e.target.value)}}/></label>
    <small>Search sends your entry to Photon. Choosing a match looks up restaurants and sends coordinates to OSRM for routing. Your starting point stays out of shared records. Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>.</small>
    <div className="dining-actions"><button>Find address</button><button type="button" onClick={()=>{cancel();input('');setRoute(null)}}>Use downtown COS</button></div>
   </form>
   <p role="status">{message}</p>
   {options.map((p,i)=><button key={i} onClick={()=>run(p)}>{p.label}</button>)}
  </details>
 </div>
}
export default function OmakaseJournal(){
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot),uid=auth.user?.id;
 return <Journal key={uid} uid={uid} auth={auth}/>
}
function Journal({uid,auth}){
 const [date,setDate]=useState(''),[time,setTime]=useState(''),[includeClosed,showClosed]=useState(false)
 const [route,setRoute]=useState(null),[limit,setLimit]=useState(''),[sort,setSort]=useState('distance')
 const [allowed,A]=useState(false),[rows,R]=useState([]),[draft,D]=useState(null),[status,S]=useState(''),[busy,B]=useState(false),[filter,F]=useState('all'),[query,Q]=useState('');
 const generation=useRef(0),formRef=useRef(null);useEffect(()=>{if(draft)formRef.current?.scrollIntoView({block:'nearest'})},[draft?.id,!!draft]);
 async function refresh(){const g=++generation.current;try{const ok=await loadDiningAccess(),data=ok?await loadOmakase():[];if(g!==generation.current||getAccountSnapshot().user?.id!==uid)return;A(ok===true);R(data||[])}catch{if(g===generation.current)S('Could not load shared restaurants. Refresh to retry.')}}
 useEffect(()=>{A(false);R([]);D(null);if(uid)refresh();const timer=setInterval(()=>{if(uid&&!document.hidden)refresh()},30000);return()=>{generation.current++;clearInterval(timer)}},[uid]);
 async function save(e){e.preventDefault();B(true);S('');try{const info=Object.fromEntries(planning.map(([field])=>[field,(draft[field]||'').trim()]));
 for(const field of ['website','booking'])if(info[field]&&!validLink(info[field]))throw Error('Enter a complete HTTPS link for '+field+'.');
 const body={...info,tried_undated:!draft.visit_date&&!!draft.tried_undated,name:draft.name.trim(),visit_date:draft.visit_date||null,kind:draft.kind,price:draft.price.trim(),notes:draft.notes.trim(),promotion:draft.promotion.trim(),occasion:draft.occasion.trim()};if(draft.id)await updateOmakase(draft.id,draft.version,body);else await createOmakase(body);D(null);await refresh();S('Saved together.')}catch(e){S(e.message||'Unable to save.')}finally{B(false)}}
 async function rate(id,rating,notes){B(true);try{const saved=await saveOmakaseRating(id,rating,notes.trim());if(getAccountSnapshot().user?.id!==uid)return false;R(rows=>rows.map(v=>v.id===id?{...v,newspaper_omakase_ratings:[...(v.newspaper_omakase_ratings||[]).filter(r=>r.user_id!==uid),saved]}:v));S('Your review saved.');return true}catch{S('Could not save review. Refresh and retry.');return false}finally{B(false)}}
 if(!allowed||auth.state!=='signed-in')return <p role="status">{status||'Checking access to the private shared list…'}</p>;
 const miles=v=>route?route.miles.get(v.address)??Infinity:commute(v)?v.commute_miles:Infinity
 const matches=rows.filter(v=>(filter==='all'||(filter==='tried')===tried(v))&&[v.name,v.notes,v.occasion,v.promotion,...planning.map(([key])=>v[key])].join(' ').toLowerCase().includes(query.toLowerCase()));
 const missing=matches.filter(v=>!Number.isFinite(miles(v))).length
 const availability=v=>service(v.hours,v.promotion,new Date(),date,time)
 const qualifies=v=>time?availability(v).open:availability(v).scheduled
 const shown=matches.filter(v=>(!limit||miles(v)<=Number(limit))&&(!date||includeClosed||qualifies(v))).sort((a,b)=>(sort==='distance'&&miles(a)-miles(b))||a.name.localeCompare(b.name));

 return <section className="panel omakase-journal"><header><div><h3>Our omakase list</h3><p>{rows.filter(tried).length} tried · {rows.filter(v=>!tried(v)).length} to try</p></div><div className="dining-actions"><a href="https://maps.app.goo.gl/fhb47jQUDsFMBHnk6" target="_blank" rel="noreferrer">Original Maps list</a><button onClick={()=>D({...blank})}>Add restaurant</button><button onClick={refresh}>Refresh</button></div></header>
 <Origin rows={rows} route={route} setRoute={setRoute}/>
 <div className="omakase-controls"><label>Search<input type="search" value={query} onChange={e=>Q(e.target.value)} placeholder="Name, notes, promotion…"/></label><label>Status<select value={filter} onChange={e=>F(e.target.value)}><option value="all">All places</option><option value="planned">Want to try</option><option value="tried">Tried</option></select></label>
 <label>Plan for<input type="date" min={today()} value={date} onChange={e=>{setDate(e.target.value);if(!e.target.value)setTime('')}}/></label>
 <label>Time (MT, optional)<input type="time" value={time} onChange={e=>{setTime(e.target.value);if(!date&&e.target.value)setDate(today())}}/></label>
 <label>Within miles<input type="number" min="0" step="any" placeholder="Any distance" value={limit} onChange={e=>setLimit(e.target.valueAsNumber<0?'':e.target.value)}/></label>
 <label>Order<select value={sort} onChange={e=>setSort(e.target.value)}><option value="distance">Nearest first</option><option value="name">Name</option></select></label></div>
 {date&&<div className="dining-actions"><label className="om-include"><input type="checkbox" checked={includeClosed} onChange={e=>showClosed(e.target.checked)}/>Include closed places and unconfirmed hours</label>{time&&<button type="button" onClick={()=>setTime('')}>All day</button>}<button type="button" onClick={()=>{setTime('');setDate('');showClosed(false)}}>Clear date</button></div>}
 <label className="om-include"><input type="checkbox" checked={filter!=='planned'} onChange={e=>F(e.target.checked?'all':'planned')}/>Include places we’ve tried</label>
 <small>{shown.length} of {rows.length} places{missing>0&&(' · '+missing+' without a distance'+(limit?' excluded. Clear miles to see all matches.':''))}</small>
 {draft&&<form ref={formRef} className="omakase-form" onSubmit={save}><h4>{draft.id?'Edit restaurant':'Add restaurant'}</h4><label>Restaurant<input required maxLength={180} value={draft.name} onChange={e=>D({...draft,name:e.target.value})}/></label><div className="omakase-controls"><label>Status<select value={draft.visit_date?'tried':draft.tried_undated?'undated':'planned'} onChange={e=>D({...draft,tried_undated:e.target.value==='undated',visit_date:e.target.value==='tried'?today():''})}><option value="planned">Want to try</option><option value="tried">Tried</option><option value="undated">Tried · date unknown</option></select></label>{draft.visit_date&&<label>Visit date<input required type="date" value={draft.visit_date} onChange={e=>D({...draft,visit_date:e.target.value})}/></label>}<label>Experience<select value={draft.kind} onChange={e=>D({...draft,kind:e.target.value})}><option>Not classified</option><option>Omakase</option><option>Close to omakase</option></select></label></div>
 <details><summary>Address, hours, and reservations</summary><small>Separate hours with · and add exceptions like 2026-12-25 Closed or 2026-12-31 4–8 PM. Use the same format for offers.</small>{planning.map(([key,title,max])=><label key={key}>{title}<input type={['booking','website'].includes(key)?'url':'text'} value={draft[key]||''} maxLength={max} onChange={e=>D({...draft,[key]:e.target.value})}/></label>)}</details>
 {[['price','Approximate price (per person or total)',120,'$ / person or total'],['promotion','Happy hour, discount, or promotion',500,'None, happy hour, special offer…'],['occasion','Special occasion',300,'None, birthday, anniversary…']].map(([k,l,max,placeholder])=><label key={k}>{l}<input maxLength={max} value={draft[k]||''} onChange={e=>D({...draft,[k]:e.target.value})} placeholder={placeholder}/></label>)}
 <label>Shared notes<textarea rows={3} maxLength={6000} value={draft.notes||''} onChange={e=>D({...draft,notes:e.target.value})}/></label><div className="dining-actions"><button disabled={busy}>Save together</button><button type="button" onClick={()=>D(null)}>Cancel</button></div></form>}
 <p role="status">{status}</p><div className="omakase-list">{shown.map(v=><article className="dining-card omakase-place" data-tried={tried(v)} key={v.id}><div className="omakase-overview"><strong>{v.name}{cityOf(v.address)&&<small className="omakase-city"> · {cityOf(v.address)}</small>}</strong><small>{v.visit_date?'Tried · '+v.visit_date:v.tried_undated?'Tried':'Want to try'}</small></div>
 <div>{Number.isFinite(miles(v))?miles(v).toLocaleString('en-US',{maximumFractionDigits:1})+' mi · '+(route?.mode||'drive'):'Distance unavailable'}</div>
 {date&&<strong className={qualifies(v)?'meal-open':'meal-closed'}>{availability(v).weekday} · {availability(v).dayHours}{time&&(' · '+(qualifies(v)?'Open':'Closed or unconfirmed')+' at '+time+' MT')}</strong>}
 {v.address&&<div>{v.address}</div>}{v.hours&&<div>{v.hours}</div>}
 <div className="dining-actions"><a href={map(v.address||v.name)} target="_blank" rel="noreferrer">Map</a>{validLink(v.website)&&<a href={validLink(v.website)} target="_blank" rel="noreferrer">Website</a>}{validLink(v.booking)&&<a href={validLink(v.booking)} target="_blank" rel="noreferrer">Reservations</a>}</div>
 <MealPlan place={v} date={date} time={time}/>
 <details><summary>Booking details and reviews</summary><div className="omakase-body"><Today visit={v} date={date} time={time}/><div className="dining-actions"><button onClick={()=>D({...blank,...v,visit_date:tried(v)?v.visit_date:today()})}>{tried(v)?'Edit visit':'Mark tried'}</button><button onClick={()=>D({...blank,...v})}>Edit details</button></div><dl>{v.reservation_details&&<><dt>Booking</dt><dd>{v.reservation_details}</dd></>}{!route&&commute(v)&&<><dt>Commute from downtown COS</dt><dd>About {v.commute_miles} mi · {v.commute_minutes} min drive <small>(estimate)</small></dd></>}{(route||!commute(v))&&v.address&&<><dt>{route?'From your start':'Commute from downtown COS'}</dt><dd><a href={'https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(route?route.point.slice().reverse().join(','):'Downtown Colorado Springs, CO')+'&destination='+encodeURIComponent(v.address)+'&travelmode=driving'} target="_blank" rel="noreferrer">Check drive time</a></dd></>}{present(v.kind)&&<><dt>Experience</dt><dd>{v.kind}</dd></>}{present(v.price)&&<><dt>Price</dt><dd>{v.price}</dd></>}{present(v.occasion)&&<><dt>Occasion</dt><dd>{v.occasion}</dd></>}</dl>{present(v.notes)&&<p className="omakase-wrap">{v.notes}</p>}{tried(v)&&<Review visit={v} uid={uid} busy={busy} save={rate}/>}</div></details></article>)}</div>{!shown.length&&<p>No matching places.</p>}</section>
}
