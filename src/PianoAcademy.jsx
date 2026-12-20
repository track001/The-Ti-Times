import React,{useEffect,useMemo,useRef,useState} from 'react';
import {BookOpen,Play,Check} from 'lucide-react';
import PianoScore from './PianoScore.jsx';
import {THEORY_COURSE} from './pianoCurriculum.js';
import {scoreStep,writtenPitch,writtenScale,SIGNATURES,signatureFor} from './pianoNotation.js';

const PROGRESS_KEY='ti-piano-theory-progress-v1';
function savedProgress(){
 try{const data=JSON.parse(localStorage.getItem(PROGRESS_KEY)||'[]');return Array.isArray(data)?data.filter(id=>THEORY_COURSE.some(ch=>ch.id===id)):[];}catch{return [];}
}
const READING={
 treble:['C4','D4','E4','F4','G4','A4','B4','C5','D5','E5','F5','G5','A5'],
 bass:['E2','F2','G2','A2','B2','C3','D3','E3','F3','G3','A3','B3','C4'],
};
function newReading(clef,previous=''){
 const pool=READING[clef],available=pool.filter(n=>n!==previous);
 const target=available[Math.floor(Math.random()*available.length)];
 const index=pool.indexOf(target),nearby=pool.filter((n,i)=>n!==target&&Math.abs(i-index)<=4);
 const distractors=[];while(distractors.length<3&&nearby.length){distractors.push(nearby.splice(Math.floor(Math.random()*nearby.length),1)[0]);}
 const options=[target,...distractors].sort((a,b)=>writtenPitch(a).midi-writtenPitch(b).midi);
 return {target,options};
}
function ReadingLab({onPlay,onFit,played}){
 const [clef,setClef]=useState('treble'),[challenge,setChallenge]=useState(()=>newReading('treble')),[answer,setAnswer]=useState(''),[attempts,setAttempts]=useState(0),[correct,setCorrect]=useState(0),[keyboard,setKeyboard]=useState(false);
 const answered=!!answer;
 const lastEvent=useRef(played?.id);
 const step=useMemo(()=>[scoreStep(challenge.target)], [challenge.target]);
 const expected=writtenPitch(challenge.target).midi;
 function submit(name){
  if(answered)return;
  setAnswer(name);setAttempts(n=>n+1);if(name===challenge.target)setCorrect(n=>n+1);
 }
 useEffect(()=>{
  if(!played||lastEvent.current===played.id)return;
  lastEvent.current=played.id;
  if(keyboard&&!answered){
   const option=READING[clef].find(n=>writtenPitch(n).midi===played.midi);
   submit(option||'Different pitch');
  }
 },[played,keyboard,answered,clef]);
 function next(nextClef=clef){setClef(nextClef);setChallenge(newReading(nextClef,challenge.target));setAnswer('');if(keyboard)onFit(nextClef==='treble'?[60,81]:[40,60]);}
 return <section className="piano-card piano-reading" aria-labelledby="piano-reading-heading">
  <div className="piano-academy-title"><div><h2 id="piano-reading-heading">Sight-reading lab</h2><p>Identify pitch by reading the line, space, or ledger line. Then connect it to the keyboard.</p></div><small>{correct}/{attempts} correct</small></div>
  <div className="piano-controls"><label>Clef<select aria-label="Reading clef" value={clef} onChange={e=>next(e.target.value)}><option value="treble">Treble (G clef)</option><option value="bass">Bass (F clef)</option></select></label><label className="piano-reading-toggle"><input type="checkbox" checked={keyboard} onChange={e=>{setKeyboard(e.target.checked);if(e.target.checked)onFit(clef==='treble'?[60,81]:[40,60]);}}/> Answer on piano</label></div>
  <PianoScore steps={step} clef={clef} showNames={answered} compact hideAnswer={!answered} label="Identify the written note"/>
  <p className="piano-reading-prompt">{answered?'The written pitch is '+challenge.target+'.':keyboard?'Tap its exact octave on the piano above, or choose a note below.':'Which pitch is on the staff?'}</p>
  <div className="piano-answer-grid">{challenge.options.map(name=><button type="button" key={name} disabled={answered} data-answer={answered?(name===challenge.target?'correct':name===answer?'incorrect':'neutral'):undefined} onClick={()=>submit(name)}>{name}</button>)}</div>
  {answered&&<p className="piano-answer-feedback" role="status">{answer===challenge.target?'Correct. Read the next note without relying on its name.':'Not quite. Find '+(clef==='treble'?'G4 on the second line':'F3 on the fourth line')+', then count the letter steps to '+challenge.target+'.'}</p>}
  <div className="piano-actions"><button type="button" onClick={()=>onPlay(step,60,'reading')}><Play size={14}/> Hear note</button><button type="button" onClick={()=>next()}>New note</button>{!answered&&<button type="button" onClick={()=>submit('Skipped')}>Reveal answer</button>}</div>
  {keyboard&&<p className="piano-subtle">The keyboard has been fitted to this clef’s practice range. <a href="#piano-practice-keyboard">Open keyboard</a>.</p>}
 </section>;
}
function SignatureExplorer({onPlay}){
 const [key,setKey]=useState('G'),[clef,setClef]=useState('treble');
 const written=useMemo(()=>writtenScale(key,'major',clef==='bass'?3:4),[key,clef]);
 const signature=signatureFor(key,clef),steps=useMemo(()=>[...written, {...written[0],octave:written[0].octave+1,name:written[0].name.replace(/-?\d+$/,String(written[0].octave+1))}].map(p=>scoreStep(p.name)),[written]);
 return <section className="piano-card piano-signature">
  <h2>Key signature explorer</h2><p>Work around the circle of fifths. Adjacent signatures differ by one accidental; opposite ends include enharmonic keys.</p>
  <div className="piano-controls"><label>Major key<select aria-label="Major key" value={key} onChange={e=>setKey(e.target.value)}>{SIGNATURES.map(([k,count])=><option key={k} value={k}>{k} major · {count===0?'no accidentals':Math.abs(count)+' '+(count>0?'sharp':'flat')+(Math.abs(count)===1?'':'s')}</option>)}</select></label><label>Clef<select aria-label="Signature clef" value={clef} onChange={e=>setClef(e.target.value)}><option value="treble">Treble</option><option value="bass">Bass</option></select></label></div>
  <div className="piano-signature-map" aria-label="Keys in fifths order">{SIGNATURES.map(([k,count])=><button key={k} type="button" aria-pressed={key===k} onClick={()=>setKey(k)}>{k}<small>{count===0?'0':Math.abs(count)+(count>0?'♯':'♭')}</small></button>)}</div>
  <div className="piano-signature-summary"><strong>{key} major</strong><span>{signature.length?signature.map(n=>n.letter+n.symbol).join(', '):'No sharps or flats'}</span><small>Relative minor: {written[5].letter+(written[5].alter>0?'♯'.repeat(written[5].alter):'♭'.repeat(-written[5].alter))} minor</small></div>
  <PianoScore steps={steps} clef={clef} keySignature={key} label={key+' major scale'} onHear={s=>onPlay([s],70,'signature')}/>
  <button type="button" onClick={()=>onPlay(steps,80,'signature')}><Play size={14}/> Hear scale</button>
 </section>;
}
export default function PianoAcademy({onPlay,onFit,played,cursor,playing,onStop}){
 const [chapterId,setChapterId]=useState(THEORY_COURSE[0].id),[examples,setExamples]=useState({}),[answers,setAnswers]=useState({}),[mastered,setMastered]=useState(savedProgress),[showNames,setShowNames]=useState(true),[tempo,setTempo]=useState(80);
 const chapter=THEORY_COURSE.find(c=>c.id===chapterId)||THEORY_COURSE[0],index=THEORY_COURSE.indexOf(chapter),exampleIndex=examples[chapterId]||0,example=chapter.examples[exampleIndex]||chapter.examples[0];
 const chapterAnswers=answers[chapterId]||{};
 function choose(id){onStop();setChapterId(id);}
 function answerQuestion(i,choice){
  const next={...chapterAnswers,[i]:choice};setAnswers(prev=>({...prev,[chapterId]:next}));
  if(chapter.questions.every((q,idx)=>next[idx]===q.correct))setMastered(prev=>prev.includes(chapterId)?prev:[...prev,chapterId]);
 }
 useEffect(()=>{try{localStorage.setItem(PROGRESS_KEY,JSON.stringify(mastered));}catch{}},[mastered]);
 const active=cursor?.kind==='academy'?cursor.index:null;
 return <div className="piano-academy">
  <section className="piano-card piano-course" aria-labelledby="piano-course-heading">
   <div className="piano-academy-title"><div><h2 id="piano-course-heading"><BookOpen size={20}/> Music theory course</h2><p>An introductory college-level sequence in written music, harmony, and analysis. Study in order, or open any topic.</p></div><small>{mastered.length} of {THEORY_COURSE.length} topics checked</small></div>
   <div className="piano-lab-progress" role="progressbar" aria-label="Theory course mastery" aria-valuemin={0} aria-valuemax={THEORY_COURSE.length} aria-valuenow={mastered.length}><span style={{width:(mastered.length/THEORY_COURSE.length*100)+'%'}}/></div>
   <label className="piano-chapter-select">Theory topic<select aria-label="Theory topic" value={chapterId} onChange={e=>choose(e.target.value)}>{['Reading','Structure','Harmony','Advanced harmony','Analysis'].map(area=><optgroup key={area} label={area}>{THEORY_COURSE.filter(c=>c.area===area).map(c=><option key={c.id} value={c.id}>{c.title}{mastered.includes(c.id)?' (checked)':''}</option>)}</optgroup>)}</select></label>
   <nav className="piano-chapter-nav" aria-label="Theory topics"><button type="button" disabled={index===0} onClick={()=>choose(THEORY_COURSE[index-1].id)}>Previous topic</button><small>Topic {index+1} of {THEORY_COURSE.length}</small><button type="button" disabled={index===THEORY_COURSE.length-1} onClick={()=>choose(THEORY_COURSE[index+1].id)}>Next topic</button></nav>
   <div className="piano-chapter-heading"><h3>{chapter.title}</h3>{mastered.includes(chapter.id)&&<span><Check size={14}/> Knowledge check complete</span>}<p>{chapter.objective}</p></div>
   <dl className="piano-concepts">{chapter.concepts.map(([title,body])=><div key={title}><dt>{title}</dt><dd>{body}</dd></div>)}</dl>
   <div className="piano-worked-example">
    <h3>Worked score</h3>
    {chapter.examples.length>1&&<div className="piano-example-tabs" role="group" aria-label="Score examples">{chapter.examples.map((ex,i)=><button type="button" aria-pressed={i===exampleIndex} onClick={()=>{onStop();setExamples(prev=>({...prev,[chapterId]:i}));}} key={ex.title}>{ex.title}</button>)}</div>}
    <h4>{example.title}</h4>
    <div className="piano-controls"><label className="piano-reading-toggle"><input type="checkbox" checked={showNames} onChange={e=>setShowNames(e.target.checked)}/> Show note names</label><label>Playback tempo<select value={tempo} onChange={e=>setTempo(+e.target.value)}>{[50,65,80,100,120].map(n=><option key={n} value={n}>{n} BPM (quarter)</option>)}</select></label></div>
    <PianoScore key={chapterId+'-'+exampleIndex} steps={example.steps} clef={example.clef} keySignature={example.key} meter={example.meter} showNames={showNames} activeIndex={active} onHear={s=>onPlay([s],tempo,'individual')} label={example.title}/>
    <p className="piano-example-analysis">{example.analysis}</p>
    <div className="piano-actions"><button type="button" disabled={playing} onClick={()=>onPlay(example.steps,tempo,'academy')}><Play size={14}/> Play score</button><button type="button" onClick={()=>onFit(example.steps.flatMap(s=>s.notes))}>Fit keyboard to score</button><button type="button" disabled={!playing} onClick={onStop}>Stop score</button></div>
   </div>
   <div className="piano-knowledge"><h3>Knowledge check</h3>{chapter.questions.map((q,i)=><div className="piano-question" key={q.prompt}><h4>{q.prompt}</h4><div className="piano-question-options">{q.options.map((option,j)=><button key={option} type="button" aria-pressed={chapterAnswers[i]===j} data-answer={chapterAnswers[i]===j?(j===q.correct?'correct':'incorrect'):undefined} onClick={()=>answerQuestion(i,j)}>{option}</button>)}</div>{chapterAnswers[i]!==undefined&&<p role="status" className="piano-answer-feedback">{chapterAnswers[i]===q.correct?'Correct. '+q.explanation:'Try another answer. '+q.explanation}</p>}</div>)}</div>
  </section>
  <div className="piano-academy-labs"><ReadingLab onPlay={onPlay} onFit={onFit} played={played}/><SignatureExplorer onPlay={onPlay}/></div>
  <p className="piano-subtle">Scores are original, compact teaching examples. Standard clefs, note values, key signatures, and accidentals are shown; they are not a substitute for full score engraving. Course progress stays in this browser.</p>
 </div>;
}
