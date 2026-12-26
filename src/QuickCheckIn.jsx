import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {subscribeAccount,getAccountSnapshot,googleAccessToken,clearGoogleAccess} from './accountStorage.js';

const MOODS=[
 ['good','Doing well','I’m doing well today.'],
 ['okay','I’m okay','I’m doing okay today.'],
 ['tired','Mentally exhausted','I’m feeling mentally exhausted today.'],
 ['stressed','Stressed','I’m feeling stressed today.'],
 ['overwhelmed','Overwhelmed','I’m feeling overwhelmed today.'],
 ['unsure','Not sure yet','I’m not quite sure how I’m feeling today.'],
];
const SUPPORT=[
 ['listen','Someone to listen','I could use someone to listen, without needing to fix anything.'],
 ['space','Time to decompress','I could use a little time to recharge on my own.'],
 ['together','Quiet time together','I’d like some quiet time together, without needing to talk.'],
 ['climb','Climb together','I’d like to make time to climb together.'],
 ['cook','Cook dinner together','I’d like to cook dinner together.'],
 ['show','Watch a show together','I’d like to watch a show together.'],
 ['walk','Go for a walk together','I’d like to go for a walk together.'],
 ['affection','A hug or some affection','I could use a hug or some affection.'],
 ['talk','A conversation later','I’d like to talk when we both have a little space.'],
 ['none','Just sharing','I don’t need anything right now; I just wanted to share.'],
 ['unsure','I’m not sure yet','I’m not sure what would help yet, and that’s okay.'],
 ['other','Something else…',''],
];
const RATINGS=[['Mood','Low','Positive'],['Energy','Exhausted','Energized'],['Stress','Relaxed','Overwhelmed'],['Focus','Distracted','Focused'],['Connection','Disconnected','Connected']];
const calendarUrl='https://calendar.google.com/calendar/';
const localDay=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const localDate=s=>new Date(s+'T00:00:00');
const dayAfter=(s,n=1)=>{const d=localDate(s);d.setDate(d.getDate()+n);return localDay(d);};
const prettyDay=s=>new Intl.DateTimeFormat(undefined,{weekday:'short',month:'short',day:'numeric'}).format(localDate(s));
const eventDay=e=>e.start?.date||localDay(new Date(e.start?.dateTime));
const eventTime=e=>e.start?.date?'All day':new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'}).format(new Date(e.start.dateTime));
export function makeSnapshot(mood,support,note,includeRatings,ratings,feedbackRating=0,feedbackNote='',otherSupport=''){
 const selected=Array.isArray(support)?support:[support];
 const help=SUPPORT.filter(x=>selected.includes(x[0])).map(x=>x[0]==='other'?(otherSupport.trim()?'Something else that would help: '+otherSupport.trim():null):x[2]).filter(Boolean);
 const parts=[MOODS.find(x=>x[0]===mood)?.[2],...help,note.trim()||null];
 if(feedbackRating>0)parts.push('Feeling heard and supported in our interactions today: '+feedbackRating+'/5.');
 if(feedbackNote.trim())parts.push('Something I’d like Cameron to know: '+feedbackNote.trim());
 if(includeRatings)parts.push('My check-in: '+RATINGS.map(([name],i)=>name+' '+(ratings[i]==null?'Not rated':ratings[i]+'/5')).join(' · '));
 return parts.filter(Boolean).join('\n\n');
}
export function datedSnapshot(body,when=new Date()){
 if(!body)return '';
 const stamp=new Intl.DateTimeFormat(undefined,{weekday:'short',year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(when);
 return 'Check-in · '+stamp+'\n\n'+body;
}
function CheckInCalendar({openDesk}){
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot);
 const [day,setDay]=useState(()=>localDay(new Date())),[events,setEvents]=useState([]),[state,setState]=useState('idle'),[refresh,R]=useState(0);
 const connected=auth.state==='signed-in'&&auth.googleConnected;
 useEffect(()=>{
   setEvents([]);
   if(!connected){setState('idle');return;}
   let active=true;const controller=new AbortController();setState('loading');
   async function load(){
     let token;
     try{
       token=await googleAccessToken();
       const request=async(path)=>{
         const response=await fetch('https://www.googleapis.com/calendar/v3/'+path,{redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,headers:{Authorization:'Bearer '+token}});
         if(!response.ok){if(response.status===401)clearGoogleAccess(token);throw Error('Calendar access unavailable');}
         return response.json();
       };
       // Only the primary account calendar and Camendar, if present.
       const calendars=[];let page='';
       do{const res=await request('users/me/calendarList?maxResults=250'+(page?'&pageToken='+encodeURIComponent(page):''));calendars.push(...(res.items||[]));page=res.nextPageToken||'';}while(page&&active);
       const selected=[calendars.find(c=>c.primary),calendars.find(c=>(c.summaryOverride||c.summary)==='Camendar')].filter(Boolean);
       const unique=[...new Map(selected.map(c=>[c.id,c])).values()];
       if(!unique.length)throw Error('No selected calendars');
       const params=new URLSearchParams({singleEvents:'true',orderBy:'startTime',timeMin:localDate(day).toISOString(),timeMax:localDate(dayAfter(day,7)).toISOString(),maxResults:'100'});
       const results=await Promise.allSettled(unique.map(async c=>{
         const found=[];let next='';
         do{const p=new URLSearchParams(params);if(next)p.set('pageToken',next);const res=await request('calendars/'+encodeURIComponent(c.id)+'/events?'+p);found.push(...(res.items||[]));next=res.nextPageToken||'';}while(next&&active);
         return found.filter(e=>e.status!=='cancelled'&&(e.start?.date||e.start?.dateTime)).map(e=>({...e,calendarId:c.id,calendarName:c.summaryOverride||c.summary||'Calendar'}));
       }));
       if(!active)return;
       const rows=results.flatMap(r=>r.status==='fulfilled'?r.value:[]).sort((a,b)=>String(a.start.dateTime||a.start.date).localeCompare(String(b.start.dateTime||b.start.date)));
       setEvents(rows);setState(results.every(r=>r.status==='rejected')?'error':results.some(r=>r.status==='rejected')?'partial':'ready');
     }catch(e){if(active&&!controller.signal.aborted)setState('error');}
   }
   load();return()=>{active=false;controller.abort();};
 },[connected,auth.user?.id,day,refresh]);
 const eventDraft='https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:'Recharge / solo time',dates:day.replaceAll('-','')+'/'+dayAfter(day).replaceAll('-','')});
 return <aside className="check-calendar"><div><h3>Google Calendar</h3><p className="check-muted">Make room for what you need. Check your dates or set aside recharge time.</p>
 <div className="check-calendar-actions"><a href={calendarUrl} target="_blank" rel="noopener noreferrer">Open Calendar</a><a href={eventDraft} target="_blank" rel="noopener noreferrer" className="check-accent">+ Plan recharge time</a></div>
 <label className="check-date">Starting from <input type="date" value={day} onChange={e=>e.target.value&&setDay(e.target.value)}/></label>
 <div className="check-week"><button type="button" onClick={()=>setDay(dayAfter(day,-7))}>‹ Previous</button><small>{prettyDay(day)} – {prettyDay(dayAfter(day,6))}</small><button type="button" onClick={()=>setDay(dayAfter(day,7))}>Next ›</button></div>
 <p className="check-muted check-privacy">Plan recharge time opens a draft for the selected date. You choose whether to save it.</p></div>
 {!connected?<div className="check-empty"><p>Connect Google Calendar in My Desk to see your agenda here. The Calendar links work without connecting.</p><button type="button" onClick={openDesk}>Open My Desk</button></div>:<div className="check-agenda">
 {state==='loading'?<p>Loading your week…</p>:state==='error'?<><p>Calendar unavailable. Open My Desk to reconnect Google services, or open Calendar directly.</p><button type="button" onClick={openDesk}>Open My Desk ›</button></>:<>
 {state==='partial'&&<p className="check-muted">Some calendars could not load.</p>}
 {!events.length?<p>No events returned for this week.</p>:events.map((e,i)=><div className="check-event" key={e.calendarId+':'+e.id+':'+i}>{(i===0||eventDay(events[i-1])!==eventDay(e))&&<strong>{prettyDay(eventDay(e))}</strong>}<div><small>{eventTime(e)}</small><span>{e.htmlLink?<a href={e.htmlLink} target="_blank" rel="noopener noreferrer">{e.summary||'Busy'}</a>:e.summary||'Busy'}<small>{e.calendarName}</small></span></div></div>)}
 <button className="check-refresh" type="button" onClick={()=>R(v=>v+1)}>Refresh agenda</button></>}
 </div>}
 </aside>;
}
export default function QuickCheckIn({openDesk}){
 const [mood,M]=useState(''),[support,S]=useState([]),[otherSupport,OS]=useState(''),[note,N]=useState(''),[ratings,R]=useState([3,3,3,3,3]),[includeRatings,I]=useState(false),[status,T]=useState('');
 const [feedbackRating,F]=useState(0),[feedbackNote,FN]=useState(''),[stamp,ST]=useState(()=>new Date());
 const preview=useRef(null);
 const body=makeSnapshot(mood,support,note,includeRatings,ratings,feedbackRating,feedbackNote,otherSupport);
 const snapshot=datedSnapshot(body,stamp);
 const ready=Boolean(body);
 useEffect(()=>{T('');ST(new Date())},[body]);
 async function copy(){
   if(!ready)return;
   const copiedAt=new Date();ST(copiedAt);const text=datedSnapshot(body,copiedAt);
   try{await navigator.clipboard.writeText(text);T('Copied with date and time! Paste into a text, Discord message or email.');}
   catch{requestAnimationFrame(()=>{preview.current?.focus();preview.current?.select()});T('Select and copy the snapshot using your usual keyboard shortcut.');}
 }
 const toggleSupport=id=>S(old=>old.includes(id)?old.filter(x=>x!==id):['none','unsure'].includes(id)?[id]:[...old.filter(x=>!['none','unsure'].includes(x)),id]);
 const options=(items,value,set)=>items.map(([id,label])=><button key={id} type="button" aria-pressed={value===id} onClick={()=>set(value===id?'':id)}>{label}</button>);
 return <section className="check-layout" aria-label="Daily check-in and Google Calendar"><style>{`
 .check-layout{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;margin:16px 0 24px;align-items:start}.check-box,.check-calendar{border:1px solid #b69a5c88;border-radius:14px;background:rgba(24,23,22,.93);padding:18px;min-width:0;box-shadow:0 0 14px #e2bc6914}.check-box h2,.check-calendar h3{margin:0 0 6px;color:#e8ce91}.check-muted{color:#b8b2a6;font-size:12px;line-height:1.5;margin:6px 0 12px}.check-label{font-size:13px;font-weight:600;margin:14px 0 8px}.check-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.check-options button{font-size:12px;text-align:left;background:#272622;border:1px solid #b69a5c40;color:#e5d9c0;border-radius:8px;padding:8px;min-height:38px}.check-options button[aria-pressed=true]{background:#a88a3733;border-color:#e1bd77;color:#ffe4b0;box-shadow:0 0 8px #dfb96b33}.check-note,.check-snapshot{font:inherit;width:100%;background:#10151c;border:1px solid #b69a5c55;color:#e9e5dc;border-radius:8px;padding:9px;font-size:13px;resize:vertical;margin:4px 0 8px}.check-details{background:transparent;border-color:#b69a5c33;padding:10px;margin:10px 0}.check-details summary{font-size:13px;color:#d9c28f}.check-rating{display:grid;grid-template-columns:1fr auto;gap:3px;margin:7px 0;font-size:12px}.check-rating input{grid-column:1/-1;width:100%;accent-color:#d9bf83;appearance:none;height:28px;cursor:pointer;background:transparent;padding:0;border:0}.check-rating input::-webkit-slider-runnable-track{height:4px;border-radius:6px;background:#8e774d88}.check-rating input::-webkit-slider-thumb{appearance:none;width:25px;height:28px;margin-top:-12px;background:center/contain no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ctext x='16' y='26' text-anchor='middle' font-size='30' fill='%23e8ce91'%3E%E2%99%9E%3C/text%3E%3C/svg%3E");border:0;filter:drop-shadow(0 0 3px #e8ce9155)}.check-rating input::-moz-range-track{height:4px;border-radius:6px;background:#8e774d88}.check-rating input::-moz-range-thumb{width:25px;height:28px;border:0;background:center/contain no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ctext x='16' y='26' text-anchor='middle' font-size='30' fill='%23e8ce91'%3E%E2%99%9E%3C/text%3E%3C/svg%3E");filter:drop-shadow(0 0 3px #e8ce9155)}.check-actions,.check-calendar-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.check-accent,.check-actions .check-accent{color:#f3dcaa!important;border:1px solid #e1bd7777!important;background:#d9b66b13!important;box-shadow:0 0 10px #e2bc6933;border-radius:8px;padding:8px 12px;font-size:12px;text-decoration:none;display:inline-flex;align-items:center;gap:6px}.check-accent:disabled{opacity:.45;cursor:not-allowed;box-shadow:none}.check-calendar-actions a{padding:8px;border:1px solid #b69a5c55;border-radius:7px;font-size:12px;text-decoration:none}.check-date{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12px;margin:14px 0 8px}.check-date input{min-width:0;max-width:100%;background:#15191d;border-color:#b69a5c55;padding:5px}.check-week{display:flex;align-items:center;justify-content:space-between;gap:4px;border-top:1px solid #b69a5c33;padding:6px 0}.check-week button,.check-refresh,.check-empty button,.check-actions button{font-size:12px;padding:6px 8px}.check-week small{text-align:center;color:#d9c28f;font-size:11px}.check-agenda,.check-empty{background:#111721;border:1px solid #b69a5c33;border-radius:8px;padding:10px;font-size:12px;max-height:300px;overflow:auto}.check-event>strong{display:block;color:#e8ce91;margin:8px 0 3px;padding-top:6px;border-top:1px solid #b69a5c33;font-size:12px}.check-event>div{display:grid;grid-template-columns:65px minmax(0,1fr);align-items:start;gap:5px;padding:6px 0}.check-event span{overflow-wrap:anywhere}.check-event span small{display:block}.check-privacy{margin:10px 0 0}.check-status{min-height:1.4em;font-size:12px;color:#c4dcb4;margin:6px 0 0}.check-actions a{font-size:12px}.check-reset{margin-left:auto}.check-pair,.check-calendar{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(16px,3vw,42px)}.check-pair>div,.check-calendar>div{min-width:0}.check-calendar .check-empty{align-self:center;margin:0}.check-pair .check-label{margin-top:10px}.check-layout .check-options button:is(:hover,:focus-visible),.check-layout summary:hover{color:#ffe4b0;border-color:#dabb79;box-shadow:0 0 12px #dfb96b24}.check-layout .check-note,.check-layout .check-snapshot{box-sizing:border-box}.check-layout .check-snapshot{min-height:68px}.check-status:empty{display:none}@media(max-width:850px){.check-pair,.check-calendar{grid-template-columns:minmax(0,1fr);gap:8px}}@media(max-width:760px){.check-layout{grid-template-columns:1fr}.check-box,.check-calendar{padding:14px}}@media(max-width:345px){.check-options{grid-template-columns:1fr}}`}</style>
 <div className="check-box"><h2>A moment to check in</h2><p className="check-muted">No perfect words needed. Take a moment to notice how you feel, and what might help.</p>
 <div className="check-pair"><div> <div className="check-label">How are you feeling?</div><div className="check-options" role="group" aria-label="How are you feeling?">{options(MOODS,mood,M)}</div>
 <label><div className="check-label">Anything else on your mind? <small>(optional)</small></div><textarea aria-label="Optional check-in note" className="check-note" rows={4} placeholder="Something I wish I could put into words…" value={note} onChange={e=>N(e.target.value)}/></label>
</div><div> <div className="check-label">What would feel helpful? <small>(optional · choose any)</small></div><p className="check-muted" style={{margin:'0 0 9px'}}>Just a few ideas, not a to-do list. It’s okay if you don’t know what would help yet, or if nothing sounds right today.</p><div className="check-options" role="group" aria-label="What would feel helpful?">{SUPPORT.map(([id,label])=><button key={id} type="button" aria-pressed={support.includes(id)} onClick={()=>toggleSupport(id)}>{label}</button>)}</div>{support.includes('other')&&<label><span className="check-label" style={{display:'block'}}>What else would help?</span><textarea className="check-note" aria-label="Other support" rows={2} maxLength={1000} value={otherSupport} onChange={e=>OS(e.target.value)} placeholder="Something that feels right for me today…"/></label>}
</div></div>
 <details className="check-details"><summary>Feedback for Cameron (optional)</summary><p className="check-muted">This is an invitation to honest feedback, not a grade. It is always okay to skip.</p><label className="check-rating"><span>How heard and supported did you feel in our interactions today?</span><span>{feedbackRating?feedbackRating+'/5':'Not answered'}</span><input aria-label="Feeling heard and supported by Cameron" aria-valuetext={feedbackRating?feedbackRating+' out of 5':'Not answered'} type="range" min="0" max="5" step="0.5" value={feedbackRating} onChange={e=>F(Number(e.target.value))}/></label><p className="check-muted">0 = skip · 0.5 = not very heard or supported · 5 = very heard and supported · Half-point ratings available</p><label><div className="check-label">What helped you feel cared for, or what could Cameron do differently next time?</div><textarea className="check-note" aria-label="Optional feedback for Cameron" value={feedbackNote} onChange={e=>FN(e.target.value)} rows={2} placeholder="Something that helped, or something I would like us to try…"/></label><p className="check-muted">This is included in your snapshot only if you choose to answer.</p></details>
 <details className="check-details"><summary>Deeper reflection (optional)</summary>{RATINGS.map(([name,low,high],i)=><label className="check-rating" key={name}><span>{name} · {low} to {high}</span><span>{ratings[i]}/5</span><input aria-label={name} type="range" min="0.5" max="5" step="0.5" value={ratings[i]} onChange={e=>R(old=>old.map((v,j)=>i===j?Number(e.target.value):v))}/></label>)}<label><input type="checkbox" checked={includeRatings} onChange={e=>I(e.target.checked)}/> Include these ratings in my snapshot</label></details>
 <label><div className="check-label">Your snapshot</div><textarea ref={preview} className="check-snapshot" aria-label="Copyable check-in snapshot" readOnly rows={ready?5:2} value={snapshot} placeholder="Your words will appear here when you select an option."/></label>
 <div className="check-actions"><button type="button" className="check-accent" onClick={copy} disabled={!ready}>Copy check-in</button><button type="button" className="check-reset" onClick={()=>{M('');S([]);OS('');N('');R([3,3,3,3,3]);I(false);F(0);FN('');ST(new Date());T('');}}>Reset</button></div><p className="check-status" role="status">{status}</p><p className="check-muted">Only you see this until you share it. Copy the snapshot into a text, email, or Discord message if you want to send it to Cameron.</p>
 </div><CheckInCalendar openDesk={openDesk}/></section>;
}

