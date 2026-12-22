import {PiggyBank,X} from 'lucide-react'
import React,{useEffect,useState} from 'react'
import {getAccountSnapshot,pairRows,subscribeAccount} from './accountStorage.js'
const blank={title:'',day:'',state:'Due',amount:'',notes:''}
export default function Home(){
 const auth=React.useSyncExternalStore(subscribeAccount,getAccountSnapshot)
 return auth.user&&!auth.diningOnly?<House key={auth.user.id} uid={auth.user.id}/>:null
}
function House({uid}){
 const box=React.useRef(null)

 const [items,set]=useState(null),[form,F]=useState(null),[err,E]=useState(''),[busy,B]=useState(false),[receipt,R]=useState(''),[filter,Q]=useState('')
 async function refresh(){
 const rows=await pairRows('paper_home','?select=id,title,day,paid_on,state,amount,bill_link,notes,updated,changes,intro&order=day.desc.nullslast')
 set(rows)
 }
 useEffect(()=>{if(!getAccountSnapshot().user)return;let live=true
 const sync=()=>{if(live)refresh().catch(()=>set(null))};sync()
 window.addEventListener('focus',sync);const t=setInterval(sync,60000)
 return()=>{live=false;clearInterval(t);window.removeEventListener('focus',sync)}
 },[])
 const note=items?.find(x=>x.intro)
 if(!note)return null
 const records=items.filter(x=>!x.intro)
 const change=(key,value)=>F(p=>({...p,[key]:value}))
 async function save(e){
 e.preventDefault();B(true);E('')
 try{
 const {id,title,day,state,amount,notes,updated}=form
 const body={paid_on:form.paid_on||null,bill_link:form.bill_link?.trim()||null,title:title.trim(),day:day||null,state,amount:amount===''||amount==null?null:Number(amount),notes,updated:new Date().toISOString()}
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
 const edit=x=>{F(x);E('');R('')}
 const fields={day:'Due Date',paid_on:'Date Paid',bill_link:'Link',title:'Title',amount:'Amount',state:'Status',notes:'Notes',receipt:'Attachment'}
 const list=records.filter(x=>[x.title,x.notes,x.day,x.paid_on,x.amount,x.state].join(' ').toLowerCase().includes(filter.toLowerCase()))
 return <><button className="home-pig" aria-label="Shared Bills" title="Track our shared bills" onClick={()=>box.current.showModal()}><PiggyBank size={19}/></button>
 <dialog ref={box} className="home-glass" aria-label="Our Shared Bills" onClose={()=>edit(null)}>
 <button aria-label="Close Bills" style={{float:'right'}} onClick={()=>box.current.close()}><X size={16}/></button>
 <h2>Our Shared Bills</h2>
 {!form&&<><p style={{lineHeight:1.48,fontSize:14}}>{note.notes} <button onClick={()=>edit(note)}>Edit Note</button></p>
 <input type="search" placeholder="Find a bill, amount, or date" value={filter} onChange={e=>Q(e.target.value)}/>
 {['Lease','Rent','Household','Paid or Waived'].map(group=>{
 const bucket=list.filter(x=>(/lease|move.out/i.test(x.title)?'Lease':['Paid','Waived'].includes(x.state)?'Paid or Waived':/rent/i.test(x.title)?'Rent':'Household')===group).sort((a,b)=>group==='Paid or Waived'?(b.paid_on||b.day||'').localeCompare(a.paid_on||a.day||''):(a.day||'z').localeCompare(b.day||'z'))
 return bucket.length?<details key={group} open={!!filter}><summary>{group} · {bucket.length}</summary>{bucket.map(x=><button className="home-row" key={x.id} onClick={()=>edit(x)}><span>{x.title}<small>{x.state} · {x.paid_on||x.day||'Date Pending'}</small></span><b>{x.amount!=null?'$'+Number(x.amount).toFixed(2):'Edit'}</b></button>)}</details>:null})}
 {!list.length&&<p>No matches.</p>}
 <button onClick={()=>edit(blank)}>Add Bill</button> <button onClick={()=>edit({...blank,state:'Request'})}>Ask for Information</button></>}
 {form?<form key={form.id||'new'} onSubmit={save}><div className="home-fields" hidden={!!form.intro}><label>Item or question<input required maxLength={140} value={form.title} onChange={e=>change('title',e.target.value)}/></label>
 <label>Status<select value={form.state} onChange={e=>change('state',e.target.value)}>{['Paid','Due','Waived','Reminder','Request','Answered'].map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Due or Event Date<input type="date" value={form.day||''} onChange={e=>change('day',e.target.value)}/></label><label>Amount ($)<input type="number" min="0" step=".01" value={form.amount??''} onChange={e=>change('amount',e.target.value)}/></label>
 <label>Date Paid<input type="date" value={form.paid_on||''} onChange={e=>change('paid_on',e.target.value)}/></label>
 <label>Link<input type="url" maxLength={900} pattern="https://.+" placeholder="https://" value={form.bill_link||''} onChange={e=>change('bill_link',e.target.value)}/></label>
 {/^https:\/\//.test(form.bill_link||'')&&<a href={form.bill_link} target="_blank" rel="noreferrer">Open Link</a>}</div>
 <label>Notes or answer<textarea maxLength={1600} value={form.notes||''} onChange={e=>change('notes',e.target.value)}/></label>
 <label hidden={!!form.intro}>Attach or replace a redacted receipt · 2 MB max<input name="receipt" type="file" accept="application/pdf,image/jpeg,image/png"/></label>
 <small>Shared with both household accounts. Remove any details you want to keep private. Choose Answered to close a request.</small>
 {form.id&&!form.intro&&<button type="button" onClick={view}>Check attachment</button>}{receipt&&<a href={receipt} download={'receipt.'+(receipt.includes('pdf;')?'pdf':receipt.includes('png;')?'png':'jpg')}>Download receipt</a>}
 {form.changes?.length>0&&<details><summary>Change History · {form.changes.length}</summary><div style={{maxHeight:112,overflow:'auto'}}>{form.changes.map(x=><p key={x.at}><small>{new Date(x.at).toLocaleString()} · {x.who===uid?'You':'Partner'} · {x.fields.map(k=>fields[k]).join(', ')}</small></p>)}</div></details>}
 <span role="status">{err}</span><button disabled={busy||!form.title.trim()}>Save Together</button><button type="button" onClick={()=>edit(null)}>Cancel</button></form>:null}
 </dialog></>
}
