import React,{useState,useSyncExternalStore} from 'react'
import {accountStorage,subscribeAccount,getAccountSnapshot} from './accountStorage.js'
const prefix='ti-'
export default function SavedInputs(props){
 const account=useSyncExternalStore(subscribeAccount,getAccountSnapshot)
 if(!account.user||account.diningOnly||account.state!=='signed-in')return <small>Sign in to My Desk to save and reopen {props.label}.</small>
 return <Shelf key={account.user.id+props.kind} {...props}/>
}
function Shelf({kind,label,value,title,restore,disabled=false}){
 const key=prefix+'saved-input-'+kind+'-v1'
 function read(){const a=JSON.parse(accountStorage.getItem(key)||'[]');if(!Array.isArray(a))throw Error();return a.filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string'&&x.value)}
 const [list,L]=useState(()=>{try{return read()}catch{return []}}),[busy,B]=useState(false),[msg,M]=useState('')
 async function write(remove){
  if(busy)return
  B(true)
  try{
   const current=read()
   const next=remove?current.filter(x=>x.id!==remove):[{id:crypto.randomUUID(),title:String(title||label).slice(0,90),value},...current.filter(x=>JSON.stringify(x.value)!==JSON.stringify(value))]
   const json=JSON.stringify(next)
   if(next.length>30||new Blob([json]).size>60000)return M('Private shelf full. Remove an item or download a local copy.')
   if(!await accountStorage.setItem(key,json))throw Error()
   L(next);M(remove?'Removed.':'Saved to your private desk.')
  }catch{M('Save failed. Your current work is still open.')}finally{B(false)}
 }
 return <section className="saved-inputs" aria-label={'Saved '+label}>
 <button type="button" disabled={busy||disabled||!value} onClick={()=>write(null)}>Save {label}</button><small>Private account save · Avoid sensitive information.</small>
 {list.length>0&&<details><summary>Saved {label} ({list.length})</summary>{list.map(x=><div key={x.id}><button type="button" disabled={busy} onClick={()=>{try{restore(x.value);M('Reopened.')}catch{M('Could not reopen this item.')}}}>{x.title}</button> <button type="button" disabled={busy} aria-label={'Remove '+x.title} onClick={()=>{if(confirm('Remove this saved item?'))write(x.id)}}>Remove</button></div>)}</details>}
 <small role="status">{msg}</small></section>
}
