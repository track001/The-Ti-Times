import React from 'react';
import {ChevronDown,BookOpen} from 'lucide-react';
import {chipContext,chipContextAsOf,isChipThread,elapsedLabel} from './chipStoryContext.js';
import './storyContext.css';
export {isChipThread,elapsedLabel};
const source=(url,label)=><a href={url} target="_blank" rel="noopener noreferrer">{label}</a>;

export function ChipStoryContext({story}){
 if(!isChipThread(story))return null;
 return <section className="story-context-box" aria-label="AI chip export controls, context">
  <header className="story-context-head"><BookOpen size={18} aria-hidden="true"/><div><h4>How we got here</h4><small>Reviewed {chipContextAsOf}</small></div></header>
  <p>{chipContext.connection} {source('https://apnews.com/article/c9e2cf6aa5d50855eb8328f43faa74f7','AP · congressional hearings')}</p>
  <p className="story-context-note"><strong>What's established and what's alleged:</strong> {chipContext.distinction} {source('https://www.reuters.com/world/asia-pacific/singapore-prosecutors-say-they-have-informed-megaspeed-intent-press-charges-2026-12-28/','Reuters · Dec 28')}</p>
  <details className="story-context-fold"><summary><span>Timeline of the decision <small>2022 to Dec 2026 · 10 milestones</small></span><ChevronDown size={18} aria-hidden="true"/></summary>
   <ol className="story-context-timeline">{chipContext.milestones.map(m=><li key={m.anchor}><div className="story-context-date"><strong>{m.date}</strong><small>{elapsedLabel(m.anchor+'T12:00:00')}</small></div><div className="story-context-event"><h5>{m.title}</h5><p>{m.body}</p><div className="story-context-links">{source(m.url,m.source)}{m.also&&source(m.also.url,m.also.label)}</div></div></li>)}</ol>
  </details>
  <details className="story-context-fold"><summary><span>Who it affects and why</span><ChevronDown size={18} aria-hidden="true"/></summary><dl className="story-context-impact">{chipContext.impacts.map(([name,meaning])=><div key={name}><dt>{name}</dt><dd>{meaning}</dd></div>)}</dl><div className="story-context-links">{source(chipContext.nextSource,'AP · impact analysis')}</div></details>
  <p className="story-context-next"><strong>What to watch next:</strong> {chipContext.next} {source(chipContext.nextSource,'AP · Dec 28')}</p>
 </section>
}
