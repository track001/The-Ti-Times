import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {subscribeAccount,getAccountSnapshot,dialogueRequest} from './accountStorage.js';
import './privateDialogue.css';
import DialoguePair from './DialoguePair.jsx';
const empty=()=>({scores:{},answers:{},acts:'',owned:'',repair:'',checkIn:'',commitment:'',startDate:''});
const weeks=['Baseline','Week 1','Week 2','Week 3','Week 4 / Day 30'];
const display=v=>v===undefined||v===''?'Not rated':v;

const dollars=n=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n/100);
function paymentSchedule(config,entry={}){
 const total=Math.max(0,Math.round(Number(config.amount)*100)||0);
 const upfront=Math.min(total,Math.max(0,Math.round(Number(entry.upfront)*100)||0));
 const weeks=Math.min(12,Math.max(1,Math.trunc(Number(entry.installments)||config.exampleWeeks||4)));
 const remaining=total-upfront,each=Math.floor(remaining/weeks),extra=remaining%weeks;
 const first=entry.firstPayment?new Date(entry.firstPayment+"T12:00:00Z"):null;
 const rows=remaining?Array.from({length:weeks},(_,i)=>{
   const d=first&&Number.isFinite(first.getTime())?new Date(first.getTime()+i*7*86400000):null;
   return {amount:each+(i<extra?1:0),date:d?d.toISOString().slice(0,10):""};
 }):[];
 return {total,upfront,remaining,rows,weeks};
}
function FinanceSchedule({config,entry}){
 const s=paymentSchedule(config,entry);
 return <div className="pd-finance-schedule"><p><strong>{config.label}: {dollars(s.total)}</strong> · due {config.due}</p><p>Proposed up-front: {dollars(s.upfront)}{s.upfront>0&&(" · "+(entry?.upfrontDate||"date not chosen"))} · Remaining: {dollars(s.remaining)}</p>{s.rows.length>0&&<div style={{overflowX:"auto"}}><table style={{width:"100%",textAlign:"left"}}><thead><tr><th>Payment</th><th>Proposed date</th><th>Amount</th></tr></thead><tbody>{s.rows.map((r,i)=><tr key={i}><td>Week {i+1}</td><td>{r.date||"Choose first date"}</td><td>{dollars(r.amount)}</td></tr>)}</tbody></table></div>}<p>Proposal only, not a confirmed agreement. Next month's rent and essentials are separate.</p></div>
}
const financeBaseline=[
 ["incomeGoal","Monthly income needed to cover my share of essentials ($)","number"],
 ["weeklyTarget","Job applications or contract inquiries I commit to per week","number"],
 ["avenues","Employment or contract alternatives I will pursue","text"],
 ["incomeFallback","What I will do if my income plan or installment fails","text"],
 ["nextMonth","How I will cover next month's rent separately","text"],
 ["rentShare","My proposed responsibility for rent, food, Wi-Fi, utilities and other expenses","text"],
 ["chores","Household tasks I will own without reminders","text"],
 ["timeTogether","Free or low-cost time together that I will initiate","text"],
];
const financeWeekly=[
 ["paid","Actual installment paid this week ($; leave blank if not applicable)","number"],
 ["paidDate","Payment date","date"],
 ["applications","Completed job applications or contract inquiries (count)","number"],
 ["workProgress","Employment / contract progress and next step","text"],
 ["nextPayment","Next payment amount and date or revised proposal","text"],
 ["chores","Household tasks I completed independently","text"],
 ["timeTogether","Quality time I independently initiated","text"],
];
function FinanceFields({config,entry={},onChange,baseline,busy}){
 const change=(key,value)=>onChange({...entry,[key]:value});
 const fields=baseline?financeBaseline:financeWeekly;
 return <fieldset disabled={busy}><legend>{baseline?"Financial & household proposal":"Financial & household progress"}</legend>
 {baseline&&<><p>Each person can enter their own proposal before discussing it. Choose realistic amounts, dates, and actions rather than promising income you do not have.</p><div className="pd-ratings">
 <label>Available up-front payment ($)<input type="number" min="0" max={config.amount} step="0.01" value={entry.upfront??""} onChange={e=>change("upfront",e.target.value)}/></label>
 <label>Up-front payment date<input type="date" value={entry.upfrontDate||""} onChange={e=>change("upfrontDate",e.target.value)}/></label>
 <label>Number of weekly installments<select value={entry.installments||String(config.exampleWeeks||4)} onChange={e=>change("installments",e.target.value)}>{Array.from({length:12},(_,i)=><option key={i} value={i+1}>{i+1} {i===0?"week":"weeks"}</option>)}</select></label>
 <label>First installment date<input type="date" value={entry.firstPayment||""} onChange={e=>change("firstPayment",e.target.value)}/></label>
 </div><FinanceSchedule config={config} entry={entry}/></>}
 <div className="pd-ratings">{fields.map(([k,label,type])=><label key={k}>{label}{type==="text"?<textarea rows={2} maxLength={1200} value={entry[k]||""} onChange={e=>change(k,e.target.value)}/>:<input type={type} min={type==="number"?"0":undefined} step={type==="number"?(k==="paid"||k==="incomeGoal"?"0.01":"1"):undefined} placeholder={k==="weeklyTarget"?"Proposed: "+config.applicationTarget:undefined} value={entry[k]??""} onChange={e=>change(k,e.target.value)}/>}</label>)}</div>
 </fieldset>
}
function FinanceSummary({config,entry,baseline}){
 if(!entry)return null;
 return <div><h4>{baseline?"Financial & household proposal":"Financial & household progress"}</h4>{baseline&&<FinanceSchedule config={config} entry={entry}/>}<ul>{(baseline?financeBaseline:financeWeekly).map(([k,label])=>entry[k]!==undefined&&entry[k]!==""?<li key={k}><strong>{label}:</strong> {entry[k]}</li>:null)}</ul></div>
}


