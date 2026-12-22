import React,{useEffect,useState} from 'react'
import {getAccountSnapshot,pairRows,sharedLink} from './accountStorage.js'
const blank={title:'',day:'',state:'Due',amount:'',notes:''}
export default function Home(){
 const [items,set]=useState(null),[form,F]=useState(null),[err,E]=useState(''),[busy,B]=useState(false),[receipt,R]=useState(''),[filter,Q]=useState('')
 async function refresh(){
 const rows=await pairRows('paper_home','?select=id,title,day,state,amount,notes,updated&order=day.desc.nullslast')
 set(rows)
 }
 useEffect(()=>{if(!getAccountSnapshot().user)return;let live=true
 const sync=()=>{if(live)refresh().catch(()=>set(null))};sync()
 window.addEventListener('focus',sync);const t=setInterval(sync,60000)
 return()=>{live=false;clearInterval(t);window.removeEventListener('focus',sync)}
 },[])
 if(!items?.length)return null
 const change=(key,value)=>F(p=>({...p,[key]:value}))
 async function save(e){
 e.preventDefault();B(true);E('')
 try{
 const {id,title,day,state,amount,notes,updated}=form
 const body={title:title.trim(),day:day||null,state,amount:amount===''||amount==null?null:Number(amount),notes,updated:new Date().toISOString()}
 const file=e.currentTarget.elements.receipt.files[0]
 if(file){if(file.size>2000000||!['application/pdf','image/png','image/jpeg'].includes(file.type))throw Error('Choose a PDF, JPG, or PNG up to 2 MB.')
 body.receipt=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file)})}
 const result=await pairRows('paper_home',id?'?id=eq.'+id+'&updated=eq.'+encodeURIComponent(updated):'',id?'PATCH':'POST',body)
 if(id&&!result?.length)throw Error('This entry changed. Close and reopen it before editing.')
 await refresh();F(null);R('')
 }catch(x){E(x.message||'Unable to save. Please retry.')}finally{B(false)}
 }
 async function view(){
 try{const [row]=await pairRows('paper_home','?select=receipt&id=eq.'+form.id)
 if(!/^data:(application\/pdf|image\/(png|jpeg));base64,/.test(row.receipt))return E('No attached receipt.')
 R(row.receipt)}catch{E('Unable to load receipt.')}
 }
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Denver'})
 const next=new Date(Date.now()+604800000).toLocaleDateString('sv-SE',{timeZone:'America/Denver'})
 const alerts=items.filter(x=>x.state==='Request'||(['Due','Reminder'].includes(x.state)&&x.day&&x.day<=next))
 const edit=x=>{F(x);E('');R('')}
 return <details className="house-desk" open={!!form||alerts.length>0}><summary>Our home · Bills & reminders {alerts.length?'('+alerts.length+')':''}</summary>
 <div>{alerts.map(x=><button key={x.id} onClick={()=>edit(x)}>{x.title} · {x.day&&x.day<today?'Review':x.state} {x.day} {x.amount!=null?'$'+x.amount.toFixed(2):''}</button>)}</div>
 {form?<form key={form.id||'new'} onSubmit={save}><label>Item or question<input required maxLength={140} value={form.title} onChange={e=>change('title',e.target.value)}/></label>
 <label>Status<select value={form.state} onChange={e=>change('state',e.target.value)}>{['Paid','Due','Waived','Reminder','Request','Answered'].map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Date<input type="date" value={form.day||''} onChange={e=>change('day',e.target.value)}/></label><label>Amount ($)<input type="number" min="0" step=".01" value={form.amount??''} onChange={e=>change('amount',e.target.value)}/></label>
 <label>Notes or answer<textarea maxLength={1600} value={form.notes||''} onChange={e=>change('notes',e.target.value)}/></label>
 <label>Attach or replace a redacted receipt · 2 MB max<input name="receipt" type="file" accept="application/pdf,image/jpeg,image/png"/></label>
 <small>Shared with both household accounts. Remove any details you want to keep private. Choose Answered to close a request.</small>
 {form.id&&<button type="button" onClick={view}>Check attachment</button>}{receipt&&<a href={receipt} download={'receipt.'+(receipt.includes('pdf;')?'pdf':receipt.includes('png;')?'png':'jpg')}>Download receipt</a>}
 <span role="status">{err}</span><button disabled={busy||!form.title.trim()}>Save together</button><button type="button" onClick={()=>edit(null)}>Cancel</button></form>:<>
 <button onClick={()=>edit(blank)}>Add bill</button><button onClick={()=>edit({...blank,state:'Request'})}>Ask for information</button>
 <details><summary>All records · {items.length}</summary><input type="search" placeholder="Find a bill or request" value={filter} onChange={e=>Q(e.target.value)}/><div style={{maxHeight:'40vh',overflow:'auto'}}>{items.filter(x=>(x.title+' '+x.notes).toLowerCase().includes(filter.toLowerCase())).map(x=><button style={{display:'block',width:'100%',textAlign:'left'}} key={x.id} onClick={()=>edit(x)}>{x.title} · {x.day||'Date pending'} · {x.state} {x.amount!=null?'$'+x.amount.toFixed(2):''}</button>)}</div></details></>}
 </details>
}
