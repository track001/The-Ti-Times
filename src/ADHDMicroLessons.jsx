import React,{useState} from 'react';
import {BookOpen,Star,ChevronLeft,ChevronRight} from 'lucide-react';
import {sameDeskURL} from './deskLinks.js';
import {ADHD_MICRO_LESSONS,dailyADHDLesson,researchBookmark} from './adhdMicroLessons.js';
import './adhdMicroLessons.css';

export default function ADHDMicroLessons({date,saved=[],onSave}){
 const today=dailyADHDLesson(date);
 const [chosen,setChosen]=useState(null);
 const lesson=ADHD_MICRO_LESSONS.find(item=>item.id===chosen)||today;
 const index=ADHD_MICRO_LESSONS.indexOf(lesson);
 function step(direction){setChosen(ADHD_MICRO_LESSONS[(index+direction+ADHD_MICRO_LESSONS.length)%ADHD_MICRO_LESSONS.length].id)}
 return <section className="adhd-panel adhd-micro" aria-labelledby="adhd-micro-heading">
  <div className="adhd-heading"><div><h3 id="adhd-micro-heading"><BookOpen size={19} aria-hidden="true"/> Daily Neurodiversity Lesson</h3><p>One short lesson a day, with a focus on women and adult experiences.</p></div></div>
  <div className="adhd-micro-toolbar">
   <label>Browse Topics<select value={lesson.id} onChange={e=>setChosen(e.target.value)}>{ADHD_MICRO_LESSONS.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
   <div className="adhd-micro-actions">
    <button type="button" onClick={()=>step(-1)} aria-label="Previous topic"><ChevronLeft size={16}/></button>
    <button type="button" onClick={()=>{setChosen(null)}} aria-pressed={lesson.id===today.id}>Today's Lesson</button>
    <button type="button" onClick={()=>step(1)} aria-label="Next topic"><ChevronRight size={16}/></button>
   </div>
  </div>
  <article className="adhd-micro-card" key={lesson.id}>
   <div className="adhd-micro-meta"><small>{lesson.group} · 2 min read</small><small>{lesson.id===today.id?'Daily lesson · '+date:'From the topic library'}</small></div>
   <h4>{lesson.title}</h4>
   <p className="adhd-micro-meaning">{lesson.meaning}</p>
   <div className="adhd-micro-example"><strong>What It Can Look Like</strong><p>{lesson.example}</p></div>
   <div className="adhd-micro-evidence"><strong>What Research Says</strong><span>{lesson.level}</span></div>
   <p>{lesson.research}</p>
   <details className="adhd-micro-expand"><summary>Evidence, Limitations, and Sources ({lesson.sources.length})</summary>
    <p>{lesson.nuance}</p>
    <div className="adhd-micro-sources">{lesson.sources.map(source=>{
      const starred=saved.some(item=>sameDeskURL(item.url,source.url));
      return <div className="adhd-micro-source" key={source.url}><div><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a><small>{source.authors}{source.year?' · '+source.year:''} · {source.type}</small><small>{source.scope}</small></div>{onSave&&<button type="button" aria-label={(starred?'Remove saved source: ':'Save source: ')+source.title} aria-pressed={starred} onClick={()=>onSave(researchBookmark(source))}><Star size={16} fill={starred?'currentColor':'none'} aria-hidden="true"/></button>}</div>
    })}</div>
   </details>
   <details className="adhd-micro-expand"><summary>A Moment to Reflect</summary><p>{lesson.reflection}</p><small>Optional. No response is collected here.</small></details>
  </article>
  <p className="adhd-muted">Curated educational lessons, not personal medical advice or a diagnostic checklist. Women-focused findings are identified; other studies may include mixed samples. Revisit any topic when you like.</p>
 </section>
}
