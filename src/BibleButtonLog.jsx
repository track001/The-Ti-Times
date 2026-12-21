import React from 'react';
import {accountStorage,getAccountSnapshot,subscribeAccount} from './accountStorage.js';
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const prefix='ti-bible-button-';
function read(date){try{return JSON.parse(accountStorage.getItem(prefix+date)||'{}')}catch{return {}}}
function OwnerLog({owner}){
 const [date,setDate]=React.useState(today),[entry,setEntry]=React.useState(()=>read(today())),[status,setStatus]=React.useState(''),[busy,setBusy]=React.useState(false),[rev,setRev]=React.useState(0);
 const choose=d=>{if(d){setDate(d);setEntry(read(d));setStatus('')}};
 const update=(k,v)=>setEntry(e=>({...e,[k]:v}));
 async function save(e){e.preventDefault();if(getAccountSnapshot().user?.id!==owner)return;setBusy(true);setStatus('Saving…');try{const ok=await accountStorage.setItem(prefix+date,JSON.stringify({pressed:!!entry.pressed,reference:(entry.reference||'').trim(),verse:(entry.verse||'').trim()}));setStatus(ok?'Saved privately to your account.':'Could not save. Please retry.');if(ok)setRev(v=>v+1)}finally{setBusy(false)}}
 const history=accountStorage.keys(prefix).map(k=>k.slice(prefix.length)).filter(k=>/^\d{4}-\d{2}-\d{2}$/.test(k)).sort().reverse().slice(0,14);
 return <><form onSubmit={save} className="bible-button-form"><label>Date<input type="date" value={date} max={today()} onChange={e=>choose(e.target.value)} required/></label><label className="bible-check"><input type="checkbox" checked={!!entry.pressed} onChange={e=>update('pressed',e.target.checked)}/> I pressed my Bible button today</label><label>Verse reference<input value={entry.reference||''} onChange={e=>update('reference',e.target.value)} placeholder="e.g., Psalm 46:10" maxLength={120}/></label><label>Verse or reflection (optional)<textarea value={entry.verse||''} onChange={e=>update('verse',e.target.value)} rows={3} maxLength={3000}/></label><button type="submit" disabled={busy}>Save entry</button><small role="status">{status}</small></form>{history.length>0&&<details><summary>Recent Bible button entries</summary><ul>{history.map(d=><li key={d}><button type="button" onClick={()=>choose(d)}>{d} · {read(d).pressed?'Pressed':'Not marked'}{read(d).reference?' · '+read(d).reference:''}</button></li>)}</ul></details>}</>
}
export default function BibleButtonLog(){const a=React.useSyncExternalStore(subscribeAccount,getAccountSnapshot);return <article className="church-panel bible-button-log"><h3>My Bible button</h3>{a.state==='signed-in'&&a.user?.id?<OwnerLog key={a.user.id} owner={a.user.id}/>:<p>Sign in to keep your daily Bible button log private.</p>}</article>}
