import PlacesToTry from './PlacesToTry.jsx'
import {MealPlan} from './MealPlan.jsx'
import React,{useEffect,useState,useSyncExternalStore} from 'react';
import {MapPin,RefreshCw} from 'lucide-react';
import {subscribeAccount,getAccountSnapshot,loadSavedDiningLists,updateSavedDiningList,canManagePlaces,loadDiningRatings,saveDiningRating} from './accountStorage.js';
import './localFavorites.css';
import './diningPitch.css';
import {northPicks,missingTowns,townLatitude} from './northDining.js';
import {loadOmakase} from './accountStorage.js';
import {keyFor,safeColorado,rollThree,pitch} from './diningPitch.js';
import {Origin} from './OmakaseJournal.jsx';
import {diningChoices} from './diningFilter.js';
import {coloradoDate} from './omakasePlanning.js';
const mapFor=p=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.address||[p.name,p.area||'Colorado','CO'].join(', '));
function PickCard({planDate,planTime,place,visit,offset,ratings,uid,canRate,onSaved}){
 const key=keyFor(place),rows=ratings.filter(r=>r.place_key===key),mine=rows.find(r=>r.user_id===uid),partner=rows.find(r=>r.user_id!==uid);
 const [rating,R]=useState(mine?.rating||0),[notes,N]=useState(mine?.notes||''),[dishes,D]=useState(mine?.favorite_dishes||''),[status,S]=useState(''),[busy,B]=useState(false);
 useEffect(()=>{R(mine?.rating||0);N(mine?.notes||'');D(mine?.favorite_dishes||'')},[mine?.rating,mine?.notes,mine?.favorite_dishes]);
 async function submit(e){e.preventDefault();if(!rating)return;B(true);S('');try{await saveDiningRating(key,rating,notes,dishes);await onSaved();S('Saved your rating.')}catch{S('Could not save. Please retry.')}finally{B(false)}}
 const [headline,reason]=pitch(place,rows,offset)

 return <article className="local-pick-card"><div><span className="local-pick-cuisine">{place.cuisine||'Saved restaurant'} · {place.area||'Colorado'}</span><h4>{place.name}</h4><div className={place.eligible?'pick-now':'pick-closed'}>{place.status}{place.tried?' · Tried':''}</div><small>{Number.isFinite(place.miles)?'About '+Number(place.miles.toFixed(1))+' mi':'Distance unavailable'}</small>{reason&&<div className="pick-pitch">{headline&&<strong>{headline}</strong>}<p>{reason}</p></div>}{place.notice&&<p className="pick-closed">{place.notice}</p>}{place.offers.map((offer,i)=><p key={i} className={offer.active?'pick-now':'pick-offer'}>{offer.active?(planTime?'At this time · ':'On now · '):''}{offer.text}</p>)}{place.hours&&<details><summary>Weekly hours</summary><p>{place.hours}</p></details>}{place.specials_url?.startsWith('https://')?<a href={place.specials_url} target="_blank" rel="noopener noreferrer">Weekly specials on Facebook</a>:place.specials_info&&<p className="pick-offer">{place.specials_info}</p>}{place.website?.startsWith('https://')&&<a href={place.website} target="_blank" rel="noopener noreferrer">Restaurant website</a>}{place.address&&<small>{place.address}</small>}</div><p><strong>{place.price||visit?.price||'Price not confirmed'}</strong>{place.price&&place.source==='Google Maps saved list'?' per person · Maps estimate':''}</p><a href={mapFor(place)} target="_blank" rel="noopener noreferrer"><MapPin size={15}/> Hours, menu, busy times, and booking</a><MealPlan place={place} date={planDate} time={planTime}/>{rows.length>0&&<div className="local-pick-ratings">{[[mine,'Your rating'],[partner,'Partner rating']].filter(([r])=>r).map(([r,label])=><div key={label}><b>{label}: {r.rating}/5</b>{r.favorite_dishes&&<p>Liked: {r.favorite_dishes}</p>}{r.notes&&<p>{r.notes}</p>}</div>)}</div>}{canRate&&<details><summary>{mine?'Edit your rating':'Rate and remember'}</summary><form onSubmit={submit}><div className="local-pick-stars" aria-label="Your rating">{[1,2,3,4,5].map(n=><button type="button" key={n} aria-label={n+' stars'} aria-pressed={rating===n} onClick={()=>R(n)}>{n<=rating?'★':'☆'}</button>)}</div><label>Favorite dishes<input maxLength={500} value={dishes} onChange={e=>D(e.target.value)}/></label><label>Notes<textarea rows={2} maxLength={1000} value={notes} onChange={e=>N(e.target.value)}/></label><button disabled={!rating||busy}>Save my rating</button>{status&&<p role="status">{status}</p>}</form></details>}</article>
}
export default function LocalFavorites({wishlist}){
 const [limit,setLimit]=useState(''),[route,setRoute]=useState(null),[include,setInclude]=useState(true)
 const [includeClosed,setClosed]=useState(false),[planDate,setDate]=useState(''),[planTime,setTime]=useState(''),[query,setQuery]=useState('')
 const [now,tick]=useState(()=>new Date())
 useEffect(()=>{
  function update(){tick(new Date())}
  const timer=setInterval(update,15000)
  document.addEventListener('visibilitychange',update)
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update)}
 },[])
 const [visits,setVisits]=useState([]);
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot),uid=auth.user?.id;
 const [lists,L]=useState([]),[owner,O]=useState(null),[admin,A]=useState(false),[error,E]=useState(''),[draft,D]=useState(null),[choice,C]=useState(''),[picks,P]=useState([]),[ratings,R]=useState([]);
 async function refreshRatings(){try{const data=await loadDiningRatings();if(getAccountSnapshot().user?.id===uid)R(Array.isArray(data)?data:[])}catch{if(getAccountSnapshot().user?.id===uid)R([])}}
 async function refresh(){if(!uid)return;E('');try{const [data,journal]=await Promise.all([loadSavedDiningLists(),wishlist.shared?loadOmakase().catch(()=>[]):[]]);if(getAccountSnapshot().user?.id!==uid)return;setVisits(journal||[]);L(Array.isArray(data)?data:[]);O(uid);try{const ok=await canManagePlaces();if(getAccountSnapshot().user?.id===uid)A(ok===true)}catch{A(false)}await refreshRatings()}catch{if(getAccountSnapshot().user?.id===uid){L([]);O(uid);E('Saved lists could not load. Refresh to retry.')}}}
 useEffect(()=>{setRoute(null);setLimit('');setInclude(true);setClosed(false);setDate('');setTime('');setQuery('');setVisits([]);L([]);O(null);A(false);D(null);C('');P([]);R([]);refresh()},[uid,wishlist.shared]);
 const [locations,setLocations]=useState({});
 const saved=wishlist.shared?wishlist.saved:null;
 useEffect(()=>{
  if(!uid||owner!==uid)return;
  const controller=new AbortController();
  const unknown=missingTowns(lists,wishlist.shared?visits:[],saved);
  (async()=>{for(const name of unknown){
    if(controller.signal.aborted)return;
    const lat=await townLatitude(name,controller.signal).catch(()=>null);
    if(Number.isFinite(lat)&&!controller.signal.aborted)setLocations(old=>({...old,[name]:lat}));
  }})();
  return()=>controller.abort();
 },[lists,visits,uid,owner,saved,wishlist.shared]);
 if(!uid||owner!==uid||!lists.length)return <p className="muted">{error||'Sign in with an authorized account to access the shared lists.'}</p>;
 const north=northPicks(lists,wishlist.shared?visits:[],saved,locations);
 const pool=r=>r.list_key==='out'?north:(r.places||[]).filter(safeColorado)
 const options=(r,time=now)=>diningChoices(pool(r),{visits,ratings,include,includeClosed,planDate,planTime,query,limit,route,now:time})
 const row=lists.find(x=>x.list_key===choice)
 const {allowed:available,skipped}=row?options(row):{allowed:[],skipped:{}}
 const byKey=new Map(available.map(p=>[keyFor(p),p]))
 const retained=picks.map(p=>byKey.get(keyFor(p))).filter(Boolean)
 const current=[...retained,...available.filter(p=>!retained.includes(p))].slice(0,3)
 function select(r){
  const time=new Date()
  tick(time)
  C(r.list_key)
  P(rollThree(options(r,time).allowed,r===row?current:[]))
 }
 const omissions=Object.entries({closed:'closed',unknown:'hours unconfirmed',tried:'tried',far:'too far',unrouted:'distance unknown'}).filter(([k])=>skipped[k]).map(([k,label])=>skipped[k]+' '+label)
 async function save(row){const lines=draft.text.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,200);const places=lines.map(line=>{const [name,area,cuisine,price,address,hours,miles,promotion]=line.split('|').map(v=>v.trim()),old=(row.places||[]).find(p=>p.name===name);if(!name||!area||!/\b(?:CO|Colorado)\b/i.test(area))throw Error('Give each place a verified Colorado city, e.g. Denver, CO.');if(miles&&(!Number.isFinite(Number(miles))||Number(miles)<0))throw Error('Enter miles as a positive number.');return {...old,...(promotion!==undefined?{promotion}:{}),...(address!==undefined?{address,hours:hours||'',commute_address:address,commute_miles:miles?Number(miles):null}:{}),name,area:area.replace(/,?\s*(?:CO|Colorado)$/i,''),region:'CO',...(cuisine?{cuisine}:{}),...(price?{price}:{})}});await updateSavedDiningList(row.list_key,places,draft.original);D(null);await refresh();P([])}
 return <section className="local-favorites"><header><div><h3>Where should we eat?</h3><p>Choose a list for up to three picks. Times are local to Colorado.</p></div><button onClick={refresh} aria-label="Refresh dining lists"><RefreshCw size={15}/></button></header>
 <PlacesToTry key={uid} lists={lists} admin={admin} refresh={refresh}/>
 <div className="pick-filters">
 <Origin key={uid} rows={lists.flatMap(pool)} route={route} setRoute={setRoute}/>
 <div className="pick-limits">
  <label>Restaurant<input type="search" placeholder="Search by name" value={query} onChange={e=>setQuery(e.target.value)}/></label>
  <label>Plan for<input type="date" min={coloradoDate(now)} value={planDate} onChange={e=>{setDate(e.target.value);if(!e.target.value)setTime('')}}/></label>
  <label>Time (MT, optional)<input type="time" value={planTime} onChange={e=>{setTime(e.target.value);if(!planDate&&e.target.value)setDate(coloradoDate(now))}}/></label>
  {planTime&&<button type="button" onClick={()=>setTime('')}>All day</button>}
  {planDate&&<button type="button" onClick={()=>{setDate('');setTime('')}}>Back to now</button>}
  <label>Within miles<input type="number" min="0" step="any" placeholder="Any distance" value={limit} onChange={e=>setLimit(e.target.valueAsNumber<0?'':e.target.value)}/></label>
  <label><input type="checkbox" checked={include} onChange={e=>setInclude(e.target.checked)}/>Include places we’ve tried</label>
  <label><input type="checkbox" checked={includeClosed} onChange={e=>setClosed(e.target.checked)}/>Include closed places and unconfirmed hours</label>
 </div>
 <small>{planTime?'Checking the selected start time in Colorado.':planDate?'Showing the full day and matching offers.':'Using current hours.'} {includeClosed?'Closed and unconfirmed places appear in red.':'Only confirmed hours qualify.'} Specials and holiday hours can change.</small>
 </div>
 <nav className="dining-subnav" aria-label="Choose saved list">{lists.map(r=><button key={r.list_key} aria-pressed={choice===r.list_key} onClick={()=>select(r)}>{r.title} ({options(r).allowed.length})</button>)}</nav>
 {row&&<><div className="local-pick-heading"><h4>{row.title}</h4><button disabled={!available.length} onClick={()=>select(row)}>Pick three again</button>{row.map_url&&<a href={row.map_url} target="_blank" rel="noopener noreferrer">Open Google Maps list</a>}</div>{row.list_key==='out'&&<p>Colorado saves north of Colorado Springs, including shared wishlist and omakase entries you can access.</p>}{omissions.length>0&&<small role="status">Skipped {omissions.join(' · ')}</small>}{current.length?<><p>{planDate?new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric',timeZone:'America/Denver'}).format(new Date(planDate+'T19:00:00Z')):'Now'} · {current.length} of {available.length} matches</p><div className="local-picks-grid" aria-live="polite">{current.map((place,i)=><PickCard planDate={planDate} planTime={planTime} offset={i} visit={place.visit} key={keyFor(place)} place={place} ratings={ratings} uid={uid} canRate={!auth.diningOnly} onSaved={refreshRatings}/>)}</div></>:<p role="status">No matches. Try another date or adjust the filters.</p>}
 {admin&&<details><summary>Manage Colorado entries</summary>{draft?.key===row.list_key?<><p>One restaurant per line: name | city, CO | cuisine | price estimate | street address with city and state | hours | miles from downtown COS | offers. Use hours like Mon–Sat 11 AM–9 PM · Sun noon–6 PM. Entries without hours stay out of the rotation. Include only confirmed Colorado locations.</p><textarea rows={8} value={draft.text} onChange={e=>D({...draft,text:e.target.value})} placeholder="Restaurant | Denver, CO | Italian | $20–30"/><button onClick={()=>save(row).catch(e=>E(e.message||'Could not save.'))}>Save verified entries</button> <button onClick={()=>D(null)}>Cancel</button></>:<button onClick={()=>D({key:row.list_key,original:row.places,text:(row.places||[]).filter(safeColorado).map(p=>[p.name,(p.area||'Colorado')+', CO',p.cuisine||'',p.price||'',p.address||'',p.hours||'',p.commute_miles??'',p.promotion||''].join(' | ')).join('\n')})}>Edit or import Colorado restaurants</button>}</details>}</>}
 {error&&<p role="status">{error}</p>}</section>
}
