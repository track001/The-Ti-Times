import React,{useState,useEffect,useSyncExternalStore} from 'react'
import {Atom,BookOpen,Church,Heart,Landmark,Network,Shield,Cpu,CheckCircle2} from 'lucide-react'
import {accountStorage,subscribeAccount,getAccountSnapshot} from './accountStorage.js'
import {COURSES,applyQubitGate,probabilityOne} from './learningTracksData.js'
import './learningTracks.css'
const icons={atom:Atom,book:BookOpen,church:Church,heart:Heart,landmark:Landmark,network:Network,shield:Shield,cpu:Cpu}
const colors={atom:'#b5a2f5',book:'#e6b6c7',church:'#e6c08c',heart:'#f0aaba',landmark:'#e9c37c',network:'#8ddbc9',shield:'#8fbce9',cpu:'#b2c7f4'}
export function StudyNavigation({items,value,onChange,label}){
 return <nav className="study-navigation" aria-label={label}>{items.map(([id,title,icon])=>{const Icon=icons[icon]||BookOpen;return <button type="button" key={id} aria-pressed={value===id} onClick={()=>onChange(id)} style={{'--track-color':colors[icon]}}><Icon size={19} aria-hidden="true"/>{title}</button>})}</nav>
}
function Qubit(){
 const [state,S]=useState([1,0]),[gates,G]=useState([]),[measurement,M]=useState(null)
 const p=probabilityOne(state),vals=[1-p,p]
 function gate(g){S(s=>applyQubitGate(s,g));G(v=>[...v,g].slice(-12));M(null)}
 function measure(){const v=Math.random()<p?1:0;S(v?[0,1]:[1,0]);M(v);G(g=>[...g,'Measure'].slice(-12))}
 return <section className="study-experiment"><h3>Try a real-amplitude qubit</h3><p>Apply H (superposition), X (flip), or Z (phase). Two H gates return the original state. This is an ideal one-qubit simulator.</p>
 <div className="study-probabilities">{vals.map((v,i)=><div key={i}><strong>{'|'+i+'⟩'}</strong><div className="study-meter"><span style={{width:(v*100)+'%',background:i?'#b8a0f9':'#82dbce'}}/></div><span>{Math.round(v*100)}%</span><small>Amplitude {state[i].toFixed(3)}</small></div>)}</div>
 <div className="study-actions">{['H','X','Z'].map(g=><button key={g} onClick={()=>gate(g)}>{g} gate</button>)}<button onClick={measure}>Measure</button><button onClick={()=>{S([1,0]);G([]);M(null)}}>Reset</button></div><p role="status">{measurement!==null?'Measured '+measurement+'. The state is now definite.':gates.length?'Circuit: '+gates.join(' · '):'Starting in |0⟩.'}</p></section>
}
function Ledger(){
 const [loan,L]=useState(0)
 return <section className="study-experiment"><h3>Move money through a ledger</h3><p>Fictional bank: issue a loan, then repay principal. Watch equal entries appear on both sides. This model omits interest, settlement, capital, and other constraints.</p>
 <div className="study-ledger"><div><small>Bank asset</small><strong>{'$'+loan}</strong><span>Loan outstanding</span></div><div><small>Bank liability</small><strong>{'$'+loan}</strong><span>Matching deposit</span></div></div>
 <div className="study-actions"><button onClick={()=>L(v=>v+100)}>Issue $100 loan</button><button disabled={loan===0} onClick={()=>L(v=>Math.max(0,v-100))}>Repay $100</button><button onClick={()=>L(0)}>Reset</button></div><p role="status">Both sides balance in this simplified example.</p></section>
}
export function StudyCourse({course}){
 const c=COURSES[course],auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot),identity=auth.state==='signed-in'&&!auth.diningOnly?auth.user?.id||'guest':'guest'
 return <CourseView key={course+':'+identity} course={course} c={c} privateAccount={identity!=='guest'}/>
}
function CourseView({course,c,privateAccount}){
 const key='ti-study-course-'+course
 const [index,I]=useState(0),[answer,A]=useState(null),[savingError,E]=useState(false)
 const [progress,P]=useState(()=>{try{return privateAccount?JSON.parse(accountStorage.getItem(key)||'{}'):{}}catch{return {}}})
 const l=c.lessons[index], mastered=c.lessons.filter((_,i)=>progress[i]?.correct).length
 function select(i){I(i);A(null)}
 function respond(i){A(i);const old=progress[index]||{};const next={...progress,[index]:{attempts:(old.attempts||0)+1,correct:old.correct||i===l[6]}};P(next);if(privateAccount)accountStorage.setItem(key,JSON.stringify(next)).then(ok=>E(!ok))}
 return <section className="study-course panel" style={{'--track-color':c.theme}}><header><h2>{c.title}</h2><p>{c.intro}</p><div className="study-progress"><progress max={c.lessons.length} value={mastered}/><small>{mastered} of {c.lessons.length} mastered · {privateAccount?'Signed-in progress':'Sign in to keep progress'}</small></div></header>
 <div className="study-timeline" aria-label="Choose a lesson">{c.lessons.map((lesson,i)=><button key={lesson[0]} type="button" aria-pressed={index===i} onClick={()=>select(i)}><span>{lesson[0]}</span><strong>{lesson[1]}</strong>{progress[i]?.correct&&<CheckCircle2 size={15} aria-label="Mastered"/>}</button>)}</div>
 <article className="study-reading"><h3>{l[1]}</h3><p>{l[2]}</p><details key={index} className="study-fold"><summary>See how this works in practice</summary><p>{l[3]}</p></details><a target="_blank" rel="noopener noreferrer" href={l[8]}>Read the source</a></article>
 {(course==='quantum'||course==='bank')&&<details className="study-fold"><summary>{course==='quantum'?'Experiment with a qubit':'Try a loan and repayment'}</summary>{course==='quantum'?<Qubit/>:<Ledger/>}</details>}
 <details key={"quiz"+index} className="study-fold"><summary>Try a question</summary><div className="study-question"><p>{l[4]}</p><div className="study-answers">{l[5].map((option,i)=><button key={option} aria-pressed={answer===i} className={answer!==null&&i===l[6]?'answer-correct':answer===i?'answer-retry':''} onClick={()=>respond(i)}>{option}</button>)}</div>
 {answer!==null&&<div className="study-feedback" role="status"><strong>{answer===l[6]?'You got it!':'Good practice. Every attempt teaches you something.'}</strong><p>Answer: {l[5][l[6]]}</p><p>{l[7]}</p></div>}
 {savingError&&<small role="status">Progress could not sync. Your lesson is still available.</small>}
 </div></details><div className="study-actions"><button onClick={()=>select((index+c.lessons.length-1)%c.lessons.length)}>Previous</button><button onClick={()=>{const missed=c.lessons.findIndex((_,i)=>progress[i]&&!progress[i].correct);select(missed<0?(index+1)%c.lessons.length:missed)}}>Review missed</button><button onClick={()=>select((index+1)%c.lessons.length)}>Next lesson</button></div>
 </section>
}
