import React,{useEffect,useState} from 'react';
import {Star} from 'lucide-react';
import {sameDeskURL} from './deskLinks.js';
import {displayTitle,displayProse} from './editorialTypography.js';
import './socialPulse.css';

const DAY=86400000,lanes=['All','Culture & entertainment','Technology & AI','Everyday life','Public conversation'];
const validLink=u=>{try{const p=new URL(u);return p.protocol==='https:'&&!p.username&&!p.password}catch{return false}};
const recent=(r,days)=>{const time=Date.parse(r.published);return Number.isFinite(time)&&time<=Date.now()+3600000&&time>=Date.now()-days*DAY};
const dateLabel=value=>{const d=new Date(value);return Number.isFinite(d.getTime())?d.toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'Not collected yet'};
const query=r=>r.topic||r.title;
function DiscussionLinks({row}){
 const q=encodeURIComponent(query(row));
 return <div className="pulse-discussion-links"><a href={'https://x.com/search?q='+q+'&src=typed_query&f=live'} target="_blank" rel="noopener noreferrer">Discuss on X</a><a href={'https://www.reddit.com/search/?q='+q+'&sort=relevance&t=week'} target="_blank" rel="noopener noreferrer">Find Reddit discussions</a></div>
}
function MoreSources({row}){
 const links=(Array.isArray(row.related)?row.related:[]).filter(x=>validLink(x.url)&&x.title&&x.source).slice(0,3);
 if(!links.length)return null;
 return <details className="pulse-sources"><summary>Related reporting ({links.length})</summary><ul>{links.map(x=><li key={x.url}><a href={x.url} target="_blank" rel="noopener noreferrer">{displayTitle(x.title)}</a><small>{x.source}</small></li>)}</ul></details>
}
export default function SocialPulse({saved=[],onSave}){
 const [data,D]=useState(null),[error,E]=useState(false),[lane,L]=useState('All');
 useEffect(()=>{let live=true;fetch(import.meta.env.BASE_URL+'data/social-pulse.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Unavailable');return r.json()}).then(v=>{if(!Array.isArray(v.discussions)||!Array.isArray(v.searches))throw Error('Invalid');if(live)D(v)}).catch(()=>{if(live)E(true)});return()=>{live=false}},[]);
 const discussions=(data?.discussions||[]).filter(r=>validLink(r.url)&&r.title&&recent(r,4));
 const searches=(data?.searches||[]).filter(r=>r.title&&recent(r,2));
 const filtered=discussions.filter(r=>lane==='All'||r.lane===lane);
 return <section aria-label="Social Pulse" className="pulse-page">
  <header className="pulse-head"><h2>Social Pulse</h2><p>Culture, technology, everyday trends, and the public conversations worth catching up on.</p></header>
  <div className="pulse-section-head"><h3>What people are talking about</h3><small>{data?.discussionUpdated?'Collected '+dateLabel(data.discussionUpdated):'Reviewed reports · original dates'}{data?.discussionStatus==='retained'?' · latest refresh unavailable':''}</small></div>
  <div className="pulse-filters" role="group" aria-label="Filter public discussions">{lanes.map(x=><button type="button" key={x} aria-pressed={x===lane} onClick={()=>L(x)}>{x}</button>)}</div>
  {error?<p role="status">Social Pulse is temporarily unavailable.</p>:!data?<p role="status">Loading Social Pulse…</p>:!filtered.length?<p role="status">No qualifying recent discussions in this view.</p>:<div className="pulse-list">{filtered.map(r=>{
   const starred=saved.some(a=>sameDeskURL(a.url,r.url));
   return <article className="panel pulse-card" key={r.url}>
    <div className="pulse-meta"><span className="pulse-lane">{r.lane}</span><span>{r.evidence||'Reported discussion'}</span>{onSave&&<button type="button" className={'icon-button '+(starred?'starred':'')} aria-label={starred?'Remove saved article':'Save article'} aria-pressed={starred} onClick={()=>onSave({...r,category:'Current Events',priority:'informational'})}><Star size={17} fill={starred?'currentColor':'none'}/></button>}</div>
    <h3>{displayTitle(r.title)}</h3>{r.summary&&<p>{displayProse(r.summary)}</p>}
    <div className="pulse-source"><a href={r.url} target="_blank" rel="noopener noreferrer">{r.source} · Read report</a><small>{dateLabel(r.published)}</small></div>
    <MoreSources row={r}/><DiscussionLinks row={r}/>
   </article>
  })}</div>}
  <div className="pulse-section-head pulse-search-head"><h3>Searches gaining attention</h3><small>{data?.searchUpdated?'Collected '+dateLabel(data.searchUpdated):'Awaiting first Google Trends collection'}{data?.searchStatus==='retained'?' · retained snapshot':''}</small></div>
  <p className="pulse-note">Google Trends · U.S. search activity, not social media engagement.</p>
  {searches.length?<div className="pulse-list">{searches.map((r,i)=><article className="panel pulse-card pulse-search" key={r.title+i}><div className="pulse-meta"><span className="pulse-lane">Search trend</span>{r.traffic&&<span>Approx. {r.traffic} searches</span>}<small>Started {dateLabel(r.published)}</small></div><h3>{displayTitle(r.title)}</h3><MoreSources row={r}/><DiscussionLinks row={r}/></article>)}</div>:<p className="pulse-note">No recent search trends with qualifying reporting have been collected yet.</p>}
  <div className="pulse-platforms"><a href="https://x.com/explore/tabs/trending" target="_blank" rel="noopener noreferrer">X Trending</a><a href="https://trends.google.com/trending?geo=US" target="_blank" rel="noopener noreferrer">Google Trends</a><a href="https://www.reddit.com/r/popular/" target="_blank" rel="noopener noreferrer">Reddit Popular</a></div>
  <p className="pulse-note">Morning and evening editions. Discussion cards are based on reporting, not a live ranking of tweets or a poll. Platform links open the actual conversation; no social account is connected to your newspaper.</p>
 </section>
}
