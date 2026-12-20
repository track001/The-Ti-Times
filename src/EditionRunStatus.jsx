import React,{useEffect,useState} from 'react';
import {editionSlots} from './editionRuns.js';
import './editionRuns.css';
export default function EditionRunStatus({data,updated}){
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),60000);return()=>clearInterval(id)},[]);
 const slots=editionSlots(now,data?.scheduledRuns);
 const current=slots.filter(s=>s.at<=now).at(-1);
 return <section className="edition-run-status" aria-label="Daily collection schedule">
  <header><strong>Daily Collection</strong><small>{current?'Run '+current.run+' of 2 scheduled today':'Run 1 of 2 upcoming'} · Mountain Time</small></header>
  <div className="edition-run-grid">{slots.map(s=><div key={s.run} className="edition-run-item"><span className={'edition-dot '+(s.status==='Published'?'published':s.status==='Upcoming'?'upcoming':'waiting')} aria-hidden="true"/><div><b>Run {s.run} · {s.time}</b><small>{s.status}</small></div></div>)}</div>
  <small>Scheduled at fixed UTC times; local times shift with daylight saving. {data?.collectionTrigger==='workflow_dispatch'||data?.collectionTrigger==='push'?'Latest collection was an additional refresh. ':''}{!data?.scheduledRuns?.length?'Scheduled completion history begins with the next scheduled collection.':''}</small>
 </section>
}
