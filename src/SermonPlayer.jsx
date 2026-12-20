import React,{useEffect,useState} from 'react';
import {Play,Pin,PinOff,RefreshCw} from 'lucide-react';
import {displayTitle} from './editorialTypography.js';
import {episodeURL,playlistEmbedURL,playlistURL,sermonMedia} from './churchLogic.js';

export default function SermonPlayer({sermon,now,openRequest=0}){
 const media=sermonMedia(sermon,now);
 const [mode,setMode]=useState(null),[pinned,setPinned]=useState(true),[attempt,setAttempt]=useState(0),[standard,setStandard]=useState(false);
 const active=mode==='playlist'?{mode:'playlist',src:playlistEmbedURL,link:playlistURL,label:'Journey message playlist'}:mode==='message'?media:null;
 useEffect(()=>{if(openRequest&&media){setMode('message');setAttempt(n=>n+1)}},[openRequest]);
 const open=which=>{setMode(which);setStandard(false);setAttempt(n=>n+1)};
 const retry=()=>{if(active?.mode!=='live')setStandard(v=>!v);setAttempt(n=>n+1)};
 const frameSrc=active?.src&&(standard&&active.mode!=='live'?active.src.replace('https://www.youtube-nocookie.com/','https://www.youtube.com/'):active.src);
 return <section className={'church-player'+(active&&pinned?' church-player-pinned':'')} aria-label="Sermon video">
  <div className="church-player-head">
   <h3><Play size={18} aria-hidden="true"/> {active?.label||'Watch and take notes'}</h3>
   {active&&<button type="button" className="church-note-button church-player-pin" aria-pressed={pinned} onClick={()=>setPinned(v=>!v)}>{pinned?<PinOff size={15} aria-hidden="true"/>:<Pin size={15} aria-hidden="true"/>}{pinned?'Unpin player':'Pin player'}</button>}
  </div>
  {active?<><div className="church-video-frame"><iframe key={frameSrc+':'+attempt} src={frameSrc} title={active.mode==='playlist'?'Journey Church message playlist':active.mode==='live'?'Journey Church service livestream':displayTitle(sermon.noteTitle||sermon.title)+' sermon video'} allow="encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/></div>
   <div className="church-player-controls">
    <button className="church-note-button" type="button" onClick={retry}><RefreshCw size={14} aria-hidden="true"/> Retry player</button>
    <button className="church-note-button" type="button" onClick={()=>setMode(null)}>Close player</button>
    <a className="church-link" href={active.link} target="_blank" rel="noopener noreferrer">{active.mode==='live'?'Open original stream':'Open YouTube'}</a>
    {mode==='playlist'&&media&&<button className="church-note-button" type="button" onClick={()=>open('message')}>Return to this sermon</button>}
   </div>
   {active.mode==='playlist'&&<p className="church-muted">Select the matching sermon from Journey’s playlist. This is not a verified recording of the selected message.</p>}
   {active.mode==='live'&&<p className="church-muted">Journey’s live player is available only as long as the church keeps the service or replay online.</p>}
  </>:<>
   <p className="church-muted">{media?.mode==='recording'?'Play the verified sermon above your notebook.':media?.mode==='live'?'Open Journey’s official service player above your notebook. The stream or replay depends on Journey.':'The matching recording has not been published or verified yet. You can still take notes, or browse Journey’s official messages.'}</p>
   <div className="church-actions">
    {media&&<button className="church-note-button church-link-primary" type="button" onClick={()=>open('message')}><Play size={17} aria-hidden="true"/>{media.mode==='live'?'Watch live here':'Play sermon here'}</button>}
    <button className="church-note-button" type="button" onClick={()=>open('playlist')}>Browse sermon playlist here</button>
    <a className="church-link" href={episodeURL(sermon.id)} target="_blank" rel="noopener noreferrer">Church Center</a>
   </div>
  </>}
 </section>;
}
