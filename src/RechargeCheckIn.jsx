import React,{useRef,useState} from 'react';
import {Heart,ChevronDown,Copy} from 'lucide-react';
import {FEELINGS,SOLO,TOGETHER,OPEN_OPTIONS,toggleRecharge,rechargeBody,rechargeSnapshot} from './rechargeCheckInLogic.js';
import './rechargeCheckIn.css';

export default function RechargeCheckIn(){
 const [expanded,setExpanded]=useState(true),[mood,setMood]=useState(''),[selected,setSelected]=useState([]),[note,setNote]=useState(''),[details,setDetails]=useState(false),[status,setStatus]=useState(''),[stamp,setStamp]=useState(()=>new Date());
 const preview=useRef(null);
 const body=rechargeBody({mood,selected,note}),snapshot=rechargeSnapshot(body,stamp),ready=Boolean(body);
 const update=()=>{setStatus('');setStamp(new Date())};
 const chooseMood=id=>{setMood(old=>old===id?'':id);update()};
 const chooseSupport=id=>{setSelected(old=>toggleRecharge(old,id));update()};
 const reset=()=>{setMood('');setSelected([]);setNote('');setDetails(false);update()};
 async function copy(){
  if(!ready)return;
  const now=new Date(),text=rechargeSnapshot(body,now);setStamp(now);
  try{
   if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');
   await navigator.clipboard.writeText(text);setStatus('Copied with date and time.');
  }catch{
   setDetails(true);setStatus('Select and copy the snapshot with your usual keyboard shortcut.');
   requestAnimationFrame(()=>{preview.current?.focus();preview.current?.select()});
  }
 }
 const chips=(list,chosen,choose)=>list.map(([id,label])=><button key={id} type="button" className="recharge-chip" aria-pressed={chosen(id)} onClick={()=>choose(id)}>{label}</button>);
 return <section className="adhd-panel recharge-checkin" aria-label="Recharge check-in">
  <button type="button" className="recharge-heading" aria-expanded={expanded} aria-controls="recharge-form" onClick={()=>setExpanded(v=>!v)}>
   <span><Heart size={19} strokeWidth={1.5}/><span className="recharge-title">Recharge check-in</span></span><ChevronDown size={18} className={expanded?'recharge-chevron open':'recharge-chevron'} aria-hidden="true"/>
  </button>
  {expanded&&<div id="recharge-form" className="recharge-form">
   <div className="recharge-prompt"><h4>How am I feeling?</h4><div className="recharge-chips" role="group" aria-label="How am I feeling?">{chips(FEELINGS,id=>mood===id,chooseMood)}</div></div>
   <div className="recharge-prompt"><h4>What would help me recharge?</h4><p className="adhd-muted recharge-intro">Choose anything that sounds right, whether that's doing something, resting, or reconnecting.</p>
    <div className="recharge-columns"><div className="recharge-lane"><h5>On my own</h5><div className="recharge-chips" role="group" aria-label="On my own">{chips(SOLO,id=>selected.includes(id),chooseSupport)}</div></div>
     <div className="recharge-lane"><h5>Together</h5><div className="recharge-chips" role="group" aria-label="Together">{chips(TOGETHER,id=>selected.includes(id),chooseSupport)}</div></div>
    </div>
    <div className="recharge-chips recharge-neutral" role="group" aria-label="Other options">{chips(OPEN_OPTIONS,id=>selected.includes(id),chooseSupport)}</div>
   </div>
   <details className="recharge-details" open={details} onToggle={e=>setDetails(e.currentTarget.open)}>
    <summary>Optional note &amp; message preview</summary>
    <label>Anything I'd like Cameron to understand<textarea rows={2} maxLength={1200} placeholder="What I need, or what I appreciate today…" value={note} onChange={e=>{setNote(e.target.value);update()}}/></label>
    <label>Copyable snapshot<textarea ref={preview} rows={ready?4:2} readOnly value={snapshot} placeholder="Your selections will appear here."/></label>
   </details>
   <div className="recharge-actions"><button type="button" className="recharge-copy" disabled={!ready} onClick={copy}><Copy size={15}/> Copy check-in</button><button type="button" disabled={!ready} onClick={reset}>Reset</button>{status&&<span role="status" className="recharge-status">{status}</span>}</div>
   <small className="recharge-privacy">Nothing is saved or sent automatically. Share the check-in whenever you want.</small>
  </div>}
 </section>
}
