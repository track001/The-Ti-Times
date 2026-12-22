import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {subscribeAccount,getAccountSnapshot,loadListeningPicks,canEditListeningPicks,saveListeningPicks,lookupMusicMetadata} from './accountStorage.js';
import {publicEntries,parseDrafts,parseLink,youtubeSearch,youtubeEmbed} from './listeningLogic.js';
import './listeningNow.css';
const paths={
 Music2:<><path d="M9 18V5l12-2v13"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="18" cy="16" rx="3" ry="2"/></>,
 Play:<path d="m8 5 12 7-12 7z"/>,
 Close:<path d="m6 6 12 12M18 6 6 18"/>,
 ChevronDown:<path d="m6 9 6 6 6-6"/>,
 ExternalLink:<><path d="M13 5h6v6m0-6-9 9"/><path d="M19 13v6H5V5h6"/></>,
 RefreshCw:<><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5 10a7 7 0 0 1 12-5l3 3M4 16l3 3a7 7 0 0 0 12-5"/></>
};
const icon=name=>({size=16,...props})=><svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
const Music2=icon('Music2'),Play=icon('Play'),Close=icon('Close'),ChevronDown=icon('ChevronDown'),ExternalLink=icon('ExternalLink'),RefreshCw=icon('RefreshCw');

// Keep slow frames mounted: an in-app browser can take longer than a normal browser.
function YoutubePlayer({entry,title}){
 const [attempt,setAttempt]=useState(0),[loaded,setLoaded]=useState(false),[slow,setSlow]=useState(false);
 useEffect(()=>{
  const timer=setTimeout(()=>setSlow(true),15000);
  return()=>clearTimeout(timer);
 },[attempt]);
 const alternate=attempt%2===1;
 const src=youtubeEmbed(entry.youtubeId,{origin:window.location.origin,alternate});
 return <div className="listening-embed">
  <iframe key={attempt} title={title+' player'} src={src} className="listening-frame youtube" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" onLoad={()=>setLoaded(true)}/>
  {!loaded&&<p className="listening-hint" role="status">{slow?'Player is taking longer than usual. You can retry or open YouTube.':'Loading player…'}</p>}
  <div className="listening-track-actions">
   {entry.provider!=='YouTube'&&<a className="listening-provider-link" href={entry.youtubeHref} target="_blank" rel="noopener noreferrer"><ExternalLink size={13}/> Open YouTube</a>}
   <button type="button" onClick={()=>{setLoaded(false);setSlow(false);setAttempt(n=>n+1);}}><RefreshCw size={13}/> Retry Player</button>
  </div>
  <p className="listening-hint">Tap play in the video. If it shows an error, retry or open it on YouTube.</p>
 </div>;
}

