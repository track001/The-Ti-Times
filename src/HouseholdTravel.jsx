import {travelFieldHref} from './travelFields.js';
import React,{useEffect,useRef,useState} from 'react';
import {getAccountSnapshot,pairRows} from './accountStorage.js';
import './householdTravel.css';
import {BrandLink,serviceFor,travelerColor} from './travelIdentity.jsx';

const normalize=s=>String(s).toLowerCase().replace(/[’']s\b/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const personFor=(title,label='')=>{const t=String(label)+' '+String(title);const ti=/\b(?:ti|tiana)\b/i.test(t),cam=/\bcameron\b/i.test(t);return ti&&cam?'Ti & Cameron':ti?'Ti':cam?'Cameron':'Shared / unlabeled'};
function selectSections(sections,query,person,sort){
 sections=sections.map(s=>({...s,fields:s.fields.filter(([label])=>!person||personFor(s.title,label)===person||personFor(s.title,label)==='Ti & Cameron')})).filter(s=>s.fields.length);
 if(sort==='person')sections.sort((a,b)=>personFor(a.title,a.fields[0]?.[0]).localeCompare(personFor(b.title,b.fields[0]?.[0]))||a.title.localeCompare(b.title));
 if(sort==='service')sections.sort((a,b)=>(serviceFor(a.title)?.name||a.title).localeCompare(serviceFor(b.title)?.name||b.title));
 const terms=normalize(query).split(' ').filter(Boolean);
 return sections.filter(({title,fields})=>{
  const aliases=/Global Entry/i.test(title)?'trusted traveler passid ktn':/TSA PreCheck/i.test(title)?'tsa precheck known traveller number ktn':title.startsWith('Ti ·')?'tiana':'';
  const text=normalize([title,aliases,...fields.flat()].join(' '));
  return terms.every(word=>word==='ti'?text.split(' ').includes('ti'):text.includes(word));
 });
}

export default function HouseholdTravel({owner,children}){
 const [record,setRecord]=useState(null),[query,search]=useState(''),[state,setState]=useState('loading');
 const [attempt,retry]=useState(0),sections=useRef([]),[person,setPerson]=useState(''),[sort,setSort]=useState('document');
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
 const results=selectSections(record.sections,query,person,sort);
 const searching=!!query.trim();
 return <section className="ft-card household-travel" aria-label="Shared travel records">
  <div className="ht-heading"><h3>Travel records</h3><button type="button" onClick={()=>{setRecord(null);search('');setState('locked')}}>Hide records</button></div>
  <small>Ti &amp; Cameron · Snapshot from {record.synced}</small><details><summary>How travel document sync works</summary><p>This is an encrypted snapshot of the shared Google Doc, stored separately from Google and restricted to Ti and Cameron. The newspaper reads the saved snapshot when you open these records. It does not keep a long-lived Google Drive access token or reconnect in the background, so edits in Google Docs do not automatically change this copy. For the latest source, open Google Doc &amp; personal vault below and use the live document or reconnect read-only access. The encrypted snapshot is updated by an authorized import (not by simply signing in); ask for a fresh import after changes; retrying the snapshot only reads the existing saved copy.</p></details>
  <label>Search travel records<input type="search" placeholder="KTN, Cameron passport, Delta, username…" value={query} onChange={e=>search(e.target.value)} autoComplete="off" autoCorrect="off" spellCheck={false}/></label>
  <div style={{display:"flex",flexWrap:"wrap",gap:10}}><label style={{flex:"1 1 135px"}}>Traveler<select value={person} onChange={e=>setPerson(e.target.value)}><option value="">Everyone</option><option>Ti</option><option>Cameron</option><option>Shared / unlabeled</option></select></label><label style={{flex:"1 1 135px"}}>Sort by<select value={sort} onChange={e=>setSort(e.target.value)}><option value="document">Document order</option><option value="person">Person</option><option value="service">Airline / service</option></select></label></div><div className="ht-links">{['KTN','Passport','Global Entry','Username','Password hint'].map(term=><button key={term} type="button" aria-pressed={query===term} onClick={()=>search(term)}>{term}</button>)}{searching&&<button type="button" onClick={()=>search('')}>All sections</button>}</div>
  {!searching&&<details><summary>Jump to a section</summary><div className="ht-links">{results.map(({title},i)=><button type="button" key={title} onClick={()=>{
   const el=sections.current[i];if(!el)return;el.open=true;el.scrollIntoView({block:'start'});el.querySelector('summary')?.focus({preventScroll:true})
  }}>{title}</button>)}</div></details>}
  {searching&&<small role="status">{results.length?results.length+' matching sections':'No matches. Try KTN or a traveler’s name.'}</small>}
  {results.map(({title,fields},i)=><details key={title+query} ref={el=>{sections.current[i]=el}} open={searching||undefined}>
   <summary>{title}</summary>{serviceFor(title)&&<BrandLink service={serviceFor(title)}/>}<dl>{fields.map(([label,value],j)=>{const name=personFor(title,label),href=travelFieldHref(label,value);return <div key={label+j}><dt><span style={{color:travelerColor(name),fontWeight:700}}>{name}</span> · {label}</dt><dd>{/password hint/i.test(label)?<details><summary>Show hint</summary>{value}</details>:href?<a href={href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" style={{textDecoration:'underline',textUnderlineOffset:3,overflowWrap:'anywhere'}}>{value}</a>:value}</dd></div>})}</dl>
  </details>)}
  <details><summary>Google Doc &amp; personal vault</summary>{children}</details>
 </section>
}
