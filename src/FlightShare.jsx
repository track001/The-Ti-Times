import React,{useEffect,useRef,useState} from 'react';
import {flightShareText} from './flightShareLogic.js';
export default function FlightShare({trip}){
 const [direction,change]=useState('both')
 const hasReturn=!!flightShareText(trip,'return')
 const selected=hasReturn?direction:'both'
 const value=flightShareText(trip,selected),[message,setMessage]=useState(''),[preview,setPreview]=useState(false),textRef=useRef(null),generation=useRef(0);
 useEffect(()=>{generation.current++;setMessage('');return()=>{generation.current++}},[value,trip?.id]);
 useEffect(()=>{change('both');setPreview(false)},[trip?.id])
 if(!value&&!hasReturn)return null;
 async function copy(){
  const token=++generation.current;setMessage('');
  try{if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(value);if(token===generation.current)setMessage('Copied. Paste into Messages or another app.')}
  catch{if(token!==generation.current)return;setPreview(true);setMessage('Automatic copy unavailable. Select the text below and copy it.')}
 }
 return <div className="ft-share">{hasReturn&&<label>Include in flight text<select style={{maxWidth:'100%',minHeight:44}} value={selected} onChange={e=>change(e.target.value)}><option value="both">Both</option><option value="departure">Departure</option><option value="return">Return</option></select></label>}<div className="ft-actions"><button className="ft-share-primary" type="button" disabled={!value} onClick={copy}>Copy flight text</button><button type="button" aria-expanded={preview} onClick={()=>setPreview(v=>!v)}>{preview?'Hide text':'Preview text message'}</button>{message&&<small role="status" className="ft-share-status">{message}</small>}</div>
 {preview&&<div className="ft-share-preview"><label>Ready to paste into Messages<textarea ref={textRef} rows={Math.min(10,Math.max(4,trip.flights.length+3))} readOnly value={value} onFocus={e=>e.target.select()}/></label><p className="ft-muted">Scheduled flight details only. No booking reference, traveler names or private notes.</p></div>}
 </div>;
}
