import React,{useState} from 'react'
import {readerDevices,deviceOptions,signOut} from './accountStorage.js'
export default function Devices(){
 const [rows,set]=useState(null),[busy,lock]=useState(false),[msg,say]=useState('')
 const d=deviceOptions()
 async function run(op='list',target){
  if(busy)return
  lock(true);say('')
  try{
   if(op!=='list')await readerDevices(op,target)
   set(await readerDevices())
   say(op==='remember'?'This device is remembered.':op==='remove'?'Device removed.':'')
  }catch{say('Couldn’t update devices. Check your connection and sign in with Google again if needed.')}
  finally{lock(false)}
 }
 return <details onToggle={e=>{if(e.currentTarget.open)run()}} style={{flexBasis:'100%',maxWidth:'min(100%,26rem)',textAlign:'left',fontSize:15,lineHeight:1.5}}>
 <summary style={{padding:'10px 0',cursor:'pointer'}}>Trusted Devices</summary>
 <div style={{background:'#1d1d28',color:'#fff7e8',padding:14,border:'1px solid #857364',borderRadius:12}}>
 {!d.active&&d.available&&rows&&!rows.some(r=>r.here)&&<>
 <p>Stay signed in here for up to {d.days} days from sign-in, through {new Date(d.start+d.days*86400000).toLocaleDateString()}.</p>
 <p>Only use this on a personal device. Anyone with this unlocked browser profile can open your newspaper. This does not require Face ID.</p>
 <button disabled={busy} onClick={()=>run('remember')}>Remember This Device</button></>}
 {!d.available&&<p>This browser supports the standard session only.</p>}
 <p>Admin and other protected tools may need a fresh Google sign-in after 12 hours. Sign out and back in to renew access.</p>
 {rows?.map(r=><div key={r.sid} style={{borderTop:'1px solid #756157',paddingBlock:10}}>
 <strong>{r.here?'This device · ':''}{r.device} · {r.paper==='ti'?'Ti':'Solafliy'}</strong>
 <div>Signed in {new Date(r.started).toLocaleString()}</div>
 <div>Expires {new Date(r.until).toLocaleDateString()}</div>
 <button disabled={busy} onClick={()=>{if(confirm('End newspaper access on this device?'))r.here?signOut():run('remove',r.sid)}}>{r.here?'Forget and Sign Out':'Remove Device'}</button>
 </div>)}
 <span role="status">{busy?'Checking…':msg}</span></div></details>
}