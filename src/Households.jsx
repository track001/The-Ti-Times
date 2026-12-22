import React,{useEffect,useState} from 'react'
import {manageHouseholds,getAccountSnapshot} from './accountStorage.js'
import './households.css'

export default function Households(){
 const [data,set]=useState(null),[busy,wait]=useState(false),[message,say]=useState('')
 const owner=getAccountSnapshot().user?.id
 async function act(op,args={},form){
  if(busy||!owner||getAccountSnapshot().user?.id!==owner)return
  wait(true);say('')
  try{
   const result=await manageHouseholds(op,args)
   if(getAccountSnapshot().user?.id!==owner)return
   set(result);form?.reset()
   if(op!=='list')say(op==='prepare'?'Both accounts must accept at sign-in. No email was sent.':'Household settings saved.')
  }catch{say('Could not save or load households. Refresh and check that both addresses are unique and unassigned.')}
  finally{wait(false)}
 }
 useEffect(()=>{act('list')},[owner])
 return <details className="household-panel">
  <summary>Partner sharing · Households</summary>
  <p>Each household has two seats. Reserving a name gives no access. Private desks and vaults stay individual.</p>
  <button type="button" disabled={busy} onClick={()=>act('list')}>Refresh households</button>
  <p role="status">{message}</p>
  {data?.pairs.map(h=>{
   const args={id:h.id,revision:h.revision}
   const change=(op,text)=>{if(window.confirm(text))act(op,args)}
   return <article key={h.id+'-'+h.revision}>
    <h3>{h.label} · {h.status}</h3>
    {h.members.map(m=><p key={m.email}>{m.email} · {m.accepted?(m.linked?'Linked':'Approved for first sign-in'):'Awaiting acceptance'}</p>)}
    {h.id===1?<small>Protected household. Seats are locked here to prevent accidental reassignment.</small>:<>
     {h.status==='reserved'&&<details><summary>Set up two accounts</summary>
      <p>Both Google accounts will see a request when they sign in. No email is sent. After activation these seats cannot be reassigned.</p>
      <form onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const first=form.elements.first.value.trim(),second=form.elements.second.value.trim()
       if(window.confirm('Enable acceptance for '+first+' and '+second+' in '+h.label+'?'))act('prepare',{...args,first,second},form)}}>
       <label>First Google email<input required type="email" name="first" maxLength={254}/></label>
       <label>Second Google email<input required type="email" name="second" maxLength={254}/></label>
       <button disabled={busy}>Enable acceptance at sign-in</button>
      </form></details>}
     {h.status==='pending'?<button disabled={busy} onClick={()=>change('cancel','Cancel both pending seats?')}>Cancel setup</button>:<details><summary>Rename household</summary><form onSubmit={e=>{e.preventDefault();act('rename',{...args,label:e.currentTarget.elements.label.value.trim()})}}><input required name="label" aria-label="New household name" defaultValue={h.label} maxLength={60}/><button disabled={busy}>Save name</button></form></details>}
     {h.status==='active'&&<button disabled={busy} onClick={()=>change('pause','Suspend both accounts’ newspaper access? Saved data will remain.')}>Pause access</button>}
     {h.status==='paused'&&<button disabled={busy} onClick={()=>change('resume','Restore access for the same two accounts?')}>Resume access</button>}
    </>}
   </article>
  })}
  {data&&<><form onSubmit={e=>{e.preventDefault();act('create',{label:e.currentTarget.elements.label.value.trim()},e.currentTarget)}}>
   <label>New household name<input name="label" required maxLength={60}/></label><button disabled={busy}>Reserve household</button>
  </form><details><summary>Recent membership changes</summary>{data.events.map((e,i)=><p key={i}>{new Date(e.happened_at).toLocaleString()} · {data.pairs.find(h=>h.id===e.household_id)?.label} · {e.action}</p>)}</details></>}
 </details>
}
