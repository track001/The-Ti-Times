import GoogleMark from './GoogleMark.jsx';
import React,{useEffect,useRef,useState} from 'react';
import {googleAccessToken,clearGoogleAccess,signIn} from './accountStorage.js';
import {parseTravelHint,mergeHints} from './flightDiscovery.js';
const days=[30,90,180,365];
export default function FlightDiscovery({googleConnected,allFlights,onReview}){
 const [expanded,setExpanded]=useState(false),[calendar,setCalendar]=useState(true),[tasks,setTasks]=useState(true),[other,setOther]=useState(false),[windowDays,setWindowDays]=useState(180),[rows,setRows]=useState([]),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
 const mounted=useRef(true);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
 useEffect(()=>{if(!googleConnected){setRows([]);setStatus('')}},[googleConnected]);
 const results=mergeHints(rows,allFlights);
 async function scan(){
  if(!calendar&&!tasks)return;
  setRows([]);setStatus('Reading selected Google sources…');setBusy(true);
  let token,partial=false;
  try{
   token=await googleAccessToken();
   const all=async(path,params={},pageLimit=4)=>{
    let page='',items=[],n=0;
    do{
     const query=new URLSearchParams({...params,...(page?{pageToken:page}:{})});
     const r=await fetch('https://www.googleapis.com/'+path+'?'+query,{redirect:'error',headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(12000),credentials:'omit',referrerPolicy:'no-referrer'});
     if(!r.ok){if(r.status===401)clearGoogleAccess(token);throw Error('Google access is unavailable. Reconnect Calendar and Tasks if needed.')}
     const d=await r.json();items.push(...(d.items||[]));page=d.nextPageToken||'';n++;
    }while(page&&n<pageLimit);
    if(page)partial=true;return items;
   };
   const readCalendar=async()=>{
    const list=await all('calendar/v3/users/me/calendarList',{maxResults:'250',fields:'nextPageToken,items(id,summary,summaryOverride,primary,selected,accessRole)'},2);
    const candidates=list.filter(c=>c.accessRole!=='freeBusyReader'&&(c.primary||/camendar/i.test(c.summaryOverride||c.summary||'')||(other&&c.selected)));
    if(candidates.length>12)partial=true;
    const chosen=candidates.slice(0,12);const queries=await Promise.allSettled(chosen.map(async c=>{
     const events=await all('calendar/v3/calendars/'+encodeURIComponent(c.id)+'/events',{singleEvents:'true',orderBy:'startTime',timeMin:new Date().toISOString(),timeMax:new Date(Date.now()+windowDays*86400000).toISOString(),maxResults:'250',fields:'nextPageToken,items(id,summary,description,location,start,end,status,htmlLink)'});
     return events.map(e=>parseTravelHint({...e,source:c.summaryOverride||c.summary||'Google Calendar'},'calendar')).filter(Boolean)
    }));
    if(queries.some(q=>q.status==='rejected'))partial=true;
    return queries.flatMap(q=>q.status==='fulfilled'?q.value:[]);
   };
   const readTasks=async()=>{
    const lists=await all('tasks/v1/users/@me/lists',{maxResults:'100',fields:'nextPageToken,items(id,title)'},2);
    if(lists.length>12)partial=true;
    const queries=await Promise.allSettled(lists.slice(0,12).map(async l=>{
     const entries=await all('tasks/v1/lists/'+encodeURIComponent(l.id)+'/tasks',{showCompleted:'false',showDeleted:'false',showHidden:'false',maxResults:'100',fields:'nextPageToken,items(id,title,notes,due,status)'},3);
     return entries.map(e=>parseTravelHint({...e,source:l.title||'Google Tasks'},'task')).filter(Boolean)
    }));
    if(queries.some(q=>q.status==='rejected'))partial=true;
    return queries.flatMap(q=>q.status==='fulfilled'?q.value:[]);
   };
   const data=await Promise.allSettled([...(calendar?[readCalendar()]:[]),...(tasks?[readTasks()]:[])]);
   const hits=data.flatMap(x=>x.status==='fulfilled'?x.value:[]);
   if(!mounted.current)return;
   setRows(hits);
   const count=mergeHints(hits,allFlights).length;
   setStatus((data.every(x=>x.status==='rejected')?'Google sources could not be reached. Reconnect your Google services and try again.':count?count+' new flight suggestion'+(count===1?'':'s')+' found. Choose one to review.':'No additional flight suggestions found; saved flights were skipped.')+(partial||data.some(x=>x.status==='rejected')?' Some sources or older pages could not be scanned.':''));
  }catch(e){if(mounted.current)setStatus(e.message||'Could not read your Google sources.')}finally{if(mounted.current)setBusy(false)}
 }
 return <details className="ft-discovery" open={expanded} onToggle={e=>setExpanded(e.currentTarget.open)}>
 <summary><span className="ft-discovery-icon" aria-hidden="true">⌕</span> Find flights in Calendar &amp; Tasks</summary>
 {expanded&&<div className="ft-discovery-body">
 <p className="ft-muted">Look for flight numbers, routes, and times in your plans. Review each suggestion before saving. Nothing is booked or changed in Google.</p>
 {!googleConnected?<button type="button" onClick={()=>signIn(true,{returnToTab:true})}><GoogleMark/>Connect Google Calendar &amp; Tasks</button>:<>
 <div className="ft-discovery-options"><label className="ft-check"><input type="checkbox" checked={calendar} onChange={e=>setCalendar(e.target.checked)}/> Calendar (primary &amp; Camendar)</label><label className="ft-check"><input type="checkbox" checked={tasks} onChange={e=>setTasks(e.target.checked)}/> Open tasks</label>{calendar&&<><label className="ft-check"><input type="checkbox" checked={other} onChange={e=>setOther(e.target.checked)}/> Include other selected calendars</label><label>Calendar lookahead <select value={windowDays} onChange={e=>setWindowDays(Number(e.target.value))}>{days.map(d=><option key={d} value={d}>{d} days</option>)}</select></label></>}</div>
 <button type="button" disabled={busy||!calendar&&!tasks} onClick={scan}>{busy?'Scanning…':'Scan my plans'}</button>
 {status&&<p role="status" className="ft-muted">{status}</p>}
 {results.length>0&&<div className="ft-discovery-results">{results.map(h=><article key={h.id} className="ft-hint"><div><strong>{h.label}</strong><p>{h.title}</p><small>{h.kind==='calendar'?'Calendar':'Task'} · {h.source}</small>{h.timeHint&&<small>{h.timeHint}</small>}</div><button type="button" onClick={()=>onReview(h)}>Review &amp; fill form</button></article>)}</div>}
 </>}
 </div>}
 </details>
}
