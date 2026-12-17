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
   setMessage('Copied. Share it wherever you choose.');
  }catch{setMessage('Clipboard unavailable. You can select and copy the insight or question manually.')}
 }
 return <section className="panel together-today" style={{'--together-accent':accent}} aria-label="Better together daily relationship learning">
  <header className="together-heading"><div><h2>Better together</h2><p className="together-subtitle">One small insight and a conversation starter. No pressure to answer.</p></div><span className="together-kind">{offset===0?'Today’s insight':'Another insight'}</span></header>
  <div className="together-content" key={card.id}>
   <span className="together-topic">{card.topic} · {card.kind}</span>
   <h3>{card.title}</h3>
   <p>{card.insight}</p>
   <p><strong>Try together:</strong> {card.tryIt}</p>
   <div className="together-question"><small>OPTIONAL REFLECTION</small><p>{card.question}</p></div>
   <details className="together-details"><summary>Reflect privately or read more</summary>
    <label htmlFor="together-response">Your thoughts (optional, not saved)</label>
    <textarea id="together-response" value={response} onChange={e=>{setResponse(e.target.value);setMessage('')}} rows={3} maxLength={1200} placeholder="For yourself, or copy to share when you choose."/>
    <p className="together-source-title">Sources</p><ul>{card.sources.map(id=><li key={id}><a href={SOURCES[id].url} target="_blank" rel="noopener noreferrer">{SOURCES[id].name} ↗</a></li>)}</ul>
   </details>
   <div className="together-actions"><button className="together-copy" type="button" onClick={copy}>Copy to share</button><button type="button" onClick={()=>browse((offset+1)%TOGETHER_CARDS.length)}>Another insight ›</button>{offset!==0&&<button type="button" onClick={()=>browse(0)}>Back to today</button>}</div>
   {message&&<p className="together-feedback" role="status">{message}</p>}
  </div>
 </section>;
}
