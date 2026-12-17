import React,{useEffect,useRef,useState} from 'react';

const groups=[
 ['Executive functioning',[
  ['start','Started a task without excessive delay'],['finish','Finished a task without getting sidetracked'],['switch','Transitioned between tasks easily'],['laundry','Laundry test: washed, dried, folded, and put away']
 ]],
 ['Productivity',[
  ['priorities','Completed priority tasks'],['focus','Stayed focused during routine or repetitive work'],['procrastinate','Procrastinated less than usual'],['steady','Felt productive without feeling overstimulated']
 ]],
 ['Mood and regulation',[
  ['mood','Felt emotionally regulated'],['frustration','Managed frustration effectively'],['self','Felt like myself']
 ]],
 ['Side effects (Yes = experienced)',[
  ['appetite','Reduced appetite'],['headache','Headache'],['stomach','Stomach discomfort'],['dizzy','Lightheadedness'],['anxiety','Increased anxiety'],['heart','Heart palpitations'],['sleep','Difficulty falling asleep'],['crash','Afternoon energy crash'],['fatigue','Fatigue or drowsiness']
 ]]
];
export const localDay=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const blank=()=>({morning:'',evening:'',sleepHours:'',answers:{},notes:''});
const initial=()=>({reminders:{morning:'',evening:'',morningTime:'08:00',eveningTime:'21:00'},days:{}});
const read=key=>{try{const data=JSON.parse(localStorage.getItem(key)||'null');return data&&typeof data.days==='object'&&data.days&&data.reminders?{reminders:{...initial().reminders,...data.reminders},days:data.days}:initial()}catch{return initial()}};
const exportText=(data)=>Object.entries(data.days).sort(([a],[b])=>a.localeCompare(b)).map(([date,entry])=>[
 date,
 (data.reminders.morning||'Morning reminder')+': '+(entry.morning||'Not marked'),
 (data.reminders.evening||'Evening reminder')+': '+(entry.evening||'Not marked'),
 'Sleep (hours): '+(entry.sleepHours||'Not recorded'),
 ...groups.flatMap(([title,items])=>[title,...items.map(([id,label])=>label+': '+(entry.answers?.[id]||'Not recorded'))]),
 'Notes: '+(entry.notes||'')
].join('\n')).join('\n\n');
const styles=`
.daily-checkin {border:1px solid #8885;border-radius:10px;padding:14px;margin:14px 0;min-width:0}
.daily-checkin h3 {margin:0}
.daily-checkin p {margin:8px 0}
.daily-checkin .dc-line {display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.daily-checkin .dc-routines {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px;margin:12px 0}
.daily-checkin .dc-routine {border:1px solid #8885;border-radius:8px;padding:10px;min-width:0;overflow-wrap:anywhere}
.daily-checkin .dc-routine label {display:flex;align-items:center;gap:6px;margin-top:8px}
.daily-checkin .dc-group {border-top:1px solid #8884;margin-top:12px;padding-top:8px}
.daily-checkin .dc-question {display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:7px 0;border-bottom:1px solid #8882}
.daily-checkin .dc-options {display:flex;gap:4px}
.daily-checkin .dc-options button {padding:5px 8px;font:inherit;font-size:12px;border:1px solid #8886;border-radius:5px;color:inherit;background:transparent}
.daily-checkin .dc-options button[aria-pressed=true] {border-color:#e9a8b8;background:#ad5a7833;box-shadow:inset 0 0 0 1px #e9a8b8;font-weight:bold}
.daily-checkin input:not([type=checkbox]),.daily-checkin textarea {max-width:100%;min-width:0;box-sizing:border-box;border:1px solid #8886;border-radius:5px;padding:6px;background:transparent;color:inherit;font:inherit}
.daily-checkin textarea {display:block;width:100%;margin-top:5px}
.daily-checkin .dc-caption {font-size:12px;opacity:.8}
.daily-checkin details summary {cursor:pointer}
.daily-checkin .dc-history {display:flex;gap:6px;flex-wrap:wrap;max-height:120px;overflow:auto;margin:8px 0}
@media(max-width:500px){.daily-checkin .dc-question{grid-template-columns:1fr;gap:4px}.daily-checkin .dc-options button{min-width:44px;min-height:36px}}
`;

