import SavedInputs from './SavedInputs.jsx'
import React,{useEffect,useState} from 'react';
import {noteLength,pianoHash,noteRange,externalMusic,musicPlayback} from './pianoShare.js';
export default function PianoLinks({restoreNotes,notes,range,setRange,onPlay,playing,notice}){
 const [link,L]=useState(''),[message,M]=useState(''),[url,U]=useState(''),[source,S]=useState(null),[start,A]=useState('0'),[end,E]=useState(''),[media,P]=useState(null);
 const duration=noteLength(notes),to=range.end??duration;
 useEffect(()=>{L('');M('')},[notes,range]);
 async function share(){try{const hash=pianoHash(notes,range.start,to),u=new URL(window.location.href);u.search='';u.hash=hash;L(u.href);M('Anyone with this link can read the captured notes. No account data is included.');try{await navigator.clipboard.writeText(u.href);M('Link copied. Anyone with it can read and replay these notes.')}catch{}}catch(e){M(e.message)}}
 function importSource(){P(null);try{const item=externalMusic(url);S(item);A(String(item.start));E(item.end===null?'':String(item.end));M('Source recognized. Set the playback range, then load it.')}catch(e){S(null);M(e.message)}}
 function load(){try{P(musicPlayback(source,start,end));M('Source ready. Playback depends on the hosting service.')}catch(e){P(null);M(e.message)}}
 return <div className="piano-links">
 <h3>Share captured notes</h3><p className="piano-subtle">Equal 0.35-second notes. The start and end times select a clip, not the original performance rhythm.</p>
 {notice&&<p role="status">{notice}</p>}
 <div className="piano-controls"><label>Start (seconds)<input aria-label="Note clip start" type="number" min="0" max={duration} step=".01" value={range.start} onChange={e=>setRange(r=>({...r,start:e.target.value}))}/></label><label>End (seconds)<input aria-label="Note clip end" type="number" min="0" max={duration} step=".01" value={to} onChange={e=>setRange(r=>({...r,end:e.target.value}))}/></label><small>{duration.toFixed(2)} seconds captured</small></div>
 <div className="piano-actions"><button disabled={!notes.length||playing} onClick={()=>{try{const r=noteRange(notes,range.start,to);onPlay(r);M('Playing selected clip.')}catch(e){M(e.message)}}}>Play selected clip</button><button disabled={!notes.length} onClick={share}>Copy share link</button><button disabled={!notes.length} onClick={()=>setRange({start:0,end:null})}>Full sequence</button></div>
 <SavedInputs kind="sketch" label="note clip" title={notes.length+' notes · '+range.start+' to '+to+'s'} value={notes.length?{notes,start:range.start,end:to}:null} disabled={!notes.length||!Number.isFinite(+to)||+to<=+range.start||+to>duration||+range.start<0} restore={v=>{const r=noteRange(v.notes,v.start,v.end);restoreNotes(r.notes);setRange({start:r.start,end:r.end})}}/>
 {link&&<label>Share link<input aria-label="Piano share link" readOnly value={link} onFocus={e=>e.target.select()}/></label>}
 <details className="piano-media"><summary>Practice with an external music link</summary><p>Paste a YouTube video or a public audio file. Existing start/end timestamps are read from the URL. Audio is not automatically transcribed to piano notes.</p>
 <label>Music URL<input type="url" value={url} onChange={e=>{U(e.target.value);S(null);P(null)}} placeholder="https://…"/></label><button disabled={!url.trim()} onClick={importSource}>Read music link</button>
 {source&&<><div className="piano-controls"><label>Source start<input value={start} onChange={e=>{A(e.target.value);P(null)}} placeholder="0 or 1:30"/></label><label>Source end (optional)<input value={end} onChange={e=>{E(e.target.value);P(null)}} placeholder="2:15"/></label></div><button onClick={load}>Load source</button></>}
 <SavedInputs kind="source" label="music link" value={source?{url:source.url,start,end}:null} title={(source?.id||source?.url)+' · '+start+'s'} disabled={(()=>{try{if(!source)return true;musicPlayback(source,start,end);return false}catch{return true}})()} restore={v=>{const item=externalMusic(v.url);musicPlayback(item,v.start,v.end);U(item.url);S(item);A(v.start);E(v.end);P(null)}}/>
 {media&&<>{media.embed&&<iframe title="External music practice video" src={media.embed} referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; fullscreen; picture-in-picture" allowFullScreen loading="lazy"/>}<p><a href={media.link} rel="noopener noreferrer" target="_blank">Open original source at start time</a>{!media.embed&&' · Direct audio opens in a separate player. Timestamp support depends on that player.'}</p><button onClick={()=>P(null)}>Close source</button></>}
 </details>{message&&<p role="status">{message}</p>}
 </div>
}
