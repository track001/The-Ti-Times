import React,{useEffect,useState,useSyncExternalStore} from 'react';
import {MapPin,RefreshCw} from 'lucide-react';
import {subscribeAccount,getAccountSnapshot,loadSavedDiningLists,updateSavedDiningList,canReadAuditLog,loadDiningRatings,saveDiningRating} from './accountStorage.js';
import './localFavorites.css';
import {northPicks,missingTowns,townLatitude} from './northDining.js';
import {loadOmakase} from './accountStorage.js';
const keyFor=p=>p.name.trim().toLowerCase()+'|'+String(p.area||'Colorado').trim().toLowerCase();
const safeColorado=p=>p&&typeof p.name==='string'&&p.name.trim()&&p.region==='CO';
const mapFor=p=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.address||[p.name,p.area||'Colorado','CO'].join(', '));
function rollThree(places){const a=[...new Map(places.filter(safeColorado).map(p=>[keyFor(p),p])).values()];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,3)}
function PickCard({place,ratings,uid,canRate,onSaved}){
 const key=keyFor(place),rows=ratings.filter(r=>r.place_key===key),mine=rows.find(r=>r.user_id===uid),partner=rows.find(r=>r.user_id!==uid);
 const [rating,R]=useState(mine?.rating||0),[notes,N]=useState(mine?.notes||''),[dishes,D]=useState(mine?.favorite_dishes||''),[status,S]=useState(''),[busy,B]=useState(false);
 useEffect(()=>{R(mine?.rating||0);N(mine?.notes||'');D(mine?.favorite_dishes||'')},[mine?.rating,mine?.notes,mine?.favorite_dishes]);
 async function submit(e){e.preventDefault();if(!rating)return;B(true);S('');try{await saveDiningRating(key,rating,notes,dishes);await onSaved();S('Saved your rating.')}catch{S('Could not save. Please retry.')}finally{B(false)}}
 return <article className="local-pick-card"><div><span className="local-pick-cuisine">{place.cuisine||'Saved restaurant'} · {place.area||'Colorado'}</span><h4>{place.name}</h4><p>{place.cuisine==='Omakase list'?place.address:place.cuisine?'A good option when you’re craving '+place.cuisine.toLowerCase()+'.':'An option from your own saved list to revisit or try together.'}</p></div><p><strong>{place.price||'Price not confirmed'}</strong>{place.price&&!place.address?' per person · Maps estimate':''}</p><a href={mapFor(place)} target="_blank" rel="noopener noreferrer"><MapPin size={15}/> Hours, menu, busy times, and booking</a><small>Check the listing for current holiday hours, happy hours, or offers. No promotion has been verified here.</small>{rows.length>0&&<div className="local-pick-ratings">{[[mine,'Your rating'],[partner,'Partner rating']].filter(([r])=>r).map(([r,label])=><div key={label}><b>{label}: {r.rating}/5</b>{r.favorite_dishes&&<p>Liked: {r.favorite_dishes}</p>}{r.notes&&<p>{r.notes}</p>}</div>)}</div>}{canRate&&<details><summary>{mine?'Edit your rating':'Rate and remember'}</summary><form onSubmit={submit}><div className="local-pick-stars" aria-label="Your rating">{[1,2,3,4,5].map(n=><button type="button" key={n} aria-label={n+' stars'} aria-pressed={rating===n} onClick={()=>R(n)}>{n<=rating?'★':'☆'}</button>)}</div><label>Favorite dishes<input maxLength={500} value={dishes} onChange={e=>D(e.target.value)}/></label><label>Notes<textarea rows={2} maxLength={1000} value={notes} onChange={e=>N(e.target.value)}/></label><button disabled={!rating||busy}>Save my rating</button>{status&&<p role="status">{status}</p>}</form></details>}</article>
}
export default function LocalFavorites({wishlist}){
 const [visits,setVisits]=useState([]);
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot),uid=auth.user?.id;
 const [lists,L]=useState([]),[owner,O]=useState(null),[admin,A]=useState(false),[error,E]=useState(''),[draft,D]=useState(null),[choice,C]=useState(''),[picks,P]=useState([]),[ratings,R]=useState([]);
 async function refreshRatings(){try{const data=await loadDiningRatings();if(getAccountSnapshot().user?.id===uid)R(Array.isArray(data)?data:[])}catch{if(getAccountSnapshot().user?.id===uid)R([])}}
 async function refresh(){if(!uid)return;E('');try{const [data,journal]=await Promise.all([loadSavedDiningLists(),wishlist.shared?loadOmakase().catch(()=>[]):[]]);if(getAccountSnapshot().user?.id!==uid)return;setVisits(journal||[]);L(Array.isArray(data)?data:[]);O(uid);try{const ok=await canReadAuditLog();if(getAccountSnapshot().user?.id===uid)A(ok===true)}catch{A(false)}await refreshRatings()}catch{if(getAccountSnapshot().user?.id===uid){L([]);O(uid);E('Saved lists could not load. Refresh to retry.')}}}
 useEffect(()=>{setVisits([]);L([]);O(null);A(false);D(null);C('');P([]);R([]);refresh()},[uid,wishlist.shared]);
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
 const eligible=r=>r.list_key==='out'?north:(r.places||[]).filter(safeColorado);
 const select=r=>{C(r.list_key);P(rollThree(eligible(r)))};
 const row=lists.find(x=>x.list_key===choice),available=row?eligible(row):[];
 const retained=picks.filter(p=>available.some(a=>keyFor(a)===keyFor(p)));
 const current=retained.length?retained:available.slice(0,3);
 async function save(row){const lines=draft.text.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,200);const places=lines.map(line=>{const [name,area,cuisine,price]=line.split('|').map(v=>v.trim()),old=(row.places||[]).find(p=>p.name===name);if(!name||!area||!/\b(?:CO|Colorado)\b/i.test(area))throw Error('Give each place a verified Colorado city, e.g. Denver, CO.');return {...old,name,area:area.replace(/,?\s*(?:CO|Colorado)$/i,''),region:'CO',...(cuisine?{cuisine}:{}),...(price?{price}:{})}});await updateSavedDiningList(row.list_key,places);D(null);await refresh();P(rollThree(row.list_key==="out"?northPicks([{places}],visits,saved,locations):places))}
 return <section className="local-favorites"><header><div><h3>Where should we eat?</h3><p>Choose a saved list, and we’ll pick three places in Colorado.</p></div><button onClick={refresh} aria-label="Refresh dining lists"><RefreshCw size={15}/></button></header><nav className="dining-subnav" aria-label="Choose saved list">{lists.map(r=><button key={r.list_key} aria-pressed={choice===r.list_key} onClick={()=>select(r)}>{r.title} ({eligible(r).length})</button>)}</nav>
 {row&&<><div className="local-pick-heading"><h4>{row.title}</h4><button disabled={!available.length} onClick={()=>P(rollThree(available))}>Pick three again</button><a href={row.map_url} target="_blank" rel="noopener noreferrer">Open Google Maps list</a></div>{row.list_key==='out'&&<p>Colorado saves north of Colorado Springs, including shared wishlist and omakase entries you can access.</p>}{current.length?<><p>{current.length===3?'Three possibilities for your next outing.':current.length+' eligible places available. Add more Colorado entries for three picks.'}</p><div className="local-picks-grid">{current.map(place=><PickCard key={keyFor(place)} place={place} ratings={ratings} uid={uid} canRate={!auth.diningOnly} onSaved={refreshRatings}/>)}</div></>:<p role="status">No eligible picks yet. Refresh after saving a restaurant or open the original Maps list.</p>}
 {admin&&<details><summary>Manage Colorado entries</summary>{draft?.key===row.list_key?<><p>One restaurant per line: name | city, CO | cuisine | price estimate. Leave unknown fields empty. Include only confirmed Colorado locations.</p><textarea rows={8} value={draft.text} onChange={e=>D({...draft,text:e.target.value})} placeholder="Restaurant | Denver, CO | Italian | $20–30"/><button onClick={()=>save(row).catch(e=>E(e.message||'Could not save.'))}>Save verified entries</button> <button onClick={()=>D(null)}>Cancel</button></>:<button onClick={()=>D({key:row.list_key,text:(row.places||[]).filter(safeColorado).map(p=>[p.name,(p.area||'Colorado')+', CO',p.cuisine||'',p.price||''].join(' | ')).join('\n')})}>Edit or import Colorado restaurants</button>}</details>}</>}
 {error&&<p role="status">{error}</p>}</section>
}
