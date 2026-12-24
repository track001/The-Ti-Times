import React,{useEffect,useRef,useState} from 'react';
import {getAccountSnapshot,pairRows} from './accountStorage.js';
import './householdTravel.css';

const normalize=s=>String(s).toLowerCase().replace(/[’']s\b/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function selectSections(sections,query){
 const terms=normalize(query).split(' ').filter(Boolean);
 return sections.filter(({title,fields})=>{
  const aliases=title==='Global Entry'?'trusted traveler passid ktn':title==='TSA PreCheck'?'tsa precheck known traveller number ktn':title.startsWith('Ti ·')?'tiana':'';
  const text=normalize([title,aliases,...fields.flat()].join(' '));
  return terms.every(word=>word==='ti'?text.split(' ').includes('ti'):text.includes(word));
 });
}

export default function HouseholdTravel({owner,children}){
 const [record,setRecord]=useState(null),[query,search]=useState(''),[state,setState]=useState('loading');
 const [attempt,retry]=useState(0),sections=useRef([]);
 useEffect(()=>{
  let active=true;
  const lock=()=>{active=false;setRecord(null);search('');setState('locked')};
  const valid=()=>active&&getAccountSnapshot().state==='signed-in'&&getAccountSnapshot().user?.id===owner;
  window.addEventListener('paper-lock',lock);
  window.addEventListener('pagehide',lock);
  pairRows('rpc/paper_travel_record','','POST',{}).then(data=>{
   if(!valid())return;
   if(!Array.isArray(data?.sections)||!data.sections.length){setState('absent');return}
   setRecord(data);setState('ready')
  }).catch(()=>{if(valid())setState('offline')});
  return()=>{active=false;window.removeEventListener('paper-lock',lock);window.removeEventListener('pagehide',lock)};
 },[owner,attempt]);
 const reopen=()=>{setState('loading');retry(n=>n+1)};
 if(state==='absent')return children;
 if(state==='loading')return <p role="status">Loading travel records…</p>;
 if(state==='locked')return <button type="button" onClick={reopen}>Show travel records</button>;
 if(!record)return <><p role="status">Shared records unavailable. <button type="button" onClick={reopen}>Retry shared records</button></p>{children}</>;
 const results=selectSections(record.sections,query);
 const searching=!!query.trim();
 return <section className="ft-card household-travel" aria-label="Shared travel records">
  <div className="ht-heading"><h3>Travel records</h3><button type="button" onClick={()=>{setRecord(null);search('');setState('locked')}}>Hide records</button></div>
  <small>Ti &amp; Cameron · Snapshot from {record.synced} · Changes in Google Docs won’t sync automatically.</small>
  <label>Search travel records<input type="search" placeholder="KTN, Cameron passport, Delta…" value={query} onChange={e=>search(e.target.value)} autoComplete="off" autoCorrect="off" spellCheck={false}/></label>
  <div className="ht-links">{['KTN','Passport','Global Entry'].map(term=><button key={term} type="button" aria-pressed={query===term} onClick={()=>search(term)}>{term}</button>)}{searching&&<button type="button" onClick={()=>search('')}>All sections</button>}</div>
  {!searching&&<details><summary>Jump to a section</summary><div className="ht-links">{results.map(({title},i)=><button type="button" key={title} onClick={()=>{
   const el=sections.current[i];if(!el)return;el.open=true;el.scrollIntoView({block:'start'});el.querySelector('summary')?.focus({preventScroll:true})
  }}>{title}</button>)}</div></details>}
  {searching&&<small role="status">{results.length?results.length+' matching sections':'No matches. Try KTN or a traveler’s name.'}</small>}
  {results.map(({title,fields},i)=><details key={title+query} ref={el=>{sections.current[i]=el}} open={searching||undefined}>
   <summary>{title}</summary><dl>{fields.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </details>)}
  <details><summary>Google Doc &amp; personal vault</summary>{children}</details>
 </section>
}
