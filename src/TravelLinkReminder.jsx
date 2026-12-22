import {PiggyBank,X} from 'lucide-react'
import React,{useEffect,useState} from 'react'
import {getAccountSnapshot,accountStorage,pairRows,subscribeAccount} from './accountStorage.js'
const blank={title:'',day:'',state:'Due',amount:'',notes:''}
export default function Home(){
 const auth=React.useSyncExternalStore(subscribeAccount,getAccountSnapshot)
 return auth.user&&!auth.diningOnly?<House key={auth.user.id} uid={auth.user.id}/>:null
}
function House({uid}){
 const box=React.useRef(null)

 const [items,set]=useState(null),[form,F]=useState(null),[err,E]=useState(''),[busy,B]=useState(false),[receipt,R]=useState(''),[filter,Q]=useState('')
 async function refresh(){
 const rows=await pairRows('paper_home','?select=id,title,day,paid_on,state,amount,bill_link,notes,updated,changes,intro,usage_detail&order=day.desc.nullslast')
 set(rows)
 }
 useEffect(()=>{if(!getAccountSnapshot().user)return;let live=true
 const sync=()=>{if(live)refresh().catch(()=>set(null))};sync()
 window.addEventListener('focus',sync);const t=setInterval(sync,60000)
 return()=>{live=false;clearInterval(t);window.removeEventListener('focus',sync)}
 },[])
 const [group,choose]=useState(''),[dismissed,hide]=useState(''),[recipient,permit]=useState(false)
 useEffect(()=>{if(false)pairRows('rpc/paper_rent_recipient','','POST',{}).then(x=>permit(x===true)).catch(()=>{})},[])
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
 const now=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Denver'})
 const due=recipient&&records.filter(x=>isDue(x,now)).sort((a,b)=>a.day.localeCompare(b.day))[0]
 const key=due?'solafliy:rent-alert:'+due.id+':'+due.day:''
 const remind=due&&dismissed!==key&&accountStorage.getItem(key)!=='seen'
 const groups=[...new Set(records.map(category))]
 const selected=groups.includes(group)?group:groups.includes('Rent · ZRent Portal')?'Rent · ZRent Portal':groups[0]
 const bucket=list.filter(x=>filter||category(x)===selected).sort((a,b)=>{const score=x=>x.state==='Due'&&!x.paid_on?0:1;return score(a)-score(b)||(score(a)?(b.paid_on||b.day||'').localeCompare(a.paid_on||a.day||''):(a.day||'').localeCompare(b.day||''))})
 return <>{remind&&<aside className="rent-nudge" aria-label="Rent Reminder"><button type="button" aria-label="Dismiss Rent Reminder" onClick={()=>{hide(key);accountStorage.setItem(key,'seen')}}><X size={16}/></button>
 <strong>Rent · {new Date(due.day+'T12:00:00').toLocaleDateString('en-US',{month:'long',day:'numeric'})}</strong> {due.amount!=null?'$'+Number(due.amount).toLocaleString('en-US'):''} is due on the first. Sending it a little early is fine if that’s easier, since Venmo takes a few days. If anything’s on your mind, let’s talk. <button onClick={()=>{edit(due);box.current.showModal()}}>View Rent</button></aside>}
 <button className="home-pig" data-due={!!remind} aria-label="Shared Bills" title="Track our shared bills" onClick={()=>box.current.showModal()}><PiggyBank size={19}/></button>
 <dialog ref={box} className="home-glass" aria-label="Our Shared Bills" onClose={()=>edit(null)}>
 <button aria-label="Close Bills" style={{float:'right'}} onClick={()=>box.current.close()}><X size={16}/></button>
 <h2>Our Shared Bills</h2>
 {!form&&<><p style={{lineHeight:1.48,fontSize:14}}>{note.notes}</p><button className="quiet-note" onClick={()=>edit(note)}>Edit Note</button>
 <input type="search" placeholder="Find a bill, amount, or date" value={filter} onChange={e=>Q(e.target.value)}/>
 <nav aria-label="Bill Categories" className="bill-tabs">{groups.map(g=><button key={g} aria-pressed={!filter&&g===selected} onClick={()=>{Q('');choose(g)}}>{g}</button>)}</nav>
 <div style={{maxHeight:'28dvh',overflow:'auto'}}>{bucket.map(x=><button className="home-row" key={x.id} onClick={()=>edit(x)}><span>{x.title}<small>{x.state} · {x.paid_on||x.day||'Date Pending'}</small></span><b>{x.amount!=null?'$'+Number(x.amount).toFixed(2):'Edit'}</b></button>)}</div>
 {!list.length&&<p>No matches.</p>}
 <button onClick={()=>edit(blank)}>Add Bill</button> <button onClick={()=>edit({...blank,state:'Request'})}>Ask for Information</button></>}
 {form?<form key={form.id||'new'} onSubmit={save}><div className="home-fields" hidden={!!form.intro}><label>Item or question<input required maxLength={140} value={form.title} onChange={e=>change('title',e.target.value)}/></label>
 <label>Status<select value={form.state} onChange={e=>change('state',e.target.value)}>{['Statement','Paid','Due','Waived','Reminder','Request','Answered'].map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Due or Event Date<input type="date" value={form.day||''} onChange={e=>change('day',e.target.value)}/></label><label>Amount ($)<input type="number" min="0" step=".01" value={form.amount??''} onChange={e=>change('amount',e.target.value)}/></label>
 <label>Date Paid<input type="date" value={form.paid_on||''} onChange={e=>change('paid_on',e.target.value)}/></label>
 <label>Link<input type="url" maxLength={900} pattern="https://.+" placeholder="https://" value={form.bill_link||''} onChange={e=>change('bill_link',e.target.value)}/></label>
 {/^https:\/\//.test(form.bill_link||'')&&<a href={form.bill_link} target="_blank" rel="noreferrer">Open Link</a>}</div>
 {form.usage_detail&&<Usage rows={form.usage_detail}/>}
 <label>Notes or answer<textarea maxLength={1600} value={form.notes||''} onChange={e=>change('notes',e.target.value)}/></label>
 <label hidden={!!form.intro}>Attach or replace a redacted receipt · 2 MB max<input name="receipt" type="file" accept="application/pdf,image/jpeg,image/png"/></label>
 <small>Shared with both household accounts. Remove any details you want to keep private. Choose Answered to close a request.</small>
 {form.id&&!form.intro&&<button type="button" onClick={view}>Check attachment</button>}{receipt&&<a href={receipt} download={'receipt.'+(receipt.includes('pdf;')?'pdf':receipt.includes('png;')?'png':'jpg')}>Download receipt</a>}
 {form.changes?.length>0&&<details><summary>Change History · {form.changes.length}</summary><div style={{maxHeight:112,overflow:'auto'}}>{form.changes.map(x=><p key={x.at}><small>{new Date(x.at).toLocaleString()} · {!x.who?'Record Update':x.who===uid?'You':'Partner'} · {x.fields.map(k=>fields[k]).join(', ')}</small></p>)}</div></details>}
 <span role="status">{err}</span><button disabled={busy||!form.title.trim()}>Save Together</button><button type="button" onClick={()=>edit(null)}>Cancel</button></form>:null}
 </dialog></>
}

function isDue(x,today){
 const days=(Date.parse(x.day)-Date.parse(today))/86400000
 return /\brent\b/i.test(x.title)&&x.state==='Due'&&!x.paid_on&&days>=0&&days<=7
}
function category(x){
 const t=x.title
 return /lease|move.out/i.test(t)?'Lease':/\brent\b/i.test(t)?'Rent · ZRent Portal':/waste management|trash/i.test(t)?'Trash Service':/csu|utilities/i.test(t)?'CSU Utilities':/quantum|wifi/i.test(t)?'Quantum Fiber WiFi':t
}
function Usage({rows}){
 return <details className="bill-usage"><summary>Usage, Rates, and CSU Comparison</summary>
 <p>Each comparison scales <a target="_blank" rel="noreferrer" href="https://www.csu.org/hubfs/Working-Committee/Agendas/03-16-2026-Working-Committee-Agenda-March-2026.pdf?hsLang=en#page=39">CSU’s sample residential bill</a> from 30 to 29 days. It’s an illustration. Actual neighborhood data isn’t available.</p>
 {rows.map(([service,charge,qty,unit,base,...lines])=>{
 const sample=base*29/30
 return <details key={service}><summary>{service} · ${charge.toFixed(2)} {base?(' · '+qty+' '+unit):''}</summary>
 {base>0&&<p>{Math.abs(100*(qty/sample-1)).toFixed(1)}% {qty>sample?'above':'below'} the sample of {sample.toFixed(1)} {unit}.</p>}
 {lines.map(l=><p key={l}>{l}</p>)}</details>
 })}</details>
}
