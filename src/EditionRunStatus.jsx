import React,{useEffect,useState} from 'react';
import {nextEditionRun,editionRunTime} from './editionRuns.js';
import './editionRuns.css';

export default function EditionRunStatus({updated}){
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{const tick=()=>setNow(Date.now());const id=setInterval(tick,30000);document.addEventListener('visibilitychange',tick);return()=>{clearInterval(id);document.removeEventListener('visibilitychange',tick)}},[]);
 const next=nextEditionRun(now);
 return <div className="edition-run-status" aria-label="Collection schedule">
  <div><small>Last Run</small>{updated&&Number.isFinite(Date.parse(updated))?<time dateTime={updated}>{editionRunTime(updated)}</time>:<span>Not available</span>}</div>
  <div><small>Next Run</small><time dateTime={new Date(next).toISOString()} title="Next scheduled collection">{editionRunTime(next)}</time></div>
 </div>
}
