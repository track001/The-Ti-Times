import React,{useEffect,useState,useSyncExternalStore} from 'react';
import {getAccountSnapshot,subscribeAccount,recommendationAccess,listRecommendations,sendRecommendation,updateRecommendation} from './accountStorage.js';
import {makeDeskRecord} from './deskLinks.js';
import './recommendations.css';

const empty={kind:'article',title:'',url:'',note:''};
const safeURL=value=>{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password)throw Error('Enter a public HTTPS link.');return u.href};
export default function Recommendations({onSave}){
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot);
 const owner=auth.state==='signed-in'&&!auth.diningOnly?auth.user?.id:null;
 const [allowed,A]=useState(false),[rows,R]=useState([]),[open,O]=useState(false),[view,V]=useState('inbox'),[draft,D]=useState(empty),[busy,B]=useState(false),[message,M]=useState('');
 useEffect(()=>{let live=true;A(false);R([]);O(false);D(empty);if(!owner)return;
  const read=async()=>{try{const ok=await recommendationAccess();if(!live)return;A(ok===true);if(ok){const data=await listRecommendations();if(live)R(Array.isArray(data)?data:[])}}catch{if(live)A(false)}};
  read();const timer=setInterval(read,60000);window.addEventListener('focus',read);return()=>{live=false;clearInterval(timer);window.removeEventListener('focus',read)};
 },[owner]);
 if(!owner||!allowed)return null;
 const incoming=rows.filter(r=>r.recipient_id===owner),pending=incoming.filter(r=>r.status==='inbox');
 const visible=view==='sent'?rows.filter(r=>r.sender_id===owner):incoming.filter(r=>r.status===view);
 const refresh=async()=>{const data=await listRecommendations();R(Array.isArray(data)?data:[])};
 const run=async work=>{if(busy)return;B(true);M('');try{await work();await refresh()}catch(e){M(e?.message||'Could not complete the request. Try again.')}finally{B(false)}};
 const submit=e=>{e.preventDefault();run(async()=>{const url=safeURL(draft.url.trim());if(!draft.title.trim())throw Error('Enter a short title.');await sendRecommendation({...draft,title:draft.title.trim(),url,note:draft.note.trim()});D(empty);V('sent');M('Recommendation sent.');})};
 const changeStatus=(r,status)=>run(async()=>{if(status==='saved'){const record=makeDeskRecord({url:r.url,kind:r.kind,title:r.title,note:r.note||''});const result=await onSave(record);if(!result?.ok)throw Error(result?.message||'Could not save to My Desk.');}await updateRecommendation(r.id,status);M(status==='saved'?'Saved to My Desk.':status==='archived'?'Recommendation archived.':'Returned to inbox.')});
 return <section className="pair-recommendations" aria-label="Private recommendations">
  <div className="pair-rec-bar"><button type="button" aria-expanded={open} onClick={()=>{O(v=>!v);V('inbox');M('')}}><span>Recommendations</span>{pending.length>0&&<strong className="pair-rec-count">{pending.length} new</strong>}</button><button type="button" onClick={()=>{O(true);V('compose');M('')}}>Recommend a link</button></div>
  {open&&<div className="pair-rec-panel"><div className="pair-rec-heading"><h3>Private recommendations</h3><button type="button" onClick={()=>O(false)}>Close</button></div>
  <nav className="pair-rec-tabs" aria-label="Recommendation folders">{[['inbox','Inbox'],['saved','Saved'],['archived','Archive'],['sent','Sent'],['compose','New']].map(([key,label])=><button key={key} type="button" aria-pressed={view===key} onClick={()=>{V(key);M('')}}>{label}{key==='inbox'&&pending.length?(' ('+pending.length+')'):''}</button>)}</nav>
  {view==='compose'?<form onSubmit={submit} className="pair-rec-form"><label>Type<select value={draft.kind} onChange={e=>D({...draft,kind:e.target.value})}><option value="article">Article</option><option value="job">Job opportunity</option></select></label><label>Link<input type="url" required maxLength={2048} placeholder="https://…" value={draft.url} onChange={e=>D({...draft,url:e.target.value})}/></label><label>Title<input required maxLength={200} value={draft.title} onChange={e=>D({...draft,title:e.target.value})} placeholder="What are you recommending?"/></label><label>Note (optional)<textarea rows={3} maxLength={1000} value={draft.note} onChange={e=>D({...draft,note:e.target.value})} placeholder="Why you thought of them"/></label><button type="submit" disabled={busy}>Send recommendation</button></form>:<div className="pair-rec-list">{visible.length===0?<p className="muted">{view==='inbox'?'You’re caught up.':'Nothing here yet.'}</p>:visible.map(r=><article key={r.id}><small>{r.kind==='job'?'Job opportunity':'Article'} · {view==='sent'?'Sent to your partner':'Recommended by your partner'} · {new Date(r.sent_at).toLocaleDateString()}</small><a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a>{r.note&&<p>{r.note}</p>}{view!=='sent'&&<div className="pair-rec-actions">{view!=='saved'&&<button type="button" disabled={busy} onClick={()=>changeStatus(r,'saved')}>Save to My Desk</button>}{view!=='archived'&&<button type="button" disabled={busy} onClick={()=>changeStatus(r,'archived')}>Archive</button>}{view==='archived'&&<button type="button" disabled={busy} onClick={()=>changeStatus(r,'inbox')}>Return to inbox</button>}</div>}</article>)}</div>}
  {message&&<p role="status" className="pair-rec-message">{message}</p>}</div>}
 </section>
}