export default function ListeningNow({person,accent}){
 const account=useSyncExternalStore(subscribeAccount,getAccountSnapshot);
 const owner=account.user?.id;
 const [row,setRow]=useState(null),[loadError,setLoadError]=useState(false),[allowed,setAllowed]=useState(false);
 const [open,setOpen]=useState(false),[active,setActive]=useState(null),[drafts,setDrafts]=useState(null),[version,setVersion]=useState(0),[saving,setSaving]=useState(false),[message,setMessage]=useState('');
 const [lookupState,setLookupState]=useState({});
 const mounted=useRef(false),serial=useRef(0),currentOwner=useRef(owner),cache=useRef(new Map()),lookupGeneration=useRef(0);
 currentOwner.current=owner;
 async function refresh(){
  const id=++serial.current;
  try{const next=await loadListeningPicks();if(mounted.current&&serial.current===id){setRow(next);setLoadError(false);}}
  catch{if(mounted.current&&serial.current===id)setLoadError(true);}
 }
 useEffect(()=>{
  mounted.current=true;refresh();
  const update=()=>{if(document.visibilityState==='visible')refresh();};
  window.addEventListener('focus',update);const timer=setInterval(update,60000);
  return()=>{mounted.current=false;serial.current++;clearInterval(timer);window.removeEventListener('focus',update);};
 },[]);
 useEffect(()=>{
  let live=true;setAllowed(false);setDrafts(null);setMessage('');cache.current.clear();setLookupState({});lookupGeneration.current++;
  if(owner)canEditListeningPicks().then(ok=>{if(live)setAllowed(ok===true);}).catch(()=>{});
  return()=>{live=false;};
 },[owner]);
 function resolve(key,force=false){
  if(!force&&cache.current.has(key))return cache.current.get(key);
  const generation=lookupGeneration.current,startOwner=currentOwner.current;
  setLookupState(old=>({...old,[key]:{loading:true}}));
  const job=lookupMusicMetadata(key).then(x=>({title:typeof x?.title==='string'?x.title.slice(0,100):'',artist:typeof x?.artist==='string'?x.artist.slice(0,120):'',youtubeId:/^[A-Za-z0-9_-]{11}$/.test(x?.youtubeId||'')?x.youtubeId:'',videoTitle:typeof x?.videoTitle==='string'?x.videoTitle.slice(0,180):'',videoStatus:x?.videoStatus||'unavailable'})).catch(()=>({title:'',artist:'',youtubeId:'',videoStatus:'unavailable'})).then(result=>{
   if(mounted.current&&generation===lookupGeneration.current&&currentOwner.current===startOwner){
    setLookupState(old=>({...old,[key]:result}));
    setDrafts(old=>old?.map(d=>parseLink(d.link)?.key===key?{...d,label:d.label||result.title,artist:d.artist||result.artist,videoLink:d.videoLink||(key.startsWith('spotify:')&&result.youtubeId?'https://www.youtube.com/watch?v='+result.youtubeId:'')}:d)||null);
   }
   return result;
  });
  cache.current.set(key,job);return job;
 }
 // Debounce valid pasted URLs; never send incomplete or unapproved links.
 useEffect(()=>{
  if(!drafts||!allowed||saving)return;
  const timer=setTimeout(()=>{for(const d of drafts){const key=parseLink(d.link)?.key;if(key&&(!d.label||!d.artist||(key.startsWith('spotify:')&&!d.videoLink))&&!cache.current.has(key))resolve(key);}},650);
  return()=>clearTimeout(timer);
 },[drafts,allowed,saving]);
 const entries=publicEntries(row);
 const selected=entries.find(e=>e.key===active);
 const title=(e,i)=>e.label||e.provider+' pick '+(i+1);
 const summary=(e,i)=>title(e,i)+(e.artist?' · '+e.artist:'');
 const [order,rank]=useState(null);
 // A partial ranking puts the chosen tracks first and preserves the rest.
 const ranked=order?.length&&drafts?[...order,...[0,1,2].filter(i=>!order.includes(i))].map(i=>drafts[i]):drafts;
 const reordered=Boolean(order?.length||drafts?.some((d,i)=>(parseLink(d.link)?.key||'')!==(entries[i]?.key||'')));
 function edit(){rank(null);
  if(!row||!allowed)return;
  lookupGeneration.current++;cache.current.clear();setLookupState({});
  setVersion(row.version);setDrafts(Array.from({length:3},(_,i)=>({link:entries[i]?.href||'',label:entries[i]?.label||'',artist:entries[i]?.artist||'',note:entries[i]?.note||'',videoLink:entries[i]?.provider==='Spotify'?entries[i]?.youtubeHref||'':''})));setMessage('');setOpen(true);setActive(null);
 }
 function change(i,field,value){
  setDrafts(old=>old.map((d,j)=>{
   if(i!==j)return d;
   if(field==='link'){
    const before=parseLink(d.link)?.key,after=parseLink(value)?.key;
    if(before&&before!==after)return {...d,link:value,label:'',artist:'',note:'',videoLink:''};
   }
   return {...d,[field]:value};
  }));
 }
 async function publish(e){
  e.preventDefault();if(!drafts||saving||!allowed)return;
  const startOwner=owner;
  try{
   parseDrafts(ranked);setSaving(true);setMessage('');
   const completed=await Promise.all(ranked.map(async d=>{
     const key=parseLink(d.link)?.key;
     if(!key||(d.label&&d.artist&&(!key.startsWith('spotify:')||d.videoLink)))return d;
     const found=await resolve(key);return {...d,label:d.label||found.title,artist:d.artist||found.artist,videoLink:d.videoLink||(key.startsWith('spotify:')&&found.youtubeId?'https://www.youtube.com/watch?v='+found.youtubeId:'')};
   }));
   if(!mounted.current||currentOwner.current!==startOwner)return;
   const {keys,labels,artists,notes,videoIds}=parseDrafts(completed);
   if(labels.some(s=>!s))throw Error('A song title is missing. If lookup is unavailable, enter the title manually.');
   const updated=await saveListeningPicks(keys,labels,artists,notes,videoIds,version);
   if(!mounted.current||currentOwner.current!==startOwner)return;
   const next=Array.isArray(updated)?updated[0]:updated;
   if(next?.version!=null){serial.current++;setRow(next);setLoadError(false);}else await refresh();
   setDrafts(null);setMessage('Picks published.');
  }catch(error){if(mounted.current&&currentOwner.current===startOwner)setMessage(error.status?'Could not publish. Refresh picks if they changed elsewhere, then try again.':error.message);}
  finally{if(mounted.current)setSaving(false);}
 }
 function toggle(){if(saving)return;setOpen(v=>!v);setActive(null);setDrafts(null);setMessage('');lookupGeneration.current++;}
 return <section className="listening-now" style={{'--listening-accent':accent}} aria-label={person+'’s current song picks'}>
  <button type="button" className="listening-toggle" aria-expanded={open} onClick={toggle}>
   <Music2 size={16}/><span className="listening-toggle-text"><strong>{person}’s Current Rotation</strong><small>{entries.length?summary(entries[0],0)+(entries.length>1?' · +'+(entries.length-1):''):loadError?'Unable to load picks':row?'No songs selected yet':'Loading picks…'}</small></span><ChevronDown className={open?'listening-chevron open':'listening-chevron'} size={15}/>
  </button>
  {open&&<div className="listening-body">
   {drafts&&allowed?<form onSubmit={publish} className="listening-form">
    <div className="listening-actions listening-publish"><button type="submit" data-reordered={reordered} disabled={saving}>{saving?'Publishing…':'Publish Picks'}</button><button type="button" disabled={saving} onClick={()=>{setDrafts(null);setMessage('');lookupGeneration.current++;}}>Cancel</button></div>
    <p>Paste up to three Spotify or YouTube links. Playback uses YouTube when a matching video is available. Your picks and notes are public.</p>
    <div style={{display:'grid',gap:4}}><button type="button" disabled={saving} onClick={()=>rank(order?null:[])}>{order?'Cancel ranking':'Tap to rank 1, 2, 3'}</button>
    <small>{order?'Tap your choice for #'+(order.length+1)+(order.length?' or publish now. Untapped songs keep their order.':''):'Drag or tap to rank, then publish above.'}</small>
    {drafts.map((d,i)=><button key={i} type="button" draggable={!order&&!saving} style={{textAlign:'left',overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis',minHeight:38}} disabled={saving||order?.includes(i)} onDragStart={e=>e.dataTransfer.setData('text/plain',String(i))} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const v=e.dataTransfer.getData('text/plain');if(!/^[012]$/.test(v)||order||saving)return;let a=drafts.slice();a.splice(i,0,a.splice(+v,1)[0]);setDrafts(a)}} onClick={()=>{if(!order){rank([i]);return}const a=[...order,i];if(a.length===3){setDrafts(a.map(n=>drafts[n]));rank(null)}else rank(a)}}>{order?(order.includes(i)?'#'+(order.indexOf(i)+1):'○'):i+1} · {d.label||d.link||'Empty slot'}</button>)}</div>
    {drafts.map((d,i)=>{
     const key=parseLink(d.link)?.key,status=key?lookupState[key]:null;
     return <fieldset key={i}><legend>Song {i+1}</legend>
      <label>Spotify or YouTube link<input type="text" inputMode="url" maxLength={500} value={d.link} onChange={e=>change(i,'link',e.target.value)} placeholder="https://…" disabled={saving}/></label>
      {key&&<div className="listening-lookup"><span role="status">{status?.loading?'Finding song and matching video…':status?.title&&status?.artist?'Song details found.':status?.title||status?.artist?'Some details were unavailable.':status?'Lookup unavailable. Enter details manually.':''}</span><button type="button" disabled={saving||status?.loading} onClick={()=>resolve(key,true)}><RefreshCw size={12}/> Look Up</button></div>}
      <label>Song Title<input value={d.label} maxLength={100} onChange={e=>change(i,'label',e.target.value)} placeholder="Song title" disabled={saving}/></label>
      <label>Artist or Channel<input value={d.artist} maxLength={120} onChange={e=>change(i,'artist',e.target.value)} placeholder="Artist name" disabled={saving}/></label>
      {key?.startsWith('spotify:')&&<div className="listening-match"><label>YouTube Playback Link<input type="text" inputMode="url" maxLength={500} value={d.videoLink||''} onChange={e=>change(i,'videoLink',e.target.value)} placeholder="https://youtu.be/…" disabled={saving}/></label>
        {d.videoLink?<small>{status?.videoTitle?'Suggested: '+status.videoTitle:'Video linked. You can change it if necessary.'}</small>:<small>{status?.loading?'Looking for a match…':'No automatic match yet. Find the official video, then paste its link.'}</small>}
        <div className="listening-track-actions">{d.label&&<a className="listening-provider-link" href={youtubeSearch(d.label,d.artist)} target="_blank" rel="noopener noreferrer">Find on YouTube</a>}{parseLink(d.videoLink||'')?.provider==='YouTube'&&<a className="listening-provider-link" href={parseLink(d.videoLink).href} target="_blank" rel="noopener noreferrer">Check Match</a>}</div></div>}
      <label>Why I Like It <small>(optional)</small><textarea value={d.note} maxLength={240} rows={2} onChange={e=>change(i,'note',e.target.value)} placeholder="What makes this song special to you?" disabled={saving}/><small className="listening-count">{d.note.length}/240</small></label>
     </fieldset>;
    })}

   </form>:<>
    {entries.length?<ul>{entries.map((e,i)=><li key={e.key} className="listening-track">
     <div className="listening-track-main"><div className="listening-track-icon"><Music2 size={17}/></div><div className="listening-track-details"><strong>{title(e,i)}</strong><small>{e.artist||e.provider}{e.artist?' · '+e.provider:''}</small></div></div>
     {e.note&&<p className="listening-note">{e.note}</p>}
     <div className="listening-track-actions">
      <a className="listening-provider-link" href={e.href} target="_blank" rel="noopener noreferrer"><ExternalLink size={13}/> Open {e.provider}</a>
      {e.embed?<button type="button" className="listening-inline-player" aria-expanded={active===e.key} onClick={()=>setActive(active===e.key?null:e.key)}>{active===e.key?<Close size={13}/>:<Play size={13}/>} {active===e.key?'Close Player':'Play Here'}</button>:e.searchHref&&<a className="listening-provider-link" href={e.searchHref} target="_blank" rel="noopener noreferrer">Find on YouTube</a>}
     </div>
     {selected?.key===e.key&&e.embed&&<YoutubePlayer key={e.youtubeId} entry={e} title={title(e,i)}/>} 
    </li>)}</ul>:<p>{loadError?'Song picks are temporarily unavailable.':'No songs selected yet.'}</p>}
    <div className="listening-actions">{allowed&&row&&<button type="button" onClick={edit}>Edit Picks</button>}<button type="button" onClick={refresh}><RefreshCw size={13}/> Refresh</button></div>
   </>}
   {message&&<p role="status" className="listening-message">{message}</p>}
  </div>}
 </section>;
}

