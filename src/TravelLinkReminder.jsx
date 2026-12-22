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
 const [hiddenTrash,dismissTrash]=useState(""),[usage,showUsage]=useState(false)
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
 const edit=x=>{showUsage(!!x?.usage_detail?.length);F(x);E('');R('')}
 const fields={day:'Due Date',paid_on:'Date Paid',bill_link:'Link',title:'Title',amount:'Amount',state:'Status',notes:'Notes',receipt:'Attachment'}
 const list=records.filter(x=>[x.title,x.notes,x.day,x.paid_on,x.amount,x.state].join(' ').toLowerCase().includes(filter.toLowerCase()))
 const now=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Denver'})
 const trashKey='ti-trash:'+now
 const thursday=new Date(now+'T12:00:00Z').getUTCDay()===4
 const trashMessage='Please take all the trash out tonight. Pickup is early Friday morning.'
 const due=recipient&&records.filter(x=>isDue(x,now)).sort((a,b)=>a.day.localeCompare(b.day))[0]
 const key=due?'solafliy:rent-alert:'+due.id+':'+due.day:''
 const remind=due&&dismissed!==key&&accountStorage.getItem(key)!=='seen'
 const groups=[...new Set(records.map(category))]
 const selected=groups.includes(group)?group:groups.includes('Rent · ZRent Portal')?'Rent · ZRent Portal':groups[0]
 const bucket=list.filter(x=>filter||category(x)===selected).sort((a,b)=>{const score=x=>x.state==='Due'&&!x.paid_on?0:1;return score(a)-score(b)||(score(a)?(b.paid_on||b.day||'').localeCompare(a.paid_on||a.day||''):(a.day||'').localeCompare(b.day||''))})
 return <>{remind&&<aside className="rent-nudge" aria-label="Rent Reminder"><button type="button" aria-label="Dismiss Rent Reminder" onClick={()=>{hide(key);accountStorage.setItem(key,'seen')}}><X size={16}/></button>
 <strong>Rent · {new Date(due.day+'T12:00:00').toLocaleDateString('en-US',{month:'long',day:'numeric'})}</strong> {due.amount!=null?'$'+Number(due.amount).toLocaleString('en-US'):''} is due on the first. Sending it a little early is fine if that’s easier, since Venmo takes a few days. If anything’s on your mind, let’s talk. <button onClick={()=>{edit(due);box.current.showModal()}}>View Rent</button></aside>}
 {thursday&&hiddenTrash!==trashKey&&accountStorage.getItem(trashKey)!=='seen'&&<aside className="rent-nudge" aria-label="Trash Reminder"><button aria-label="Dismiss Trash Reminder" onClick={()=>{dismissTrash(trashKey);accountStorage.setItem(trashKey,'seen')}}><X size={16}/></button><strong>Thursday Trash Night</strong> {trashMessage}</aside>}
 <button className="home-pig"  data-due={!!remind} aria-label="Shared Bills" title="Track our shared bills" onClick={()=>box.current.showModal()}><PiggyBank size={19}/></button>
 <dialog ref={box} className="home-glass" aria-label="Our Shared Bills" onClose={()=>edit(null)}>
 <button aria-label="Close Bills" style={{float:'right'}} onClick={()=>box.current.close()}><X size={16}/></button>
 <h2>Our Shared Bills</h2>
 {thursday?<p className="trash-tip">{trashMessage}</p>:selected==='Trash Service'&&<small>Bins out Thursday evening for early Friday pickup.</small>}
 {!form&&<><p style={{lineHeight:1.48,fontSize:14}}>{note.notes}</p><button className="quiet-note" onClick={()=>edit(note)}>Edit Note</button>
 <input type="search" placeholder="Find a bill, amount, or date" value={filter} onChange={e=>Q(e.target.value)}/>
 <nav aria-label="Bill Categories" className="bill-tabs">{groups.map(g=><button key={g} aria-pressed={!filter&&g===selected} onClick={()=>{Q('');choose(g)}}>{g}</button>)}</nav>
 <div style={{maxHeight:'28dvh',overflow:'auto'}}>{bucket.map(x=><button className="home-row" key={x.id} onClick={()=>edit(x)}><span>{x.title}<small>{x.state} · {x.paid_on||x.day||'Date Pending'}</small></span><b>{x.amount!=null?'$'+Number(x.amount).toFixed(2):'Edit'}</b></button>)}</div>
 {!list.length&&<p>No matches.</p>}
 <button onClick={()=>edit(blank)}>Add Bill</button> <button onClick={()=>edit({...blank,state:'Request'})}>Ask for Information</button></>}
 {form?<form key={form.id||'new'} onSubmit={save} onInvalid={()=>showUsage(false)}>
 {!!form.usage_detail?.length&&<div className="bill-tabs">{['Usage & Rates','Bill Details'].map((name,i)=><button key={name} type="button" aria-pressed={usage===!i} onClick={()=>showUsage(!i)}>{name}</button>)}</div>}
 {usage&&<Usage rows={form.usage_detail}/>}
 <div className="bill-editor" hidden={usage}><div className="home-fields" hidden={!!form.intro}><label>Item or question<input required maxLength={140} value={form.title} onChange={e=>change('title',e.target.value)}/></label>
 <label>Status<select value={form.state} onChange={e=>change('state',e.target.value)}>{['Statement','Paid','Due','Waived','Reminder','Request','Answered'].map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Due or Event Date<input type="date" value={form.day||''} onChange={e=>change('day',e.target.value)}/></label><label>Amount ($)<input type="number" min="0" step=".01" value={form.amount??''} onChange={e=>change('amount',e.target.value)}/></label>
 <label>Date Paid<input type="date" value={form.paid_on||''} onChange={e=>change('paid_on',e.target.value)}/></label>
 <label>Link<input type="url" maxLength={900} pattern="https://.+" placeholder="https://" value={form.bill_link||''} onChange={e=>change('bill_link',e.target.value)}/></label>
 {/^https:\/\//.test(form.bill_link||'')&&<a href={form.bill_link} target="_blank" rel="noreferrer">Open Link</a>}</div>

 <label>Notes or answer<textarea maxLength={1600} value={form.notes||''} onChange={e=>change('notes',e.target.value)}/></label>
 <details hidden={!!form.intro}><summary>Receipts & Privacy</summary><label>Attach or replace a redacted receipt · 2 MB max<input name="receipt" type="file" accept="application/pdf,image/jpeg,image/png"/></label>
 <small>Shared with both household accounts. Remove any details you want to keep private. Choose Answered to close a request.</small>
 {form.id&&!form.intro&&<button type="button" onClick={view}>Check attachment</button>}{receipt&&<a href={receipt} download={'receipt.'+(receipt.includes('pdf;')?'pdf':receipt.includes('png;')?'png':'jpg')}>Download receipt</a>}
 </details>
 {form.changes?.length>0&&<details><summary>Change History · {form.changes.length}</summary><div style={{maxHeight:112,overflow:'auto'}}>{form.changes.map(x=><p key={x.at}><small>{new Date(x.at).toLocaleString()} · {!x.who?'Record Update':x.who===uid?'You':'Partner'} · {x.fields.map(k=>fields[k]).join(', ')}</small></p>)}</div></details>}
 </div><div className="bill-footer"><span role="status">{err}</span><button hidden={usage} disabled={busy||!form.title.trim()}>Save Together</button><button type="button" onClick={()=>edit(null)}>{usage?'Back to Bills':'Cancel'}</button></div></form>:null}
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
 const [index,pick]=useState(0)
 const [service,charge,qty,unit,base,...lines]=rows[index]
 const sample=base*29/30
 const lesson={
  Electricity:'kW measures power. A 1 kW heater running for one hour uses 1 kWh of energy. Peak hours cost more per kWh.',
  Gas:'CCF measures gas volume. Each CCF is 100 cubic feet, so this period used '+qty*100+' cubic feet of gas.',
  Water:'One cubic foot holds about 7.48 gallons. That’s roughly '+Math.round(qty*7.48).toLocaleString()+' gallons this period.',
  Wastewater:'The winter average estimates how much water goes down the drain. The volume fee uses that estimate in cubic feet.',
  Stormwater:'A flat city fee per property unit pays for storm drainage. It stays separate from metered water use.'
 }
 return <section className="bill-usage">
 <div className="bill-tabs" role="group" aria-label="Utility Services">{rows.map(([name],i)=><button type="button" key={name} aria-pressed={i===index} onClick={()=>pick(i)}>{name}</button>)}</div>
 <strong>{service} · ${charge.toFixed(2)} {qty!=null&&(' · '+qty+' '+unit)}</strong>
 <p>{lesson[service]}</p>
 {lines.map(l=><div className="utility-line" key={l}>{l}</div>)}
 {base>0&&<details><summary>Compare With CSU’s Example</summary>
 <p>{Math.abs(100*(qty/sample-1)).toFixed(1)}% {qty>sample?'above':'below'} {sample.toFixed(1)} {unit}. We scaled <a target="_blank" rel="noreferrer" href="https://www.csu.org/hubfs/Working-Committee/Agendas/03-16-2026-Working-Committee-Agenda-March-2026.pdf?hsLang=en#page=39">CSU’s sample bill</a> from 30 to 29 days. Neighborhood data is unavailable.</p></details>}
 </section>
}
