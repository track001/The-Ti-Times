import PublisherPage from './PublisherPage.jsx';
import React from 'react';
import {ChevronDown} from 'lucide-react';
import {ReadingActions,useReadingProgress} from './ReadingProgress.jsx';
import reviewed from './localNewsReviewed.json';

const DAY=86400000;
const safe=value=>{try{return new URL(value).protocol==='https:'}catch{return false}};
const isCrash=r=>/(hobby lobby|wheat ridge.*store|store.*wheat ridge)/i.test(r.title)&&/crash|driver/i.test(r.title);
const words=r=>new Set((r.title.toLowerCase().match(/[a-z0-9]{4,}/g)||[]).filter(w=>!['colorado','denver','after','from','with','says','news','people','report','reports'].includes(w)));
const same=(a,b)=>{
 if(a.url===b.url||(isCrash(a)&&isCrash(b)))return true;
 const x=words(a),y=words(b),n=[...x].filter(w=>y.has(w)).length;
 return n>=3&&n/Math.max(1,Math.min(x.size,y.size))>=.65;
};
export function localStories(data,now=Date.now()){
 const eligible=r=>r&&typeof r.title==='string'&&r.title&&r.source&&safe(r.url)&&r.rank>=2&&Number.isFinite(Date.parse(r.published))&&now-Date.parse(r.published)<=3*DAY&&Date.parse(r.published)<=now+3600000;
 const manual=reviewed.filter(eligible);
 const auto=(Array.isArray(data?.localStories)?data.localStories:[]).filter(eligible).filter(r=>!manual.some(m=>same(m,r)));
 const selected=[...manual,...auto.sort((a,b)=>b.rank-a.rank||Date.parse(b.published)-Date.parse(a.published))].slice(0,3);
 const list=selected.sort((a,b)=>b.rank-a.rank||Date.parse(b.published)-Date.parse(a.published));
 return list.filter((r,i)=>!list.slice(0,i).some(x=>same(x,r))).slice(0,3);
}
export default function LocalNews({data,full=false}){
 const reading=useReadingProgress(),stories=localStories(data).filter(reading.visible);
 if(!stories.length)return null;
 const [lead,...extra]=stories;
 const card=story=><article key={story.url} className="priority-brief-story">
   <div className="priority-brief-meta"><strong>{story.kind}</strong><span>{story.location?story.location+' · ':''}{new Date(story.published).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'America/Denver'})} · {story.source}</span></div>
   <details className="priority-brief-detail" open={full||undefined}><summary><span>{story.title}</span><ChevronDown size={17} aria-hidden="true"/></summary>
    <div className="priority-brief-context">
     {story.eventDate&&<small className="muted">Event: {story.eventDate}</small>}
     {story.summary&&<p>{story.summary}</p>}
     {Array.isArray(story.details)&&story.details.map(p=><p key={p}>{p}</p>)}
     <PublisherPage item={story}/><a href={story.url} target="_blank" rel="noopener noreferrer">Read source</a>
     {(story.sources||[]).filter(x=>safe(x.url)).map(x=><p key={x.url}><a href={x.url} target="_blank" rel="noopener noreferrer">{x.label}</a></p>)}
    </div>
   </details>
   <ReadingActions item={story}/>
 </article>;
 return <section className="panel priority-brief" aria-label="Colorado and local news">
   <header className="priority-brief-header"><h2>Colorado &amp; Local News</h2></header>
   {card(lead)}
   {extra.length>0&&(full?<div className="priority-brief-list">{extra.map(card)}</div>:<details className="priority-brief-more"><summary><span>{extra.length} more significant local {extra.length===1?'story':'stories'}</span><ChevronDown size={17} aria-hidden="true"/></summary><div className="priority-brief-list">{extra.map(card)}</div></details>)}
 </section>;
}
