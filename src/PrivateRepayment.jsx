import React,{useEffect,useState,useSyncExternalStore} from 'react';
import {subscribeAccount,getAccountSnapshot,repaymentRequest} from './accountStorage.js';
import './privateDialogue.css';
import './privateRepayment.css';
const money=c=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(c/100);
const dateLabel=s=>s?new Date(s).toLocaleString('en-US',{timeZone:'America/Denver',dateStyle:'medium',timeStyle:'short'})+' MT':'Not recorded';
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const cents=s=>/^\d+(?:\.\d{1,2})?$/.test(String(s))?Math.round(Number(s)*100):0;
const newItem=()=>({description:'',date:today(),amount:''});
const newDraft=s=>({creditor_name:'',debtor_name:'',items:[s?{description:s.label,date:s.due,amount:String(s.amount)}:newItem()],installments:s?.exampleWeeks||4,first_due:''});
const labels={draft:'Private draft',offered:'Awaiting signatures',executed:'Signed by both',withdrawn:'Withdrawn',declined:'Declined'};
function download(a){
 const content=a.document+'\n\nAGREEMENT RECORD\nStatus: '+labels[a.state]+'\nSHA-256: '+a.hash+'\nCreated: '+a.created_at+'\nOffered: '+(a.offered_at||'Not offered')+'\nExecuted: '+(a.executed_at||'Not executed')+'\nClosed: '+(a.closed_at||'Not closed')+'\n\nSIGNATURES\n'+(a.signatures.length?a.signatures.map(s=>[s.role,s.name,s.email,s.signed_at,s.hash,s.consent].join('\n')).join('\n\n'):'No signatures')+'\n\nPAYMENT RECORD\n'+(a.receipts.length?a.receipts.map(r=>[r.id,r.paid_on,money(r.amount_cents),r.reverses?'Correction of '+r.reverses:'Acknowledged',r.note,r.recorded_at].join(' | ')).join('\n'):'No acknowledged payments')+'\n';
 const u=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));const link=document.createElement('a');link.href=u;link.download='repayment-agreement-'+a.id+'.txt';link.click();setTimeout(()=>URL.revokeObjectURL(u),10000);
}
export default function PrivateRepayment(){const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot);const uid=auth.state==='signed-in'&&!auth.diningOnly?auth.user?.id:null;return uid?<Repayment key={uid} uid={uid}/>:null}
function Repayment({uid}){
 const [data,setData]=useState(null),[open,setOpen]=useState(false),[selected,setSelected]=useState(''),[draft,setDraft]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const owner=data?.role==='creditor',a=data?.agreements.find(x=>x.id===selected);
 async function refresh(){const v=await repaymentRequest('list');if(getAccountSnapshot().user?.id===uid)setData(v);return v}
 useEffect(()=>{let active=true;repaymentRequest('list').then(v=>{if(active&&getAccountSnapshot().user?.id===uid)setData(v)}).catch(()=>{});return()=>{active=false}},[uid]);
 async function act(op,args,next){if(busy)return;setBusy(true);setMessage('');try{const r=await repaymentRequest(op,args);await refresh();next?.(r);setMessage('Saved and confirmed.')}catch(e){setMessage('Could not confirm the change. Check the names, dates, amount, or current agreement status, then refresh and try again.')}finally{setBusy(false)}}
 if(!data||(!owner&&!data.agreements.length))return null;
 function select(id){setSelected(id);setDraft(null);setMessage('')}
 function edit(x){setDraft({id:x.id,expected_hash:x.hash,creditor_name:x.terms.creditor_name,debtor_name:x.terms.debtor_name,items:x.terms.items.map(i=>({description:i.description,date:i.date,amount:(i.cents/100).toFixed(2)})),installments:x.terms.installments,first_due:x.first_due})}
 const total=draft?.items.reduce((s,i)=>s+cents(i.amount),0)||0;
 const count=Number(draft?.installments)||1;
 const endDate=draft?.first_due&&Number.isInteger(count)&&count>=1&&count<=26?new Date(Date.parse(draft.first_due+'T12:00:00Z')+(count-1)*604800000).toISOString().slice(0,10):'';
 const set=(k,v)=>setDraft(d=>({...d,[k]:v}));
 const item=(idx,k,v)=>setDraft(d=>({...d,items:d.items.map((x,i)=>i===idx?{...x,[k]:v}:x)}));
 function save(e){e.preventDefault();if(!draft.items.every(i=>cents(i.amount)>0)){setMessage('Enter a positive dollar amount for every expense.');return}const args={...draft,installments:Number(draft.installments),items:draft.items.map(i=>({description:i.description,date:i.date,cents:cents(i.amount)}))};act('save_draft',args,r=>{setSelected(r.id);setDraft(null)})}
 return <section className="rp-shell">
 <button className="rp-toggle" type="button" aria-expanded={open} onClick={()=>{setOpen(v=>!v);if(!open)refresh().catch(()=>{})}}>Repayment Agreement <span>{open?'−':'+'}</span></button>
 {open&&<div className="rp-body"><h3>Clarity, not punishment</h3><p>I care about us, and I want money to be something we can talk about honestly, without resentment or uncertainty. This is a way to put mutually acknowledged expenses and a realistic plan in writing, rather than relying on promises or making either person guess what is expected.</p>
 {owner&&<><p>{data.context}</p><p className="rp-note">After we talk in person, and only if we both agree on the facts and payment terms, use Offer for Review to make the draft available on the other newspaper. No agreement is shared automatically.</p></>}
 <p>We can review the facts, correct anything we disagree on, and choose dates together. A financial obligation is separate from our relationship. Either person may decline an agreement; neither is required to stay together or live together.</p>
 <p className="rp-note">Only specifically listed and agreed amounts are included. Gifts and waived expenses are excluded. This is a draft reimbursement agreement, not legal advice, a notarization, or a guarantee of collection. Review the terms and seek independent Colorado legal advice before signing.</p>
 <div className="rp-actions">{owner&&<button type="button" disabled={busy} onClick={()=>{setSelected('');setDraft(newDraft(data.suggested_expense));setMessage('')}}>Prepare Private Draft</button>}<button type="button" disabled={busy} onClick={()=>refresh().catch(()=>setMessage('Refresh failed.'))}>Refresh</button></div>
 {data.agreements.map(x=><button className="rp-record" key={x.id} type="button" disabled={busy} aria-pressed={selected===x.id} onClick={()=>select(x.id)}><strong>{money(x.principal_cents)}</strong><span>{labels[x.state]} · Due {x.final_due}</span></button>)}
 {draft&&<form className="rp-form" onSubmit={save}><h4>Prepare a private draft</h4><p>Only include amounts you can both agree are owed. The suggested expense is editable and not an established debt until agreed.</p><label>Creditor's full legal name<input required maxLength={160} value={draft.creditor_name} onChange={e=>set('creditor_name',e.target.value)}/></label><label>Debtor's full legal name<input required maxLength={160} value={draft.debtor_name} onChange={e=>set('debtor_name',e.target.value)}/></label>
 {draft.items.map((i,idx)=><fieldset key={idx}><legend>Agreed expense {idx+1}</legend><label>Description<input required maxLength={220} value={i.description} onChange={e=>item(idx,'description',e.target.value)}/></label><div className="rp-grid"><label>Original due / expense date<input required type="date" value={i.date} onChange={e=>item(idx,'date',e.target.value)}/></label><label>Amount (USD)<input required inputMode="decimal" value={i.amount} onChange={e=>item(idx,'amount',e.target.value)}/></label></div>{draft.items.length>1&&<button type="button" onClick={()=>set('items',draft.items.filter((_,j)=>j!==idx))}>Remove Expense</button>}</fieldset>)}
 {draft.items.length<15&&<button type="button" onClick={()=>set('items',[...draft.items,newItem()])}>Add an Expense</button>}
 <div className="rp-grid"><label>Weekly installments<input required min="1" max="26" type="number" value={draft.installments} onChange={e=>set('installments',e.target.value)}/></label><label>First payment due<input required min={today()} type="date" value={draft.first_due} onChange={e=>set('first_due',e.target.value)}/></label></div>
 <div className="rp-summary"><strong>{money(total)} total</strong>{endDate&&<span>Final deadline: {endDate}</span>}{endDate&&total>=count&&<span>Weekly payments: {money(Math.floor(total/count))}{total%count?'–'+money(Math.ceil(total/count)):''}</span>}</div>
 <div className="rp-actions"><button disabled={busy} type="submit">Save Private Draft</button><button disabled={busy} type="button" onClick={()=>setDraft(null)}>Cancel</button></div></form>}
 {a&&!draft&&<Agreement key={a.id+a.hash+a.state} a={a} owner={owner} role={data.role} busy={busy} act={act} edit={edit}/>}
 {message&&<p role="status" className="rp-note">{message}</p>}
 </div>}</section>
}
function Agreement({a,owner,role,busy,act,edit}){
 const [name,setName]=useState(''),[consent,setConsent]=useState(false),[intent,setIntent]=useState(false),[paid,setPaid]=useState(''),[paidOn,setPaidOn]=useState(today()),[note,setNote]=useState('');
 const balance=a.principal_cents-a.receipts.reduce((s,r)=>s+(r.reverses?-r.amount_cents:r.amount_cents),0);
 const ownSig=a.signatures.some(s=>s.role===role);
 const args={id:a.id,hash:a.hash};
 return <div className="rp-agreement"><h4>{labels[a.state]}</h4><div className="rp-summary"><strong>{money(a.principal_cents)} principal</strong><span>Final due: {a.final_due}</span>{a.state==='executed'&&<strong>{money(balance)} remaining</strong>}</div>
 <pre className="rp-document">{a.document}</pre><details><summary>Document fingerprint and record dates</summary><p className="rp-hash">SHA-256: {a.hash}</p><p>Created: {dateLabel(a.created_at)}<br/>Offered: {dateLabel(a.offered_at)}<br/>Executed: {dateLabel(a.executed_at)}<br/>Closed: {dateLabel(a.closed_at)}</p></details>
 <button type="button" onClick={()=>download(a)}>Download Agreement &amp; Record</button>
 {owner&&a.state==='draft'&&<div className="rp-actions"><button type="button" disabled={busy} onClick={()=>edit(a)}>Edit Draft</button><button type="button" disabled={busy} onClick={()=>{if(window.confirm('Make this exact agreement visible to the other party for review? This does not share your relationship presentation or sign the agreement.'))act('offer',args)}}>Offer for Review</button></div>}
 <h4>Signatures</h4>{['creditor','debtor'].map(r=>{const s=a.signatures.find(x=>x.role===r);return <p key={r}><strong>{r==='creditor'?'Creditor':'Debtor'}:</strong> {s?<>{s.name} · {dateLabel(s.signed_at)}<br/><small>{s.email}</small></>:'Not signed'}</p>})}
 {a.state==='offered'&&!ownSig&&<form className="rp-form" onSubmit={e=>{e.preventDefault();if(consent&&intent&&window.confirm('Sign this exact version using your account? Both signatures are required for it to take effect.'))act('sign',{...args,name,consent,intent})}}><label>Your full legal name<input required value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/></label><label className="rp-check"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)}/>I consent to electronic records and signatures, have reviewed the full agreement, and can retain a copy.</label><label className="rp-check"><input type="checkbox" required checked={intent} onChange={e=>setIntent(e.target.checked)}/>I voluntarily intend my typed name to be my signature on this exact version. I understand both signatures are required.</label><button type="submit" disabled={busy||!consent||!intent||!name.trim()}>Sign This Exact Agreement</button></form>}
 {a.state==='offered'&&ownSig&&<p>Your signature is recorded. The agreement is not effective until both sign.</p>}
 {['draft','offered'].includes(a.state)&&<button type="button" disabled={busy} onClick={()=>{if(window.confirm('Close this unsigned or partially signed agreement? It will not take effect.'))act('withdraw',args)}}>{owner?'Withdraw Agreement':'Decline Agreement'}</button>}
 {a.state==='executed'&&<><h4>Payment history</h4>{a.receipts.length===0&&<p>No acknowledged payments yet.</p>}{a.receipts.map(r=><div className="rp-receipt" key={r.id}><strong>{r.reverses?'Correction: ':''}{money(r.amount_cents)}</strong><span>{r.paid_on} · {r.note||'Payment acknowledged'}</span><small>Recorded {dateLabel(r.recorded_at)}</small>{owner&&!r.reverses&&!a.receipts.some(x=>x.reverses===r.id)&&<button type="button" disabled={busy} onClick={()=>{const reason=window.prompt('Reason for reversing this payment record (the original remains in the history):');if(reason?.trim().length>=3)act('correct_receipt',{id:a.id,receipt_id:r.id,note:reason})}}>Correct Record</button>}</div>)}
 {owner&&balance>0&&<form className="rp-form" onSubmit={e=>{e.preventDefault();act('receipt',{id:a.id,cents:cents(paid),paid_on:paidOn,note},()=>{setPaid('');setNote('')})}}><label>Payment received (USD)<input required inputMode="decimal" value={paid} onChange={e=>setPaid(e.target.value)}/></label><label>Date received<input required type="date" max={today()} value={paidOn} onChange={e=>setPaidOn(e.target.value)}/></label><label>Receipt reference / method (optional)<input maxLength={400} value={note} onChange={e=>setNote(e.target.value)}/></label><button disabled={busy||cents(paid)<=0||cents(paid)>balance}>Acknowledge Payment Received</button></form>}</>}
 </div>
}
