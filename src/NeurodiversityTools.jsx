import React,{useEffect,useState} from 'react';
import {Brain,BookOpen,Copy,Star} from 'lucide-react';
import {SCREENERS,screeningScore} from './neurodiversityLogic.js';
import {sameDeskURL} from './deskLinks.js';
import './neurodiversity.css';
const pubmed=id=>'https://pubmed.ncbi.nlm.nih.gov/'+id+'/';
function Screening(){
 const [id,setId]=useState('aq'),[answers,setAnswers]=useState(Array(10).fill('')),[note,setNote]=useState(''),[status,setStatus]=useState('');
 const form=SCREENERS[id],score=screeningScore(id,answers);
 const change=next=>{setId(next);setAnswers(Array(SCREENERS[next].count).fill(''));setStatus('')};
 const clear=()=>{setAnswers(Array(form.count).fill(''));setNote('');setStatus('Answers cleared.')};
 const copy=async()=>{try{await navigator.clipboard.writeText([form.name,new Date().toLocaleDateString(),...answers.map((a,i)=>'Item '+(i+1)+': '+(a||'Unanswered')),score===null?'Incomplete screening':'Screening score: '+score+'/'+form.count,'Reflection: '+note,'Not a diagnosis.'].join('\n'));setStatus('Copied. Paste into your private journal or a note for your clinician.')}catch{setStatus('Clipboard unavailable. You can select and copy your reflection manually.')}};
 return <div className="nd-screen-body">
  <p>Use the published questionnaires as a starting point for a conversation with a clinician. They cannot confirm or rule out either condition. There is no combined AuDHD score.</p>
  <div className="nd-tabs">{Object.entries(SCREENERS).map(([key,item])=><button key={key} type="button" aria-pressed={id===key} onClick={()=>change(key)}>{item.name}</button>)}</div>
  <div className="nd-form-instructions"><a href={form.url} target="_blank" rel="noreferrer">Open the original {id==='aq'?'AQ-10':'ASRS'} questionnaire (PDF)</a><small>{form.source}. Read each numbered question in the original form and select your corresponding answer below.</small></div>
  <div className="nd-answers">{answers.map((a,i)=><label key={id+'-'+i}>Item {i+1}<select aria-label={'Question '+(i+1)} value={a} onChange={e=>{setAnswers(prev=>prev.map((x,j)=>j===i?e.target.value:x));setStatus('')}}><option value="">Select response</option>{form.options.map(x=><option key={x}>{x}</option>)}</select></label>)}</div>
  <div className="nd-score" aria-live="polite">{score===null?<strong>{answers.filter(Boolean).length} of {form.count} answered</strong>:<><strong>Screening score: {score}/{form.count}</strong><p>{form.guidance} {score<form.threshold?'A lower score does not exclude a condition.':'A higher score does not establish a diagnosis.'}</p></>}</div>
  <details className="nd-reflect"><summary>Masking and everyday experiences</summary><p>The Camouflaging Autistic Traits Questionnaire (CAT-Q) measures reported social camouflaging, not autism itself. <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6394586/" target="_blank" rel="noreferrer">Read the validation study and questionnaire.</a></p><label>Optional reflection<textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={4000} rows={4} placeholder="Examples from childhood and adulthood, sensory experiences, routines, social energy, or things that help…"/></label></details>
  <div className="nd-actions"><button type="button" onClick={copy} disabled={!answers.some(Boolean)&&!note.trim()}><Copy size={15}/> Copy for My Journal</button><button type="button" onClick={clear}>Clear Answers</button></div>
  <small className="adhd-muted">Answers stay in this open panel only. Nothing is sent, stored, or saved automatically. Copying is optional and places plain text on your device clipboard.</small><p role="status" className="adhd-muted">{status}</p>
 </div>
}
function ResearchWatch({saved=[],onSave}){
 const [data,setData]=useState(null),[error,setError]=useState(false),[wide,setWide]=useState(false);
 useEffect(()=>{let active=true; const refresh=()=>fetch(import.meta.env.BASE_URL+'data/neurodiversity-research.json',{cache:'no-store',signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{if(active){setData(d);setError(false)}}).catch(()=>{if(active)setError(true)});refresh();const t=setInterval(refresh,300000);return()=>{active=false;clearInterval(t)}},[]);
 const rows=(data?.items||[]).filter(x=>/^\d+$/.test(x.id)&&x.title&&x.date);
 return <section className="adhd-panel nd-watch"><div className="adhd-heading"><div><h3><BookOpen size={19}/> Research Watch</h3><p>Recent PubMed-indexed publications on ADHD, autism, and co-occurrence, prioritizing adult and women-focused research.</p></div></div>
 <small className="adhd-muted">{data?.checkedAt?'Last checked: '+data.checkedAt.slice(0,10):error?'Research feed unavailable.':'Checking for publications…'}{data?.status==='retained'||error&&rows.length?' · Showing previously collected papers':''}</small>
 <div className="nd-research-list">{rows.slice(0,wide?rows.length:3).map(r=>{const url=pubmed(r.id),starred=saved.some(x=>sameDeskURL(x.url,url));return <article className="adhd-read" key={r.id}><div className="adhd-heading"><small>{r.date} · {r.topic}</small>{onSave&&<button type="button" aria-label={(starred?'Remove saved research: ':'Save research: ')+r.title} aria-pressed={starred} onClick={()=>onSave({url,title:r.title,headline:r.title,category:'ADHD',source:r.journal,published:r.date,summary:r.note||r.type||'Publication indexed in PubMed',kind:'article',priority:'learning',manual:true})}><Star size={17} fill={starred?'currentColor':'none'}/></button>}</div><a href={url} target="_blank" rel="noreferrer" className="adhd-read-title">{r.title}</a><small>{r.journal}{r.type?' · '+r.type:''}</small>{r.note&&<p>{r.note}</p>}</article>})}</div>
 {rows.length>3&&<button type="button" onClick={()=>setWide(!wide)}>{wide?'Show Fewer Papers':'Show All '+rows.length+' Papers'}</button>}
 <p className="adhd-muted">Sorted by publication date, not popularity. Publication types differ, and individual studies do not establish a diagnosis or treatment recommendation.</p>
 <a href="https://pubmed.ncbi.nlm.nih.gov/?term=autism+ADHD+adult+women&sort=date" target="_blank" rel="noreferrer">Browse more on PubMed</a>
 </section>
}
export default function NeurodiversityTools({saved,onSave}){
 const [open,setOpen]=useState(false);
 return <><section className="adhd-panel nd-intro"><div className="adhd-heading"><div><h3><Brain size={19}/> Autism &amp; AuDHD</h3><p>AuDHD is an informal term for co-occurring autism and ADHD, not a separate clinical diagnosis. Both can be present in one person, and shared traits can also have other explanations.</p></div></div><a href="https://pubmed.ncbi.nlm.nih.gov/32448170/" target="_blank" rel="noreferrer">Expert consensus on co-occurring ADHD and autism</a><details className="nd-assessment" onToggle={e=>setOpen(e.currentTarget.open)}><summary>Self-Reflection &amp; Screening</summary>{open&&<Screening/>}</details></section><ResearchWatch saved={saved} onSave={onSave}/></>;
}