export default function DailyCheckIn({userId}){
 const key='newspaper-private-checkin:'+userId;
 const [data,setData]=useState(()=>read(key)),[today,setToday]=useState(localDay),[date,setDate]=useState(localDay),[notice,setNotice]=useState(''),[clock,setClock]=useState(()=>new Date());
 const lastDay=useRef(today);
 useEffect(()=>{const tick=()=>{const now=new Date(),day=localDay(now);setClock(now);setToday(day)};const id=setInterval(tick,30000);return()=>clearInterval(id)},[]);
 useEffect(()=>{const previous=lastDay.current;lastDay.current=today;if(previous!==today)setDate(selected=>selected===previous?today:selected)},[today]);
 const update=next=>{setData(next);try{localStorage.setItem(key,JSON.stringify(next));setNotice('Saved on this device.')}catch{setNotice('Could not save to this device. Copy your entries before leaving.')}};
 const entry=data.days[date]||blank();
 const change=patch=>update({...data,days:{...data.days,[date]:{...entry,...patch}}});
 const configure=(field,value)=>update({...data,reminders:{...data.reminders,[field]:value}});
 const current=data.days[today]||blank();
 const nowTime=String(clock.getHours()).padStart(2,'0')+':'+String(clock.getMinutes()).padStart(2,'0');
 const due= ['morning','evening'].filter(part=>data.reminders[part]&&data.reminders[part+'Time']&&nowTime>=data.reminders[part+'Time']&&!current[part]);
 const copy=async()=>{try{await navigator.clipboard.writeText(exportText(data));setNotice('History copied.')}catch{setNotice('Clipboard unavailable. Use Download history instead.')}};
 const download=()=>{const href=URL.createObjectURL(new Blob([exportText(data)],{type:'text/plain'}));const a=document.createElement('a');a.href=href;a.download='daily-check-in-'+today+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(href),500)};
 const remove=()=>{if(!confirm('Delete the entry for '+date+' from this device?'))return;const days={...data.days};delete days[date];update({...data,days})};
 const count=Object.keys(entry.answers||{}).length;
 return <section className="daily-checkin" aria-label="Daily check-in"><style>{styles}</style>
  <div className="dc-line"><h3>Daily Check-In</h3><span className="dc-caption">Personal · on this device</span></div>
  <p className="dc-caption">Follow your clinician's instructions. Your reminder names and entries stay in this browser, not the newspaper feed or your cloud account. People with access to this device may be able to read them.</p>
  {due.length>0&&<p role="status"><strong>Today's routine:</strong> {due.map(part=>part==='morning'?'Morning':'Evening').join(' and ')} reminder still unmarked. Check your record before taking anything.</p>}
  <details><summary>Configure morning and evening reminders</summary><div className="dc-routines">{['morning','evening'].map(part=><div className="dc-routine" key={part}><strong>{part==='morning'?'Morning':'Evening'}</strong><label>Private label <input aria-label={part+' reminder label'} placeholder="Enter reminder name" value={data.reminders[part]} onChange={e=>configure(part,e.target.value)} maxLength={100}/></label><label>Reminder time <input type="time" value={data.reminders[part+'Time']} onChange={e=>configure(part+'Time',e.target.value)}/></label></div>)}</div><small>Times are editable display reminders while My Desk is open, not scheduled notifications or dosing instructions.</small></details>
  <div className="dc-line" style={{marginTop:12}}><label>Entry date <input type="date" value={date} max={today} onChange={e=>{if(e.target.value&&e.target.value<=today)setDate(e.target.value)}}/></label>{date!==today&&<button type="button" onClick={()=>setDate(today)}>Today</button>}<span className="dc-caption">{count} of {groups.reduce((n,g)=>n+g[1].length,0)} answered</span></div>
  <div className="dc-routines">{['morning','evening'].map(part=><div className="dc-routine" key={part}><strong>{data.reminders[part]||(part==='morning'?'Morning routine':'Evening routine')}</strong><p className="dc-caption">{part==='morning'?'Morning':'Evening'} · {data.reminders[part+'Time']}</p><label><input type="checkbox" checked={!!entry[part]} onChange={e=>change({[part]:e.target.checked?(date===today?new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'Time not recorded'):''})}/> {entry[part]?'Taken · '+entry[part]:'Mark as taken'}</label></div>)}</div>
  <label>Hours slept <input type="number" min="0" max="24" step="0.5" style={{width:75}} value={entry.sleepHours} onChange={e=>change({sleepHours:e.target.value})}/></label>
  <details><summary style={{marginTop:12}}>Daily questions · {count} answered</summary>{groups.map(([heading,items])=><div className="dc-group" key={heading}><strong>{heading}</strong>{items.map(([id,label])=><div key={id} className="dc-question"><span id={'dc-'+id}>{label}</span><div role="group" aria-labelledby={'dc-'+id} className="dc-options">{['Yes','No','N/A'].map(answer=><button key={answer} type="button" aria-pressed={entry.answers?.[id]===answer} onClick={()=>{const answers={...entry.answers};if(answers[id]===answer)delete answers[id];else answers[id]=answer;change({answers})}}>{answer}</button>)}</div></div>)}</div>)}<p className="dc-caption">Laundry test: gather, sort, wash, transfer, dry, fold or hang, and put everything away. Choose N/A on days without laundry.</p><label>Notes (onset, wearing off, or other observations)<textarea rows="3" value={entry.notes} onChange={e=>change({notes:e.target.value})}/></label></details>
  <details style={{marginTop:12}}><summary>History · {Object.keys(data.days).length} recorded days</summary><div className="dc-history">{Object.keys(data.days).sort().reverse().map(day=><button key={day} type="button" onClick={()=>setDate(day)} aria-pressed={date===day}>{day}</button>)}</div><div className="dc-line"><button type="button" disabled={!Object.keys(data.days).length} onClick={copy}>Copy history</button><button type="button" disabled={!Object.keys(data.days).length} onClick={download}>Download history</button><button type="button" disabled={!data.days[date]} onClick={remove}>Delete selected day</button></div></details>
  <p role="status" className="dc-caption">{notice}</p>
 </section>
}
