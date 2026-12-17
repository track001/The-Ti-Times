import {displayTitle,displayProse} from './editorialTypography.js';
import React, {useEffect, useState} from 'react';
import {Star} from 'lucide-react';
import ArticleInsight from './ArticleInsight.jsx';
import {sameDeskURL} from './deskLinks.js';

const DAY = 86400000;
const dateLabel = value => {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString(undefined, {month:'short', day:'numeric', year:'numeric', hour:'numeric', minute:'2-digit'}) : 'Unknown';
};
const tones = {
  security: {color:'#e6ad76', label:'Elevated concern · Regional security'},
  humanitarian: {color:'#e6ad76', label:'High humanitarian concern'},
  diplomacy: {color:'#8ec4a8', label:'Diplomatic development · Monitor'},
  disaster: {color:'#e6ad76', label:'Elevated concern · Emergency'},
  watch: {color:'#a9c9ee', label:'Developing · Monitor'}
};
const validLink = value => { try {return new URL(value).protocol === 'https:';} catch {return false;} };

export default function CurrentEvents({saved=[],onSave}) {
  const [data,setData] = useState(null);
  const [failed,setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(import.meta.env.BASE_URL + 'data/current-events.json', {cache:'no-cache'})
      .then(response => {if(!response.ok) throw new Error('Feed unavailable'); return response.json();})
      .then(value => {if(!Array.isArray(value.stories)) throw new Error('Invalid feed'); if(alive) setData(value);})
      .catch(() => {if(alive) setFailed(true);});
    return () => {alive = false;};
  }, []);
  const now = Date.now();
  const stories = (data?.stories || []).filter(story => validLink(story.url) && Number.isFinite(Date.parse(story.published)) && now - Date.parse(story.published) <= 7 * DAY && Date.parse(story.published) <= now + DAY).slice(0,3);
  const fresh = data?.updated && now - Date.parse(data.updated) < 2 * DAY && data.status !== 'retained';
  return <section aria-label="Current events" style={{maxWidth:1000,margin:'16px auto 28px'}}>
    <header style={{marginBottom:16}}>
      <h2 style={{margin:'0 0 6px'}}>Current Events</h2>
      <p style={{margin:'0 0 8px',opacity:.85}}>Three significant world developments at most, with a focus on the Middle East and broader international news.</p>
      <p className="muted" style={{fontSize:12,margin:0}}>Morning and evening editions · {data?.updated ? 'Last collected: ' + dateLabel(data.updated) : 'Awaiting feed'}</p>
    </header>
    {data && !fresh && <p className="panel" role="status" style={{padding:12,fontSize:13}}>The latest refresh is unavailable or delayed. Recent reports are shown with their original dates.</p>}
    {failed ? <p className="panel" role="status">Current Events is temporarily unavailable. Check back after the next edition.</p> : !data ? <p role="status">Loading the world briefing…</p> : !stories.length ? <p className="panel" role="status">No recent qualifying reports are available. This does not mean conditions are safe.</p> : <div style={{display:'grid',gap:12}}>
      {stories.map(story => {
        const tone = tones[story.kind] || tones.watch;
        const item={...story,category:"Current Events",priority:"informational"};const starred=saved.some(a=>sameDeskURL(a.url,story.url));
        return <article className="panel ti-reading-card" key={story.url} style={{margin:0,padding:"16px 18px","--insight-accent":tone.color}}>
          <div style={{display:'flex',gap:'6px 14px',flexWrap:'wrap',alignItems:'center',fontSize:12,marginBottom:8}}>
            <strong style={{color:tone.color}}>{tone.label}</strong>
            <span className="muted">{story.region}</span>{onSave&&<button className={'icon-button '+(starred?'starred':'')} style={{marginLeft:'auto'}} aria-label={starred?'Remove saved article':'Save article'} aria-pressed={starred} onClick={()=>onSave(item)}><Star size={17} fill={starred?'currentColor':'none'}/></button>}
          </div>
          <h3 style={{fontSize:'1.1rem',lineHeight:1.4,margin:'0 0 8px'}}>{displayTitle(story.title)}</h3>
          <ArticleInsight item={item}/>
          <div style={{display:'flex',flexWrap:'wrap',alignItems:'baseline',gap:'8px 16px',fontSize:13}}>
            <span className="muted">{story.source} · {dateLabel(story.published)}</span>
            
          </div>
        </article>;
      })}
    </div>}
    <p className="muted" style={{fontSize:12,lineHeight:1.6,marginTop:16}}>Labels are editorial context, not official threat levels. Public regional reporting cannot establish anyone's individual safety or location. A pause in updates is not an all-clear. Headlines are collected automatically from established public news sources; open the original article for full context.</p>
  </section>;
}
