import React,{useEffect,useState} from 'react';
import {TOGETHER_CARDS,SOURCES,localDay,cardIndex,shareText} from './togetherToday.js';
import './togetherToday.css';
export default function TogetherToday({accent='#cf9290'}){
 const [day,setDay]=useState(()=>localDay()),[offset,setOffset]=useState(0),[response,setResponse]=useState(''),[message,setMessage]=useState('');
 const card=TOGETHER_CARDS[cardIndex(day,offset)];
 useEffect(()=>{
  const update=()=>setDay(localDay());
  const timer=setInterval(update,60000);
  document.addEventListener('visibilitychange',update);window.addEventListener('focus',update);
  return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update);window.removeEventListener('focus',update)};
 },[]);
 useEffect(()=>{setOffset(0);setResponse('');setMessage('')},[day]);
 function browse(next){setOffset(next);setResponse('');setMessage('')}
 async function copy(){
  const value=shareText(card,response);
  try{
   if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');
   await navigator.clipboard.writeText(value);
   setMessage('Copied.');
  }catch{setMessage('Could not copy automatically. Select the reading to copy it manually.')}
 }
 return <section className="panel together-today" style={{'--together-accent':accent}} aria-label="Understanding each other">
  <header className="together-heading"><h2>Understanding each other</h2>{offset===0&&<small className="together-kind">{new Date(day*86400000).toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric'})}</small>}</header>
  <div className="together-content" key={card.id}>
   <span className="together-topic">{card.label||card.topic}</span>
   <h3>{card.title}</h3>
   <p>{card.insight}</p>
   {card.groups&&<div className="together-groups">{card.groups.map(group=><div className="together-group" key={group.name}><strong>{group.name}</strong><p>{group.detail}</p></div>)}</div>}
   <p><strong>In practice:</strong> {card.tryIt}</p>
   <div className="together-question"><small>Something to discuss</small><p>{card.question}</p></div>
   <details className="together-details"><summary>Notes and sources</summary>
    <label htmlFor="together-response">Your notes (not saved)</label>
    <textarea id="together-response" value={response} onChange={e=>{setResponse(e.target.value);setMessage('')}} rows={3} maxLength={1200} placeholder="Write a note…"/>
    {card.sources.includes('review')&&<p className="together-evidence">The Enneagram is a personality framework; research on its reliability and validity is mixed.</p>}
    <p className="together-source-title">Sources</p><ul>{card.sources.map(id=><li key={id}><a href={SOURCES[id].url} target="_blank" rel="noopener noreferrer">{SOURCES[id].name} ↗</a></li>)}</ul>
   </details>
   <div className="together-actions"><button className="together-copy" type="button" onClick={copy}>{response.trim()?'Copy reading and note':'Copy reading'}</button><button type="button" onClick={()=>browse((offset+1)%TOGETHER_CARDS.length)}>Next reading ›</button>{offset!==0&&<button type="button" onClick={()=>browse(0)}>Back to today</button>}</div>
   {message&&<p className="together-feedback" role="status">{message}</p>}
  </div>
 </section>;
}

