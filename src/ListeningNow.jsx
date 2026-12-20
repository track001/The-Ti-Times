import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {Music2,Play,ChevronDown,ExternalLink,Pause,RefreshCw} from 'lucide-react';
import {subscribeAccount,getAccountSnapshot,loadListeningPicks,canEditListeningPicks,saveListeningPicks} from './accountStorage.js';
import {publicEntries,parseDrafts} from './listeningLogic.js';
import './listeningNow.css';

export default function ListeningNow({person,accent}){
  const account=useSyncExternalStore(subscribeAccount,getAccountSnapshot);
  const owner=account.user?.id;
  const [row,setRow]=useState(null),[loadError,setLoadError]=useState(false),[allowed,setAllowed]=useState(false);
  const [open,setOpen]=useState(false),[active,setActive]=useState(null),[drafts,setDrafts]=useState(null),[version,setVersion]=useState(0),[saving,setSaving]=useState(false),[message,setMessage]=useState('');
  const mounted=useRef(false), serial=useRef(0),currentOwner=useRef(owner);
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
    let live=true;setAllowed(false);setDrafts(null);setMessage('');
    if(owner)canEditListeningPicks().then(ok=>{if(live)setAllowed(ok===true);}).catch(()=>{});
    return()=>{live=false;};
  },[owner]);
  const entries=publicEntries(row);
  const selected=entries.find(e=>e.key===active);
  const label=(e,i)=>e.label||e.provider+' pick '+(i+1);
  function edit(){
    if(!row||!allowed)return;
    setVersion(row.version);setDrafts(Array.from({length:3},(_,i)=>({link:entries[i]?.href||'',label:entries[i]?.label||''})));setMessage('');setOpen(true);setActive(null);
  }
  function change(i,field,value){setDrafts(old=>old.map((d,j)=>i===j?{...d,[field]:value}:d));}
  async function publish(e){
    e.preventDefault();if(!drafts||saving||!allowed)return;
    const startOwner=owner;
    try{
      const {keys,labels}=parseDrafts(drafts);setSaving(true);setMessage('');
      const updated=await saveListeningPicks(keys,labels,version);
      if(!mounted.current||currentOwner.current!==startOwner)return;
      const next=Array.isArray(updated)?updated[0]:updated;
      if(next?.version!=null){serial.current++;setRow(next);setLoadError(false);}
      else await refresh();
      setDrafts(null);setMessage('Picks published.');
    }catch(error){if(mounted.current&&currentOwner.current===startOwner)setMessage(error.status?'Could not publish. Refresh picks and try again if they changed elsewhere.':error.message);}
    finally{if(mounted.current)setSaving(false);}
  }
  function toggle(){setOpen(v=>!v);setActive(null);setDrafts(null);setMessage('');}
  return <section className="listening-now" style={{'--listening-accent':accent}} aria-label={person+'’s current song picks'}>
    <button type="button" className="listening-toggle" aria-expanded={open} onClick={toggle}>
      <Music2 size={15} aria-hidden="true"/><span className="listening-toggle-text"><strong>{person}’s Current Rotation</strong><small>{entries.length?label(entries[0],0)+(entries.length>1?' · +'+(entries.length-1):''):loadError?'Unable to load picks':row?'No songs selected yet':'Loading picks…'}</small></span><ChevronDown className={open?'listening-chevron open':'listening-chevron'} size={15} aria-hidden="true"/>
    </button>
    {open&&<div className="listening-body">
      {drafts&&allowed?<form onSubmit={publish} className="listening-form">
        <p>Choose up to three songs. Your links and labels will be visible to anyone visiting this newspaper.</p>
        {drafts.map((d,i)=><fieldset key={i}><legend>Song {i+1}</legend><label>Spotify or YouTube link<input type="text" inputMode="url" maxLength={500} value={d.link} onChange={e=>change(i,'link',e.target.value)} placeholder="https://…" disabled={saving}/></label><label>Song and artist (optional)<input value={d.label} maxLength={100} onChange={e=>change(i,'label',e.target.value)} placeholder="Title · Artist" disabled={saving}/></label></fieldset>)}
        <div className="listening-actions"><button type="submit" disabled={saving}>{saving?'Publishing…':'Publish Picks'}</button><button type="button" disabled={saving} onClick={()=>{setDrafts(null);setMessage('');}}>Cancel</button></div>
      </form>:<>
        {entries.length?<ul>{entries.map((e,i)=><li key={e.key}><button type="button" className="listening-play" aria-label={(active===e.key?'Close player for ':'Play ')+label(e,i)} onClick={()=>setActive(active===e.key?null:e.key)}>{active===e.key?<Pause size={16}/>:<Play size={16}/>}</button><span><strong>{label(e,i)}</strong><small>{e.provider}</small></span><a href={e.href} target="_blank" rel="noopener noreferrer" aria-label={'Open '+label(e,i)+' on '+e.provider}><ExternalLink size={15}/></a></li>)}</ul>:<p>{loadError?'Song picks are temporarily unavailable.':'No songs selected yet.'}</p>}
        {selected&&<><iframe key={selected.key} title={label(selected,entries.indexOf(selected))+' player'} src={selected.embed} className={'listening-frame '+(selected.provider==='YouTube'?'youtube':'spotify')} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/><p className="listening-hint">If playback is unavailable here, open the song on {selected.provider}.</p></>}
        <div className="listening-actions">{allowed&&row&&<button type="button" onClick={edit}>Edit Picks</button>}<button type="button" onClick={refresh}><RefreshCw size={13}/> Refresh</button></div>
      </>}
      {message&&<p role="status" className="listening-message">{message}</p>}
    </div>}
  </section>;
}
