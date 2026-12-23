import EarStudy from './EarStudy.jsx';
import React,{useEffect,useRef,useState} from 'react';
import {Volume2,Play,Square,Trash2,Copy,Music2,Keyboard} from 'lucide-react';
import {ROOTS,CHORDS,PROGRESSIONS,MODE_LABELS,scalePattern,mod,noteName,frequency,scale,triad,chordTones,invertVoicing} from './pianoTheory.js';
import './pianoStudio.css';
import PianoLessonPanel from './PianoLessonPanel.jsx';
import PianoAcademy from './PianoAcademy.jsx';
import PianoScore from './PianoScore.jsx';
import PianoLinks from './PianoLinks.jsx';
import {readPianoHash,clipPianoNotes} from './pianoShare.js';
import {LESSONS,checkPracticeNote,stepMilliseconds} from './pianoLessons.js';
const KEYMAP='awsedftgyhujkolp;'.split('');
const black=n=>[1,3,6,8,10].includes(mod(n));
const formatNotes=notes=>notes.map(noteName).join(', ');

function soundEngine(){
  let context=null,bus=null,volume=.75,resuming=null,mediaMode=false,epoch=0;
  const media=new Map(),releasing=new Set();
  const samples=new Map();
  function sample(midi,tone){
    const cacheKey=midi+':'+tone;if(samples.has(cacheKey))return samples.get(cacheKey);
    const rate=22050,length=Math.round(rate*(tone==='piano'?1.35:3.2)),buffer=new ArrayBuffer(44+length*2),v=new DataView(buffer);
    const s=(offset,value)=>[...value].forEach((c,i)=>v.setUint8(offset+i,c.charCodeAt(0)));
    s(0,'RIFF');v.setUint32(4,36+length*2,true);s(8,'WAVE');s(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);s(36,'data');v.setUint32(40,length*2,true);
    for(let i=0;i<length;i++){const t=i/rate,f=2*Math.PI*frequency(midi)*t,env=Math.min(1,t/.012)*Math.exp(-3.6*t)*Math.min(1,(length-i)/400),piano=env*(.8*Math.sin(f)+.14*Math.sin(2*f)+.06*Math.sin(3*f)),stringEnv=Math.min(1,t/.24)*Math.min(1,(length-i)/(rate*.35)),vib=.12*Math.sin(2*Math.PI*5*t),strings=stringEnv*(.48*Math.sin(f+vib)+.24*Math.sin(f*1.002-vib)+.16*Math.sin(f*2+vib)+.08*Math.sin(f*3)+.04*Math.sin(f*4));v.setInt16(44+2*i,Math.round(17000*(tone==='piano'?piano:tone==='strings'?strings:.60*piano+.55*strings)),true);}
    const url=URL.createObjectURL(new Blob([buffer],{type:'audio/wav'}));samples.set(cacheKey,url);return url;
  }
  function startMedia(midi,id,tone){
    const audio=new Audio(sample(midi,tone));audio.volume=volume;const entry={audio,started:performance.now(),timer:null,tone};media.set(id,entry);
    audio.addEventListener('ended',()=>{if(media.get(id)===entry)media.delete(id);releasing.delete(entry);},{once:true});
    return audio.play().then(()=>{entry.started=performance.now();entry.ready=true;return 'browser audio';}).catch(e=>{if(media.get(id)===entry)media.delete(id);throw e;});
  }
  function setPlaybackSession(){try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch{}}
  function unlock(){
    setPlaybackSession();
    if(!context||context.state==='closed'){
      const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('Web Audio is unavailable. Try compatibility audio.');
      context=new C();bus=context.createGain();bus.gain.value=volume*.85;bus.connect(context.destination);
    }
    if(context.state==='running')return Promise.resolve();
    if(!resuming){
      // Call resume directly in the tap/click handler, including iOS interrupted state.
      const ctx=context;let timeout;
      resuming=Promise.race([ctx.resume(),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Sound is blocked. Tap Test Sound or try compatibility audio.')),1800);})]).then(()=>{if(ctx.state!=='running')throw Error('Audio is interrupted. Tap Test Sound again.');}).finally(()=>{clearTimeout(timeout);resuming=null;});
    }
    return resuming;
  }
  const voices=new Map();
  function release(id,immediate=false){
    const a=media.get(id);if(a){if(!immediate&&!a.ready)return;media.delete(id);releasing.add(a);const finish=()=>{a.audio.pause();releasing.delete(a);};const wait=immediate?0:Math.max(0,(a.tone==='piano'?220:400)-(performance.now()-a.started));if(wait)a.timer=setTimeout(finish,wait);else finish();}
    const v=voices.get(id);if(!v)return;
    voices.delete(id);
    const t=immediate?context.currentTime:Math.max(context.currentTime,v.started+(v.tone==='piano'?.16:.30));v.gain.gain.cancelAndHoldAtTime?.(t);
    if(!v.gain.gain.cancelAndHoldAtTime){v.gain.gain.cancelScheduledValues(t);v.gain.gain.setValueAtTime(v.gain.gain.value,t);}
    v.gain.gain.setTargetAtTime(0,t,v.tone==='piano'?.055:.16);
    v.osc.forEach(o=>{try{o.stop(t+(v.tone==='piano'?.22:.65))}catch{}});
  }
  async function start(midi,id,tone='piano'){const requested=epoch;
    if(mediaMode){setPlaybackSession();return startMedia(midi,id,tone);}
    try{await unlock();}catch{if(requested!==epoch)return 'Stopped';return startMedia(midi,id,tone); }
    if(requested!==epoch)return 'Stopped';
    if(voices.has(id))release(id);
    if(voices.size>=24)release(voices.keys().next().value);
    const t=context.currentTime,f=frequency(midi),gain=context.createGain(),osc=[];
    gain.gain.setValueAtTime(1,t);gain.connect(bus);
    function layer(kind,level){
      const envelope=context.createGain();envelope.gain.setValueAtTime(0,t);
      if(kind==='piano'){envelope.gain.linearRampToValueAtTime(.34*level,t+.012);envelope.gain.exponentialRampToValueAtTime(.075*level,t+.55);envelope.gain.setTargetAtTime(.025*level,t+.55,.7)}
      else{envelope.gain.linearRampToValueAtTime(.21*level,t+.19);envelope.gain.setTargetAtTime(.16*level,t+.25,.7)}
      envelope.connect(gain);
      const filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=Math.min(4800,Math.max(850,f*7));filter.Q.value=.55;filter.connect(envelope);
      const partials=kind==='piano'?[[1,.85,'triangle',0],[2,.18,'sine',0],[3,.07,'sine',0]]:[[1,.48,'sawtooth',-6],[1,.42,'sawtooth',6],[1,.22,'triangle',0]];
      for(const [ratio,amplitude,type,detune] of partials){
        const o=context.createOscillator(),g=context.createGain();o.type=type;o.frequency.value=f*ratio;o.detune.value=detune;g.gain.value=amplitude;o.connect(g);g.connect(filter);o.start(t);osc.push(o);
        o.onended=()=>{o.disconnect();g.disconnect();if(o===osc[0])gain.disconnect();};
      }
    }
    if(tone!=='strings')layer('piano',tone==='layer'?.7:1);
    if(tone!=='piano')layer('strings',tone==='layer'?.7:1);
    voices.set(id,{gain,osc,tone,started:t});return 'Web Audio';
  }
  return {start,release,stop(){epoch++;[...voices.keys(),...media.keys()].forEach(id=>release(id,true));for(const a of releasing){clearTimeout(a.timer);a.audio.pause();}releasing.clear();},mode(value){mediaMode=value;},volume(value){volume=value;if(bus&&context.state!=='closed')bus.gain.setTargetAtTime(value*.85,context.currentTime,.03);for(const a of media.values())a.audio.volume=value;},close(){this.stop();if(context&&context.state!=='closed')context.close().catch(()=>{});for(const url of samples.values())URL.revokeObjectURL(url);samples.clear();}};
}
export default function PianoStudio(){
  const [span,setSpan]=useState(2),[layout,setLayout]=useState('full'),[tone,setTone]=useState('piano');
  const [octave,setOctave]=useState(3),[root,setRoot]=useState('C'),[mode,setMode]=useState('major'),[chordRoot,setChordRoot]=useState('C'),[chordType,setChordType]=useState('Major'),[inversion,setInversion]=useState(0);
  const [pressed,setPressed]=useState([]),[last,setLast]=useState(null),[volume,setVolume]=useState(.75),[compatibility,setCompatibility]=useState(()=>typeof navigator!=='undefined'&&/Chrome\//.test(navigator.userAgent)&&!/Android|Mobile/.test(navigator.userAgent)),[soundStatus,setSoundStatus]=useState('Tap a key or Test Sound.'),[capture,setCapture]=useState(false),[notes,setNotes]=useState([]),[error,setError]=useState(''),[playing,setPlaying]=useState(false),[copied,setCopied]=useState(false),[quiz,setQuiz]=useState(null),[quizResult,setQuizResult]=useState('');
  const [range,setRange]=useState({start:0,end:null}),[shareNotice,setShareNotice]=useState('');
  const engine=useRef(null),held=useRef(new Map()),timers=useRef([]),generation=useRef(0),state=useRef({}),counter=useRef(0);
  const [labMode,setLabMode]=useState('academy'),[lessonId,setLessonId]=useState('keys'),[custom,setCustom]=useState(null),[step,setStep]=useState(0),[matched,setMatched]=useState([]),[feedback,setFeedback]=useState(''),[demoStep,setDemoStep]=useState(null),[bpm,setBpm]=useState(60);
  const [completed,setCompleted]=useState(()=>{try{const value=JSON.parse(localStorage.getItem('ti-piano-completed-v1')||'[]');return Array.isArray(value)?value.filter(id=>LESSONS.some(l=>l.id===id)):[];}catch{return [];}});
  const keyboardScroll=useRef(null);
  const [scoreCursor,setScoreCursor]=useState(null),[playedNote,setPlayedNote]=useState(null),[keyboardOffset,setKeyboardOffset]=useState(0);
  const practiceRef=useRef({step:0,matched:[],done:new Set()});
  const lesson=lessonId==='custom'&&custom?custom:LESSONS.find(l=>l.id===lessonId)||LESSONS[0];
  const guided=labMode==='guided',academy=labMode==='academy',full=layout==='full'&&!guided,target=guided?(lesson.steps[demoStep??step]?.notes||[]):[];
  state.current={octave,capture,quiz,volume,span,compatibility,guided,lesson,playing,tone};
  useEffect(()=>{
    const container=keyboardScroll.current;if(!guided||!container||!target.length)return;
    const key=container.querySelector('.lesson-target:not(.lesson-matched)')||container.querySelector('.lesson-target');
    if(!key)return;
    const rect=key.getBoundingClientRect(),outer=container.getBoundingClientRect();
    if(rect.left<outer.left||rect.right>outer.right)container.scrollLeft+=rect.left-outer.left-(outer.width-rect.width)/2;
  },[guided,step,demoStep,lesson,octave,span,matched]);
  useEffect(()=>{if(full){const el=keyboardScroll.current,row=el?.querySelector('[data-register="'+octave+'"]');if(row)el.scrollLeft=Math.max(0,row.offsetLeft-el.clientWidth*.28);}},[full,octave]);
  useEffect(()=>{if(guided){setOctave(lesson.octave);setSpan(lesson.span);setRoot(lesson.root);setMode('major');}},[guided,lesson]);
  useEffect(()=>{try{localStorage.setItem('ti-piano-completed-v1',JSON.stringify(completed));}catch{}},[completed]);
  function goStep(index,reset=false){
    const bounded=Math.max(0,Math.min(lesson.steps.length,index));practiceRef.current={step:bounded,matched:[],done:reset?new Set():practiceRef.current.done};setStep(bounded);setMatched([]);setFeedback('');
  }
  function switchLesson(id){stop();setLessonId(id);practiceRef.current={step:0,matched:[],done:new Set()};setStep(0);setMatched([]);setFeedback('');setQuiz(null);setQuizResult('');}
  function applyPractice(midi){
    const {guided,lesson,playing}=state.current;const current=practiceRef.current;
    if(!guided||playing||current.step>=lesson.steps.length)return;
    const target=lesson.steps[current.step].notes,result=checkPracticeNote(target,current.matched,midi);
    if(!result.correct){setFeedback('Try a highlighted key. No rush.');return;}
    current.matched=result.matched;setMatched(result.matched);
    if(!result.complete){setFeedback('Correct. Play the remaining highlighted notes.');return;}
    current.done.add(current.step);current.step++;current.matched=[];setMatched([]);setStep(current.step);
    if(current.step>=lesson.steps.length){
      if(current.done.size===lesson.steps.length&&lesson.id!=='custom'){setCompleted(old=>old.includes(lesson.id)?old:[...old,lesson.id]);setFeedback('Lesson complete. Every step practiced!');}
      else setFeedback('End of phrase. Restart to practice the whole lesson.');
    }else setFeedback('Correct! Try the next highlighted note or chord.');
  }
  const base=12*(octave+1),all=Array.from({length:span*12+1},(_,i)=>base+i).filter(n=>n>=21&&n<=108),whites=all.filter(n=>!black(n)),blacks=all.filter(black);
  const chosenScale=scale(root,mode,octave),scalePitches=new Set(chosenScale.map(n=>mod(n.midi)));
  const chordLabels=invertVoicing(chordTones(chordRoot,chordType,octave),inversion),chordNotes=chordLabels.map(n=>n.midi);
  function updatePressed(){setPressed([...held.current.values()]);}
  function strike(midi,id,record=false,hidden=false,duration=0){
    if(held.current.has(id))return;
    held.current.set(id,hidden?null:midi);updatePressed();if(!hidden)setLast(midi);
    if(record&&state.current.capture){setCopied(false);setNotes(old=>[...old.slice(-63),midi]);setRange({start:0,end:null});}
    if(record){setPlayedNote({midi,id:++counter.current});applyPractice(midi);}
    if(record&&state.current.quiz&&!state.current.guided){setQuizResult(mod(midi)===mod(state.current.quiz.midi)?'Correct: '+noteName(state.current.quiz.midi)+'.':'Not quite. Listen again, then try another key.');}
    if(!engine.current)engine.current=soundEngine();
    const audio=engine.current;audio.mode(state.current.compatibility);audio.volume(state.current.volume);
    setError('');
    audio.start(midi,id,state.current.tone).then(mode=>{if(engine.current!==audio){audio.release(id,true);return;}if(mode==='Stopped')return;setSoundStatus(state.current.volume===0?'Piano volume is muted.':mode+' · note started');if(!held.current.has(id))audio.release(id);else if(duration)later(()=>release(id),duration);}).catch(()=>{setSoundStatus('Sound unavailable');setError('Try the other audio mode. Check that the browser tab and your device output are not muted.');held.current.delete(id);updatePressed();});
  }
  function release(id){held.current.delete(id);engine.current?.release(id);updatePressed();}
  function stop(){
    generation.current++;timers.current.forEach(clearTimeout);timers.current=[];held.current.clear();engine.current?.stop();setPressed([]);setPlaying(false);setDemoStep(null);setScoreCursor(null);
  }
  useEffect(()=>{
    function loadShared(){if(!location.hash.startsWith('#piano='))return;try{const item=readPianoHash(location.hash);stop();setLabMode('free');setNotes(item.notes);setRange({start:item.start,end:item.end});setShareNotice('Shared notes loaded. Press Play selected clip to hear them.');fitKeyboard(item.notes);requestAnimationFrame(()=>document.querySelector('.piano-note-pad')?.scrollIntoView({block:'start'}));}catch(e){setLabMode('free');setShareNotice(e.message)}}
    loadShared();window.addEventListener('hashchange',loadShared);return()=>window.removeEventListener('hashchange',loadShared);
  },[]);
  function playCapturedRange({notes,start,end}){
    const events=clipPianoNotes(notes,start,end);stop();fitKeyboard(events.map(x=>x.midi),true);const gen=generation.current;setPlaying(true);
    events.forEach(event=>{const next=()=>{if(gen!==generation.current)return;const id='clip-'+(++counter.current);strike(event.midi,id);later(()=>release(id),event.duration*1000)};if(event.at===0)next();else later(next,event.at*1000)});
    later(()=>{if(gen===generation.current)stop()},(end-start)*1000);
  }
  function later(fn,ms){const t=setTimeout(fn,ms);timers.current.push(t);}
  function playSequence(groups,step=650,hidden=false){
    stop();if(!hidden&&!guided)fitKeyboard(groups.flat(),true);const gen=generation.current;setPlaying(true);
    groups.forEach((group,i)=>{
      const next=()=>{
        if(gen!==generation.current)return;
        group.forEach(midi=>{const id='demo-'+(++counter.current);strike(midi,id,false,hidden);later(()=>release(id),Math.max(140,step-90));});
      };
      if(i===0)next();else later(next,i*step);
    });
    later(()=>{if(gen===generation.current)setPlaying(false);},groups.length*step);
  }
  function fitKeyboard(pitches,onlyIfOutside=false){
    const valid=pitches.filter(n=>Number.isInteger(n)&&n>=21&&n<=108);if(!valid.length)return;
    const low=Math.min(...valid),high=Math.max(...valid),b=12*(state.current.octave+1);
    if(onlyIfOutside&&low>=b&&high<=b+12*state.current.span)return;
    const nextOctave=Math.max(0,Math.min(8,Math.floor(low/12)-1));
    const nextSpan=Math.max(1,Math.min(3,Math.ceil((high-12*(nextOctave+1))/12)));
    setOctave(nextOctave);setSpan(nextSpan);
    if(keyboardScroll.current)keyboardScroll.current.scrollLeft=0;
    setKeyboardOffset(0);
  }
  function playNotated(steps,tempo=80,kind='academy'){
    stop();fitKeyboard(steps.flatMap(group=>group.notes),true);
    const gen=generation.current;let elapsed=0;setPlaying(true);
    steps.forEach((group,i)=>{
      const duration=stepMilliseconds(group.beats,tempo);
      const next=()=>{
        if(gen!==generation.current)return;
        setScoreCursor({kind,index:i});
        group.notes.forEach(midi=>{const id='score-'+(++counter.current);strike(midi,id);later(()=>release(id),Math.max(100,duration*.9));});
      };
      if(elapsed===0)next();else later(next,elapsed);elapsed+=duration;
    });
    later(()=>{if(gen===generation.current){setPlaying(false);setScoreCursor(null);}},elapsed);
  }
  function changeMode(next){
    stop();setLabMode(next);setQuiz(null);setQuizResult('');
    if(next!=='guided'){setOctave(3);setSpan(2);setRoot('C');setMode('major');}
  }
  function jumpRegister(register){setOctave(register);const el=keyboardScroll.current,row=el?.querySelector('[data-register="'+register+'"]');if(row)el.scrollLeft=Math.max(0,row.offsetLeft-el.clientWidth*.28);}
  function panKeyboard(fraction){
    const el=keyboardScroll.current;if(!el)return;
    el.scrollLeft=Math.max(0,Math.min(1,fraction))*(el.scrollWidth-el.clientWidth);
    setKeyboardOffset(fraction);
  }
  function playGuided(single=false){
    stop();const gen=generation.current;
    const from=single?Math.min(step,lesson.steps.length-1):0, to=single?from+1:lesson.steps.length;
    let elapsed=0;setPlaying(true);setFeedback('');
    for(let i=from;i<to;i++){
      const group=lesson.steps[i],duration=stepMilliseconds(group.beats,bpm);
      const next=()=>{if(gen!==generation.current)return;setDemoStep(i);group.notes.forEach(midi=>{const id='lesson-'+(++counter.current);strike(midi,id);later(()=>release(id),Math.max(100,duration*.88));});};
      if(elapsed===0)next();else later(next,elapsed);
      elapsed+=duration;
    }
    later(()=>{if(gen===generation.current){setPlaying(false);setDemoStep(null);}},elapsed);
  }
  useEffect(()=>{
    function down(e){if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target?.closest?.('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]),textarea,select,[contenteditable]:not([contenteditable="false"])'))return;const i=KEYMAP.indexOf(e.key.toLowerCase());if(i<0||i>state.current.span*12||12*(state.current.octave+1)+i<21||12*(state.current.octave+1)+i>108)return;e.preventDefault();strike(12*(state.current.octave+1)+i,'key-'+e.code,true);}
    function up(e){if(held.current.has('key-'+e.code))release('key-'+e.code);}
    function blur(){stop();}
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);
    return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);generation.current++;timers.current.forEach(clearTimeout);held.current.clear();engine.current?.close();engine.current=null;};
  },[]);
  useEffect(()=>{engine.current?.volume(volume);},[volume]);
  function tap(midi,record=true,duration){const id='tap-'+(++counter.current);strike(midi,id,record,false,duration??(state.current.tone==='piano'?500:900));}
  function pointerProps(midi){return {onPointerDown:e=>{if(e.pointerType!=='mouse')return;e.preventDefault();e.currentTarget.setPointerCapture?.(e.pointerId);strike(midi,'pointer-'+e.pointerId,true);},onPointerUp:e=>{if(e.pointerType==='mouse')release('pointer-'+e.pointerId);else tap(midi);},onPointerCancel:e=>release('pointer-'+e.pointerId),onLostPointerCapture:e=>release('pointer-'+e.pointerId),onClick:e=>{if(e.detail===0)tap(midi);}};}
  function keyButton(midi,isBlack,index,rowWhites=whites){
    const x=midi-base,classes=['piano-key',isBlack?'black':'white',pressed.includes(midi)?'sounding':'',!guided&&scalePitches.has(mod(midi))?'in-scale':'',guided&&target.includes(midi)?'lesson-target':'',guided&&matched.includes(midi)?'lesson-matched':''].join(' ');
    return <button key={midi} type="button" className={classes} aria-label={noteName(midi)+(guided&&target.includes(midi)?", practice target":"")} aria-pressed={pressed.includes(midi)} style={isBlack?{width:(.70/rowWhites.length*100)+'%',left:`${rowWhites.filter(w=>w<midi).length/rowWhites.length*100}%`}:undefined} {...pointerProps(midi)}><span>{noteName(midi)}</span>{KEYMAP[x]&&<kbd>{KEYMAP[x].toUpperCase()}</kbd>}</button>;
  }
  function newQuiz(){const n=chosenScale[Math.floor(Math.random()*7)].midi;setQuiz({midi:n});setQuizResult('Listen, then choose a piano key.');playSequence([[n]],850,true);}
  async function copyNotes(){try{await navigator.clipboard.writeText(formatNotes(notes));setCopied(true);}catch{setError('Clipboard unavailable. You can select and copy the note names.');}}
  const chordDescription={Major:'Root, major third, and perfect fifth. Four, then three semitones.',Minor:'Root, minor third, and perfect fifth. Three, then four semitones.',Diminished:'Two stacked minor thirds.',Augmented:'Two stacked major thirds.',Sus2:'Replace the third with a major second.',Sus4:'Replace the third with a perfect fourth.','Dominant 7':'Major triad with a minor seventh.','Major 7':'Major triad with a major seventh.','Minor 7':'Minor triad with a minor seventh.','Half-diminished 7':'Diminished triad with a minor seventh.','Diminished 7':'Four notes stacked in minor thirds.','Minor-major 7':'Minor triad with a major seventh.','Major 9':'Major seventh chord with an added major ninth.','Dominant 9':'Dominant seventh chord with an added major ninth.','Minor 9':'Minor seventh chord with an added major ninth.'};
  return <section className="piano-studio">
    <header className="piano-heading"><div><h1>Piano &amp; Music Theory</h1><p>Read, hear, and play music. Explore notation, harmony, and analysis at your own pace.</p></div><Music2 size={28} aria-hidden="true"/></header>
    <div className="piano-mode" aria-label="Piano mode"><button type="button" aria-pressed={academy} onClick={()=>changeMode('academy')}>Theory &amp; Score</button><button type="button" aria-pressed={guided} onClick={()=>changeMode('guided')}>Guided Lab</button><button type="button" aria-pressed={labMode==='free'} onClick={()=>changeMode('free')}>Free Play &amp; Harmony</button></div>
    {guided&&<PianoLessonPanel lesson={lesson} selected={lessonId} step={step} demoStep={demoStep} playing={playing} matched={matched} feedback={feedback} bpm={bpm} setBpm={setBpm} completed={completed} onSelect={switchLesson} onPrevious={()=>goStep(step-1)} onNext={goStep} onRestart={()=>{stop();goStep(0,true);}} onDemo={()=>playGuided(false)} onHear={()=>playGuided(true)} onCustom={l=>{setCustom(l);switchLesson('custom');}}/>}
    <div className="piano-card" id="piano-practice-keyboard">
      <div className="piano-controls"><label>Keyboard layout<select aria-label="Keyboard layout" value={guided?'compact':layout} disabled={guided} onChange={e=>{stop();setLayout(e.target.value);setKeyboardOffset(0);}}><option value="full">Full 88 keys · horizontal</option><option value="compact">Practice range · sideways</option></select></label><label>Starting octave<select value={octave} disabled={guided} onChange={e=>{stop();setOctave(+e.target.value);}}>{[0,1,2,3,4,5,6,7,8].map(n=><option key={n} value={n}>{n===0?'A0':'C'+n}</option>)}</select></label><label>Keyboard range<select value={span} disabled={guided||full} onChange={e=>{stop();setSpan(+e.target.value);setKeyboardOffset(0);if(keyboardScroll.current)keyboardScroll.current.scrollLeft=0;}}><option value={1}>1 octave</option><option value={2}>2 octaves</option><option value={3}>3 octaves</option></select></label><label className="piano-volume"><Volume2 size={16}/> Volume <input aria-label="Piano volume" type="range" min="0" max="1" step=".05" value={volume} onChange={e=>setVolume(+e.target.value)}/></label><div className="piano-last"><small>Last note</small><strong>{last===null?'None':noteName(last)}</strong>{last!==null&&<small>{frequency(last).toFixed(1)} Hz</small>}</div><button type="button" onClick={stop}><Square size={14}/> Stop</button></div>
      <div className="piano-sound-controls"><label>Tone<select aria-label="Tone" value={tone} onChange={e=>{stop();setTone(e.target.value);setSoundStatus('Play a key to hear the selected tone.');}}><option value="piano">Piano</option><option value="strings">Soft strings</option><option value="layer">Piano + strings</option></select></label><button type="button" onClick={()=>{stop();tap(69,false,1000);}}><Volume2 size={15}/> Test Sound</button><label><input type="checkbox" checked={compatibility} onChange={e=>{stop();setCompatibility(e.target.checked);setError('');setSoundStatus(e.target.checked?'Browser audio selected. Tap Test Sound.':'Web Audio selected. Tap Test Sound.');}}/> Browser audio (WAV)</label><small role="status">{soundStatus}</small></div>
      {guided&&<div className="piano-keyboard-target" aria-live="polite"><strong>{step>=lesson.steps.length&&!playing?'Phrase complete':`Play ${target.map(noteName).join(' + ')}`}</strong><small>{playing?'Demo':`${Math.min(step,lesson.steps.length)}/${lesson.steps.length} steps`}</small></div>}
      {full?<><div className="piano-full-nav"><button type="button" onClick={()=>jumpRegister(0)}>A0 · Lowest</button><button type="button" onClick={()=>jumpRegister(4)}>C4 · Middle C</button><button type="button" onClick={()=>jumpRegister(8)}>C8 · Highest</button></div><div ref={keyboardScroll} className="piano-full-scroll" aria-label="Full piano keyboard, scroll horizontally" tabIndex={0}>{Array.from({length:9},(_,register)=>{const range=Array.from({length:12},(_,i)=>12*(register+1)+i).filter(n=>n>=21&&n<=108),white=range.filter(n=>!black(n));return <div key={register} data-register={register} className="piano-register" style={{flex:"0 0 "+white.length*39+"px"}}><small>{noteName(range[0])}–{noteName(range[range.length-1])}</small><div className="piano-keyboard" style={{'--piano-white-count':white.length}}><div className="piano-whites">{white.map((n,i)=>keyButton(n,false,i,white))}</div>{range.filter(black).map((n,i)=>keyButton(n,true,i,white))}</div></div>})}</div></>:<div ref={keyboardScroll} className={'piano-keyboard-scroll'+(span===1?' single-octave':'')} tabIndex={0} aria-label="Piano practice keyboard" onScroll={e=>{const el=e.currentTarget,max=el.scrollWidth-el.clientWidth;setKeyboardOffset(max>0?el.scrollLeft/max:0);}}><div className="piano-keyboard" style={{'--piano-white-count':whites.length}}><div className="piano-whites">{whites.map((n,i)=>keyButton(n,false,i))}</div>{blacks.map((n,i)=>keyButton(n,true,i))}</div></div>}
      {!full&&span>1&&<div className="piano-pan"><button type="button" onClick={()=>panKeyboard(0)}>Lower keys</button><input type="range" min="0" max="1" step=".01" value={keyboardOffset} onChange={e=>panKeyboard(+e.target.value)} aria-label="Scroll piano keyboard"/><button type="button" onClick={()=>panKeyboard(1)}>Higher keys</button></div>}
      <div className="piano-actions"><button type="button" onClick={()=>{keyboardScroll.current?.focus({preventScroll:true});setSoundStatus("Keyboard shortcuts ready. Press A to play.");}}><Keyboard size={15}/> Use computer keyboard</button></div><p className="piano-tip">Tap a key to play, or use A, W, S, E, D, and the remaining computer keyboard shortcuts. {guided?"Highlighted keys are practice targets.":"Pink dots mark notes in the selected scale."} {full?'Scroll up and down through all 88 keys, from A0 to C8.':span>1?'Swipe horizontally or use the register controls to reach more keys.':''}</p>
      {academy&&<div className="piano-live-staff"><div><strong>Last note on the staff</strong><p>{last===null?'Play any note to connect its pitch to written music.':noteName(last)+' · '+frequency(last).toFixed(1)+' Hz. The staff shows its written position.'}</p></div>{last!==null&&<PianoScore steps={[{notes:[last],beats:1}]} clef={last<60?'bass':'treble'} compact showNames={false} label={noteName(last)+' on the staff'}/>}</div>}
      {compatibility&&<p className="piano-tip">Uses your browser’s media playback. If sound is still muted, check the device’s silent mode, audio output, or open in Safari.</p>}
      {error&&<p role="alert" className="piano-error">{error}</p>}
      <EarStudy play={playSequence} stop={stop} played={playedNote} captured={notes} fit={fitKeyboard}/><details className="piano-note-pad" open={labMode==='free'}><summary>Note Sketchpad</summary><div><p>Capture pitches as you play, then read them on the staff, replay them, or copy their note names. Captured pitches are written as equal quarter notes; performance rhythm is not recorded.</p></div><label className="piano-capture"><input type="checkbox" checked={capture} onChange={e=>{setCapture(e.target.checked);setCopied(false);}}/> Capture Notes</label>
        <div className="piano-note-list" aria-live="polite">{notes.length?notes.map((n,i)=><span key={i}>{noteName(n)}</span>):<span className="piano-empty">{capture?'Play a note to start capturing.':'Turn on Capture Notes and start playing.'}</span>}</div>
        {notes.length>0&&<PianoScore steps={notes.map(n=>({notes:[n],beats:1}))} clef="grand" label="Your notes on the grand staff"/>}
        <div className="piano-actions"><button type="button" disabled={!notes.length||playing} onClick={()=>playSequence(notes.map(n=>[n]),350)}><Play size={14}/> Replay</button><button type="button" disabled={!notes.length} onClick={copyNotes}><Copy size={14}/> {copied?'Copied':'Copy Notes'}</button><button type="button" disabled={!notes.length} onClick={()=>{setNotes([]);setCopied(false);setRange({start:0,end:null});}}><Trash2 size={14}/> Clear</button></div>
        <PianoLinks restoreNotes={n=>{stop();setNotes(n);fitKeyboard(n)}} notes={notes} range={range} setRange={setRange} onPlay={playCapturedRange} playing={playing} notice={shareNotice}/>
      </details>
    </div>
    {academy&&<PianoAcademy onPlay={playNotated} onFit={pitches=>fitKeyboard(pitches)} played={playedNote} cursor={scoreCursor} playing={playing} onStop={stop}/>}
    {labMode==='free'&&<div className="piano-learning-grid">
      <article className="piano-card"><h2>Notes and Keys</h2><p>A note is a pitch. An octave repeats the same note name at twice the frequency. A semitone is the distance between neighboring keys, including black keys. A whole step is two semitones.</p><div className="piano-controls"><label>Root note<select value={root} onChange={e=>{setRoot(e.target.value);setQuiz(null);setQuizResult('');}}>{ROOTS.map(n=><option key={n}>{n}</option>)}</select></label><label>Scale<select aria-label="Scale" value={mode} onChange={e=>{setMode(e.target.value);setQuiz(null);setQuizResult('');}}>{Object.entries(MODE_LABELS).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div><div className="piano-scale">{chosenScale.map(n=><button type="button" key={n.name} onClick={()=>playSequence([[n.midi]],500)}>{n.name}</button>)}</div><p><strong>{root} {mode}</strong> uses these seven notes. {scalePattern(mode)}.</p><button type="button" onClick={()=>playSequence([...chosenScale.map(n=>[n.midi]),[chosenScale[0].midi+12]],350)}><Play size={14}/> Play Scale</button></article>
      <article className="piano-card"><h2>Build a Chord</h2><p>A chord is a group of notes played together. A triad has three notes: the root, third, and fifth.</p><div className="piano-controls"><label>Root note<select value={chordRoot} onChange={e=>setChordRoot(e.target.value)}>{ROOTS.map(n=><option key={n}>{n}</option>)}</select></label><label>Chord type<select aria-label="Chord type" value={chordType} onChange={e=>{setChordType(e.target.value);setInversion(0);}}>{Object.keys(CHORDS).map(n=><option key={n}>{n}</option>)}</select></label><label>Bass / inversion<select aria-label="Bass / inversion" value={inversion} onChange={e=>setInversion(+e.target.value)}>{CHORDS[chordType].map((_,i)=><option key={i} value={i}>{['Root position','First inversion','Second inversion','Third inversion','Fourth inversion'][i]}</option>)}</select></label></div><div className="piano-scale">{chordLabels.map(n=><span key={n.midi}>{n.name}</span>)}</div><p>{chordDescription[chordType]} Bass: {chordLabels[0].name}.</p><div className="piano-actions"><button type="button" onClick={()=>playSequence([chordNotes],1000)}><Play size={14}/> Play Chord</button><button type="button" onClick={()=>playSequence(chordNotes.map(n=>[n]),350)}>Play Separately</button></div></article>
      <article className="piano-card"><h2>Common Progressions</h2><p>A progression is a sequence of chords. Roman numerals identify chords by their scale degree; lowercase indicates minor chords.</p><p className="piano-subtle">Using {root} {mode} from Notes and Keys.</p>{!PROGRESSIONS[mode]&&<p className="piano-subtle">The functional progression library is available in major and natural minor. Compare modal color using the scale and chord tools.</p>}{(PROGRESSIONS[mode]||[]).map(p=>{const chords=p.degrees.map(n=>triad(root,mode,n,octave));return <div className="piano-progression" key={p.name}><div><strong>{p.name}</strong><small>{p.detail}</small></div><div className="piano-scale">{chords.map((c,i)=><button type="button" key={i} onClick={()=>playSequence([c.tones],800)}>{c.name}</button>)}</div><button type="button" onClick={()=>playSequence(chords.map(c=>c.tones),850)}><Play size={14}/> Play Progression</button></div>;})}</article>
      <article className="piano-card"><h2>Train Your Ear</h2><p>Listen to one note from the selected scale, then find the matching note on the keyboard. Octave equivalents count as correct.</p><div className="piano-actions"><button type="button" onClick={newQuiz}><Play size={14}/> New Note</button><button type="button" disabled={!quiz} onClick={()=>playSequence([[quiz.midi]],850,true)}>Hear Again</button><button type="button" disabled={!quiz} onClick={()=>setQuizResult('The note was '+noteName(quiz.midi)+'.')}>Reveal Note</button></div>{quizResult&&<p role="status" className="piano-feedback">{quizResult}</p>}<p className="piano-subtle">Start in C major. It uses only white keys. Change keys once you feel comfortable.</p></article>
    </div>}
    <details className="piano-card piano-reference"><summary>Music Theory at a Glance</summary><ul><li><strong>Pitch:</strong> how high or low a sound is. A4 is 440 Hz in standard tuning.</li><li><strong>Key:</strong> a tonal home and a family of related notes and chords.</li><li><strong>Scale:</strong> the ordered notes in a key.</li><li><strong>Interval:</strong> the distance between two pitches.</li><li><strong>Chord:</strong> notes sounding together. A progression moves between chords.</li><li><strong>Enharmonic notes:</strong> C♯ and D♭ sound the same on a standard piano.</li></ul></details>
  </section>;
}