const reminderZone="America/Denver";
function datePlus(date,days){
 const v=new Date(date+"T12:00:00Z");
 if(!Number.isFinite(v.getTime()))return "";
 v.setUTCDate(v.getUTCDate()+days);return v.toISOString().slice(0,10);
}
function denverInstant(date,time){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^\d{2}:\d{2}$/.test(time))return null;
 const target=Date.parse(date+"T"+time+":00Z");if(!Number.isFinite(target))return null;
 const fmt=new Intl.DateTimeFormat("en-US",{timeZone:reminderZone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
 let ms=target;const parts=t=>Object.fromEntries(fmt.formatToParts(new Date(t)).filter(x=>x.type!=="literal").map(x=>[x.type,x.value]));
 for(let i=0;i<4;i++){const p=parts(ms);const local=Date.parse(p.year+"-"+p.month+"-"+p.day+"T"+p.hour+":"+p.minute+":00Z");if(local===target)return new Date(ms);ms+=target-local;}
 return null;
}
function reminderEvents(value={},startDate=""){
 const first=value.firstDate||(startDate?datePlus(startDate,7):"");
 if(!first)return [];
 const result=[];
 for(let i=0;i<4;i++){
   const date=datePlus(first,i*7),summaryDate=datePlus(date,-1);
   for(const [title,d,t,duration] of [["Weekly reflection",summaryDate,value.reflectionTime||"19:00",10],["Weekly check-in",date,value.checkInTime||"19:00",20]]){
    const start=denverInstant(d,t);if(!start)return [];
    result.push({title,week:i+1,start,end:new Date(start.getTime()+duration*60000),date:d,time:t,duration});
   }
 }
 return result;
}
const calStamp=d=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
function calendarHref(event){
 return "https://calendar.google.com/calendar/render?"+new URLSearchParams({action:"TEMPLATE",text:event.title,dates:calStamp(event.start)+"/"+calStamp(event.end),ctz:reminderZone}).toString();
}
function reminderIcs(events,minutes){
 const stamp=calStamp(new Date()),n=[10,30,60,1440].includes(Number(minutes))?Number(minutes):30;
 const rows=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Private Newspaper//Calendar Reminders//EN","CALSCALE:GREGORIAN"];
 for(const e of events){rows.push("BEGIN:VEVENT","UID:"+e.title.replaceAll(" ","-").toLowerCase()+"-"+calStamp(e.start)+"@private-newspaper.local","DTSTAMP:"+stamp,"DTSTART:"+calStamp(e.start),"DTEND:"+calStamp(e.end),"SUMMARY:"+e.title,"CLASS:PRIVATE","BEGIN:VALARM","TRIGGER:-PT"+n+"M","ACTION:DISPLAY","DESCRIPTION:"+e.title,"END:VALARM","END:VEVENT")}
 rows.push("END:VCALENDAR");return rows.join("\r\n")+"\r\n";
}
function ReminderSchedule({value={},startDate="",onChange,busy}){
 const events=reminderEvents(value,startDate),change=(k,v)=>onChange({...value,[k]:v});
 function download(){
  if(!events.length)return;
  const url=URL.createObjectURL(new Blob([reminderIcs(events,value.notice||30)],{type:"text/calendar;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download="weekly-check-ins.ics";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <fieldset disabled={busy}><legend>Optional reminders · four weeks</legend><p>Choose a shared time, then each person can add reminders to their own calendar. The reflection is scheduled the day before the 20-minute check-in. Dates and times use Mountain Time.</p>
 <div className="pd-ratings">
 <label>First 20-minute check-in<input type="date" value={value.firstDate||(startDate?datePlus(startDate,7):"")} onChange={e=>change("firstDate",e.target.value)}/></label>
 <label>Weekly check-in time<input type="time" value={value.checkInTime||"19:00"} onChange={e=>change("checkInTime",e.target.value)}/></label>
 <label>Reflection reminder time (day before)<input type="time" value={value.reflectionTime||"19:00"} onChange={e=>change("reflectionTime",e.target.value)}/></label>
 <label>Calendar file notification<select value={value.notice||"30"} onChange={e=>change("notice",e.target.value)}><option value="10">10 minutes before</option><option value="30">30 minutes before</option><option value="60">1 hour before</option><option value="1440">1 day before</option></select></label>
 </div>
 {events.length?<>
 <div className="pd-controls" style={{marginTop:12}}><button type="button" onClick={download}>Download all 8 calendar reminders (.ics)</button></div>
 <p>Import the file into your calendar, or open each Google Calendar draft below. Save the events yourself and review the notifications and calendar privacy settings. Calendar entries use neutral titles, not personal notes. Avoid importing twice.</p>
 <div className="pd-comparison">{[1,2,3,4].map(n=><details key={n}><summary>Week {n} · {events.find(e=>e.week===n&&e.duration===20)?.date}</summary>{events.filter(e=>e.week===n).map(e=><p key={e.title}><strong>{e.title}</strong> · {e.date} at {e.time} · {e.duration} min<br/><a target="_blank" rel="noreferrer" href={calendarHref(e)}>Add to Google Calendar</a></p>)}</details>)}</div>
 </>:<p>Choose the first check-in date to generate the calendar reminders.</p>}
 <p>Save your baseline draft to retain your reminder preferences. Publishing the baseline shares the proposed time, not calendar access or an automatic invitation.</p></fieldset>
}
function ReminderSummary({value,startDate}){
 if(!value)return null;
 const events=reminderEvents(value,startDate);
 return events.length?<p><strong>Proposed weekly reminder times:</strong> first check-in {events[1].date} at {events[1].time} MT; reflection the preceding day at {events[0].time} MT.</p>:null;
}

export default function PrivateDialogue(){
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot);
 const owner=auth.state==='signed-in'&&!auth.diningOnly?auth.user?.id:null;
 const [data,setData]=useState(null),[mine,setMine]=useState({}),[published,setPublished]=useState([]),[open,setOpen]=useState(false),[index,setIndex]=useState(0),[week,setWeek]=useState('Baseline'),[draft,setDraft]=useState(empty),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[dirty,setDirty]=useState(false),[all,setAll]=useState(false);
 const generation=useRef(0),slideRef=useRef(null),guard=useRef(false);
 async function refresh(showNotice=false){
  const g=++generation.current;
  try{
   const plan=(await dialogueRequest('plan'))?.[0]||null;
   if(g!==generation.current||getAccountSnapshot().user?.id!==owner)return;
   if(!plan){setData(null);setOpen(false);setMine({});setPublished([]);return}
   const [responses,shared]=await Promise.all([dialogueRequest('drafts'),dialogueRequest('published')]);
   if(g!==generation.current||getAccountSnapshot().user?.id!==owner)return;
   setData({...plan,viewer:owner});setMine(responses?.[0]?.payload||{});setPublished(shared||[]);
   if(showNotice)setNotice('Refreshed from your account.');
  }catch{if(g===generation.current){if(showNotice)setNotice('Unable to refresh. Please retry.');else setData(null)}}
 }
 useEffect(()=>{setData(null);setMine({});setPublished([]);setDraft(empty());setOpen(false);setDirty(false);setNotice('');if(owner)refresh();return()=>{generation.current++}},[owner]);
 useEffect(()=>{if(!open||dirty)return;setDraft(mine[week]||empty())},[mine,week,open,dirty]);
 useEffect(()=>{if(!owner)return;const update=()=>{if(!dirty&&!guard.current)refresh()};window.addEventListener('focus',update);return()=>window.removeEventListener('focus',update)},[owner,dirty]);
 const p=data?.payload,own=data?.owner_id===owner,other=published.find(x=>x.author_id!==owner)?.payload||{},ownPublished=published.find(x=>x.author_id===owner)?.payload||{};
 if(!owner||!p?.slides?.length||!data||data.viewer!==owner)return null;
 function change(key,value){setDirty(true);setDraft(d=>({...d,[key]:value}))}
 function toWeek(w){if(w===week)return;if(dirty&&!window.confirm('Discard unsaved edits for this week?'))return;setDirty(false);setWeek(w);setDraft(mine[w]||empty());setNotice('')}
 async function run(op,success){
  if(guard.current)return;guard.current=true;setBusy(true);setNotice('');
  try{await op();if(getAccountSnapshot().user?.id===owner){await refresh();setNotice(success);return true}}
  catch{if(getAccountSnapshot().user?.id===owner)setNotice('Could not confirm the change. Retry before leaving.')}
  finally{guard.current=false;setBusy(false)}
  return false
 }
 async function save(share){
  if(share&&!data.shared){setNotice('Share the workspace first, then choose which reflection to share.');return}
  if(share&&!confirm('Share this week’s reflection and ratings with the other participant? Your other drafts stay private.'))return;
  const next={...mine,[week]:draft};
  if(await run(async()=>{await dialogueRequest('saveDraft',next);if(share)await dialogueRequest('savePublished',{...ownPublished,[week]:draft});},share?'Saved and shared this week.':'Saved privately.'))setDirty(false);
 }
 async function retract(){if(!confirm('Remove the shared copy of this week? Your private draft is retained.'))return;const next={...ownPublished};delete next[week];await run(()=>dialogueRequest('savePublished',next),'Shared copy removed.')}
 async function shareWorkspace(){const next=!data.shared;if(!confirm(next?'After your in-person conversation, enable access for the other approved account? The presentation will appear in their newspaper. Private drafts will remain private.':'Revoke the other account’s access to this workspace and shared responses?'))return;await run(()=>dialogueRequest('sharePlan',next),next?'Workspace shared.':'Workspace private again.')}
 function move(n){setIndex(Math.max(0,Math.min(p.slides.length-1,n)));requestAnimationFrame(()=>slideRef.current?.focus({preventScroll:true}))}
 function renderSlide(s,i){return <article key={i} className="pd-slide" ref={i===index?slideRef:null} tabIndex={-1}><div className="pd-slide-kicker">Conversation · {i+1} of {p.slides.length}</div><h3>{s.title}</h3><p className="pd-subtitle">{s.subtitle}</p><DialoguePair cue={s.cue}/><ul>{s.points.map((t,n)=><li key={n}>{t}</li>)}</ul>{s.table?.rows?.length>0&&<div style={{margin:"18px 0"}}><table aria-label="Mutual accountability responsibilities" style={{width:"100%",tableLayout:"fixed",borderCollapse:"collapse",fontSize:"clamp(.8rem,2.7vw,1rem)"}}><thead><tr>{s.table.headers.map((h,j)=><th key={j} scope="col" style={{width:"50%",textAlign:"left",padding:"10px 8px",background:"#1e2c24",color:"#e4e6ca",borderBottom:"1px solid #b7c495"}}>{h}</th>)}</tr></thead><tbody>{s.table.rows.map(r=><React.Fragment key={r.topic}><tr><th colSpan={2} scope="rowgroup" style={{textAlign:"left",padding:"12px 8px 5px",color:"#d8d8b9",borderTop:"1px solid #a4967a66"}}>{r.topic}</th></tr><tr>{[r.left,r.right].map((v,j)=><td key={j} style={{width:"50%",verticalAlign:"top",padding:"5px 8px 13px",lineHeight:1.5,overflowWrap:"anywhere",borderRight:j===0?"1px solid #a4967a55":undefined}}>{v}</td>)}</tr></React.Fragment>)}</tbody></table></div>}<div className="pd-question"><strong>Discuss together</strong><p>{s.ask}</p></div>{s.source&&<a className="pd-source" href={s.source} target="_blank" rel="noreferrer">Read the supporting resource</a>}</article>}
 return <section className="pd-shell" aria-label="Private relationship conversation">
 <div className="pd-head"><div><div className="pd-kicker">Private conversation</div><h2>{p.title}</h2><p>{data.shared?'Shared between the two approved accounts.':'Only your signed-in account can open this.'}</p></div><button type="button" onClick={()=>{if(open&&dirty&&!confirm('Discard unsaved edits?'))return;if(open){setDirty(false);setDraft(mine[week]||empty())}setOpen(v=>!v)}}>{open?'Close':'Open conversation'}</button></div>
 {open&&<><div className="pd-speech"><h3>What I want to say</h3><p>{p.speech}</p></div>
 <div className="pd-controls"><button onClick={()=>setAll(v=>!v)}>{all?'Slide mode':'Scroll all slides'}</button><span>{index+1} / {p.slides.length}</span></div>
 <div className="pd-progress" aria-label="Slide progress"><div style={{width:((index+1)/p.slides.length*100)+'%'}}/></div>
 {!all&&<div className="pd-nav" aria-label="Choose slide">{p.slides.map((s,i)=><button key={i} aria-label={s.title} title={s.title} aria-current={i===index?'step':undefined} onClick={()=>move(i)}>{i+1}</button>)}</div>}
 {all?p.slides.map(renderSlide):renderSlide(p.slides[index],index)}
 {!all&&<div className="pd-controls"><button disabled={!index} onClick={()=>move(index-1)}>Previous</button><button disabled={index===p.slides.length-1} onClick={()=>move(index+1)}>Next slide</button></div>}
 <div className="pd-form"><h3>What We Could Try for 30 Days</h3>{p.trialIntro?.map((t,i)=><p key={i}>{t}</p>)}<details className="pd-plan"><summary>What We’d Each Try</summary><ul>{p.targets.map(t=><li key={t}>{t}</li>)}</ul></details><div className="pd-weeknav">{weeks.map(w=><button key={w} aria-pressed={w===week} onClick={()=>toWeek(w)} disabled={busy}>{w}</button>)}</div>
 <h3>{week}: my independent reflection</h3>{week==="Baseline"&&<label className="pd-answer">Agreed start date<input type="date" disabled={busy} value={draft.startDate||""} onChange={e=>change("startDate",e.target.value)}/></label>}{week==="Baseline"&&<ReminderSchedule value={draft.reminders||{}} startDate={draft.startDate||""} onChange={v=>change("reminders",v)} busy={busy}/>}<p>1 = consistently unmet, 3 = inconsistent, 5 = consistently met. Leave unrated if not applicable. These describe your experience, not a grade of your partner.</p>
 <fieldset disabled={busy}><legend>My experience</legend><div className="pd-ratings">{p.metrics.map((m,i)=><label key={i}><span>{m}</span><select value={draft.scores?.[i]??''} onChange={e=>change('scores',{...draft.scores,[i]:e.target.value})}><option value="">Not rated</option>{[1,2,3,4,5].map(n=><option key={n} value={String(n)}>{n} / 5</option>)}</select></label>)}</div></fieldset>
 <fieldset disabled={busy}><legend>Observable effort</legend><div className="pd-ratings">{[['acts','Supportive acts I initiated (count)'],['owned','Responsibilities I owned without reminders'],['repair','Conflict repair and reconnection'],['checkIn','Weekly check-in / date'],['commitment','My commitment and date (including finances if relevant)']].map(([k,label])=><label key={k}><span>{label}</span><input type={k==='acts'?'number':'text'} min={k==='acts'?0:undefined} maxLength={500} value={draft[k]||''} onChange={e=>change(k,e.target.value)}/></label>)}</div></fieldset>
 {p.finance&&<FinanceFields config={p.finance} entry={draft.finance||{}} onChange={v=>change("finance",v)} baseline={week==="Baseline"} busy={busy}/>}<fieldset disabled={busy}><legend>Reflect before discussing</legend>{p.questions.map((q,i)=><label className="pd-answer" key={i}>{q}<textarea maxLength={2000} rows={3} value={draft.answers?.[i]||''} onChange={e=>change('answers',{...draft.answers,[i]:e.target.value})}/></label>)}</fieldset>
 <div className="pd-controls"><button disabled={busy} onClick={()=>save(false)}>Save private draft</button>{data.shared&&<button disabled={busy} onClick={()=>save(true)}>Share this week</button>}{ownPublished[week]&&<button disabled={busy} onClick={retract}>Unshare this week</button>}<button disabled={busy||dirty} onClick={()=>refresh(true)}>Refresh</button></div>
 {dirty&&<p role="status">Unsaved changes</p>}<p role="status">{notice}</p>
 <h3>Weekly comparison</h3><p>Only intentionally shared reflections appear here. Your private draft stays private.</p><div className="pd-comparison">{weeks.map(w=><details key={w} open={w===week?true:undefined}><summary>{w} · {ownPublished[w]?'My shared copy':'Not shared by me'} · {other[w]?'Partner shared':'Partner not shared'}</summary><div className="pd-compare-grid">{[['Me',ownPublished[w]],['Partner',other[w]]].map(([label,record])=><div key={label}><h4>{label}</h4>{record?<><ul>{p.metrics.map((m,i)=><li key={i}>{m}: <strong>{display(record.scores?.[i])}</strong></li>)}</ul>{record.startDate&&<p>Agreed start: {record.startDate}</p>}{w==="Baseline"&&<ReminderSummary value={record.reminders} startDate={record.startDate}/>}<p>Supportive acts: {display(record.acts)}</p><p>Responsibilities: {record.owned||'Not entered'}</p><p>Repair: {record.repair||'Not entered'}</p><p>Check-in: {record.checkIn||'Not entered'}</p><p>Commitment: {record.commitment||'Not entered'}</p>{p.finance&&<FinanceSummary config={p.finance} entry={record.finance} baseline={w==="Baseline"}/>}{p.questions.map((q,i)=><div key={i}><strong>{q}</strong><p>{record.answers?.[i]||'Not answered'}</p></div>)}</>:<p>No shared reflection yet.</p>}</div>)}</div></details>)}</div>
 </div><details className="pd-sources"><summary>References and context</summary><p>{p.note}</p><ul>{p.sources.map(([label,url])=><li key={url}><a href={url} target="_blank" rel="noreferrer">{label}</a></li>)}</ul></details>
 {own&&<div className="pd-reminder"><h3>After our in-person conversation</h3><p>Reminder: review the presentation together first. Share only if you choose to, so both newspapers can become a common reference. You can revoke access at any time; previously read or copied information cannot be recalled.</p><button disabled={busy} onClick={shareWorkspace}>{data.shared?'Revoke shared access':'Share with partner’s newspaper'}</button><p role="status">{notice}</p></div>}
 </>}
 </section>
}
