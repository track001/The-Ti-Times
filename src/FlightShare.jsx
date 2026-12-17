import React,{useEffect,useRef,useState} from 'react';
import {flightShareText} from './flightShareLogic.js';
export default function FlightShare({trip}){
 const value=flightShareText(trip),[message,setMessage]=useState(''),[preview,setPreview]=useState(false),textRef=useRef(null),generation=useRef(0);
 useEffect(()=>{generation.current++;setMessage('');setPreview(false);return()=>{generation.current++}},[value,trip?.id]);
 if(!value)return null;
 async function copy(){
  const token=++generation.current;setMessage('');
  try{if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(value);if(token===generation.current)setMessage('Copied. Paste into Messages or another app.')}
  catch{if(token!==generation.current)return;setPreview(true);setMessage('Automatic copy unavailable. Select the text below and copy it.')}
 }
 return <div className="ft-share"><div className="ft-actions"><button className="ft-share-primary" type="button" onClick={copy}>Copy flight text</button><button type="button" aria-expanded={preview} onClick={()=>setPreview(v=>!v)}>{preview?'Hide text':'Preview text message'}</button>{message&&<small role="status" className="ft-share-status">{message}</small>}</div>
 {preview&&<div className="ft-share-preview"><label>Ready to paste into Messages<textarea ref={textRef} rows={Math.min(10,Math.max(4,trip.flights.length+3))} readOnly value={value} onFocus={e=>e.target.select()}/></label><p className="ft-muted">Scheduled flight details only. No booking reference, traveler names or private notes.</p></div>}
 </div>;
}
