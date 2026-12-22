import {MealPlan} from './MealPlan.jsx'
import React from 'react';
import {monthlyMichelinPick} from './michelinSpotlight.js';
import './michelinSpotlight.css';

export default function MichelinSpotlight(){
 const now=new Date(),p=monthlyMichelinPick(now),month=new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'America/Denver'}).format(now);
 const maps='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.name+' '+p.city+' Colorado');
 return <section className="michelin-spotlight">
  <div className="michelin-heading"><h3>Monthly Michelin pick</h3><span>{month}</span></div>
  <details className="dining-card michelin-card">
   <summary className="dining-summary">
    <div className="michelin-preview-head"><span className="michelin-star" aria-label={p.stars+' Michelin '+(p.stars===1?'star':'stars')}>{'✦'.repeat(p.stars)}</span><div><h3>{p.name}</h3><div className="dining-meta">{p.cuisine} · {p.city}</div><div className="michelin-star-caption">{p.stars} Michelin {p.stars===1?'star':'stars'}</div></div><span className="michelin-chevron" aria-hidden="true">⌄</span></div>
    <p className="dining-vibe">{p.why}</p>
    <div className="michelin-highlight-preview"><span className="michelin-preview-label">Inspector highlights</span><div className="dining-preview">{p.highlights.map(([dish])=><span key={dish}>{dish}</span>)}</div></div>
   </summary>
   <div className="dining-expanded"><MealPlan place={p}/>
    <div className="dining-menu-title"><h4>What caught Michelin’s attention</h4><span>Past menu highlights</span></div>
    <div className="michelin-dishes">{p.highlights.map(([dish,description])=><div className="dining-dish" key={dish}><div><strong>{dish}</strong><p>{description}</p></div></div>)}</div>
    <p className="dining-helper">{p.note} Dishes are examples from previous Michelin commentary, not a guarantee of availability.</p>
    <div className="dining-actions"><a href={p.guide} target="_blank" rel="noreferrer">Michelin Guide ({p.stars} {p.stars===1?'star':'stars'} in 2026)</a><a href={p.website} target="_blank" rel="noreferrer">Restaurant website</a><a href={maps} target="_blank" rel="noreferrer">Photos &amp; reviews</a></div>
   </div>
  </details>
 </section>
}
