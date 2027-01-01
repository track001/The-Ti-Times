import React,{useState,useEffect} from 'react'
import {today,nice,shift,grid,monthStep,bleeding,runs,anniversary} from './cycleDates.js'
import './cycle.css'

const blank=()=>({date:today(),time:'',kind:'OB/GYN',status:'Scheduled',note:''})
function Options({label,items,selected,choose}){
 return <div className="cy-options" role="group" aria-label={label}>{items.map(v=><button key={v} type="button" aria-pressed={selected(v)} onClick={()=>choose(v)}>{v}</button>)}</div>
}
export default function Cycle({request}){
 const [record,set]=useState(null),[date,pick]=useState(today),[month,show]=useState(()=>today().slice(0,7)),[draft,edit]=useState({}),[busy,lock]=useState(false),[msg,say]=useState(''),[visit,update]=useState(null)
 const [now,tick]=useState(today)
 useEffect(()=>{let active=true;request('read').then(r=>{if(active){set(r);edit(r.payload.days[date]||{})}}).catch(()=>{if(active)say('Couldn’t load your log. Check your sign-in and reopen this tab.')})
 const timer=setInterval(()=>tick(today()),30000)
 return()=>{active=false;clearInterval(timer)}},[])
 if(!record)return <p role="status">{msg||'Opening your calendar…'}</p>
 const {payload:data}=record,{days,placed,visits}=data, periods=runs(days), latest=periods[0], ongoing=latest?.end===now
 const dirty=JSON.stringify(draft)!==JSON.stringify(days[date]||{})
 function select(d){
  if(dirty&&!confirm('Discard your unsaved day changes?'))return
  pick(d);show(d.slice(0,7));edit(days[d]||{});say('')
 }
 async function save(payload,done){
  if(busy)return
  lock(true);say('Saving…')
  try{const r=await request('save',record.revision,payload)
   if(!r?.payload||r.revision!==record.revision+1)throw Error()
   set(r);done?.();say('Saved privately')
  }catch{say('Not saved. Check your connection. If you edited on another device, copy any notes and reopen this tab.')}
  finally{lock(false)}
 }
 function saveDay(clear=false){
  const next={...days}
  if(clear){if(!confirm('Remove this day’s entry?'))return;delete next[date]}
  else next[date]=draft
  save({...data,days:next},()=>edit(next[date]||{}))
 }
 const symptoms=draft.symptoms||[]
 const recent=Object.keys(days).filter(d=>d>=shift(now,-29)&&d<=now).sort()
 const change=(key,v)=>edit({...draft,[key]:v})
 const revise=(key,v)=>update({...visit,[key]:v})
 function saveVisit(remove=false){
  const list=[...visits],{index,...item}=visit
  if(remove){if(!confirm('Remove this visit from your tracker?'))return;list.splice(index,1)}
  else if(index==null)list.push(item)
  else list[index]=item
  save({...data,visits:list},()=>update(null))
 }
 return <section className="cy" aria-label="Period tracker">
 <header><div><small>Private · Mountain Time</small>
 <h2>{ongoing?'Period day '+latest.length:latest?latest.length+' days logged':'My period'}</h2>
 <p>{latest?nice(latest.start)+' to '+(ongoing?'today':nice(latest.end)):'Select a day to begin.'}</p></div>
 <svg viewBox="0 0 110 110" width="100" aria-hidden="true">{Array.from({length:8},(_,i)=><ellipse key={i} cx="55" cy="33" rx="14" ry="29" fill={i%2?'#ffc4b2':'#e78faf'} opacity=".58" transform={'rotate('+i*45+' 55 55)'}/>)}<circle cx="55" cy="55" r="17" fill="#ffe6b8"/></svg></header>
 <output aria-live="polite">{msg}</output>
 <fieldset disabled={busy}>
 <div className="cy-grid">
 <div><div className="cy-bar"><button aria-label="Previous month" onClick={()=>show(monthStep(month,-1))}>‹</button>
 <strong>{nice(month+'-01',{month:'long',year:'numeric'})}</strong><button aria-label="Next month" onClick={()=>show(monthStep(month,1))}>›</button></div>
 <div className="cy-calendar">{['Su','Mo','Tu','We','Th','Fr','Sa'].map(x=><small key={x}>{x}</small>)}
 {grid(month).map(d=>{const item=days[d],appt=visits.some(v=>v.date===d)
 return <button key={d} disabled={d>now&&!appt} aria-current={d===now?'date':undefined} aria-pressed={d===date} aria-label={[nice(d),item?.flow,appt?'visit':''].filter(Boolean).join(', ')} data-kind={bleeding(item)?'period':item?.flow==='Spotting'?'spot':item?'log':''} data-out={d.slice(0,7)!==month} onClick={()=>select(d)}>{+d.slice(-2)}{appt&&<i/>}</button>})}</div>
 <p className="cy-key"><span>Period</span><span>Spotting</span><span>Visit</span></p>
 <div className="cy-bar"><button onClick={()=>select(now)}>Today</button>{latest&&<button onClick={()=>select(latest.start)}>Last Start</button>}</div>
 {visits.filter(v=>v.date===date).map((v,i)=><p key={i}>{v.kind} · {v.time||v.status}</p>)}
 </div>
 <div><h3>{nice(date,{weekday:'short',month:'short',day:'numeric'})}</h3>
 {date>now?<p>See your visit below. You can log symptoms on the day.</p>:<>
 <h4>Flow</h4><Options label="Flow" items={['None','Spotting','Period','Light','Medium','Heavy']} selected={v=>draft.flow===v} choose={v=>change('flow',v)}/>
 <p className="cy-tip">Choose Period if you’re unsure how heavy it was. Log None on the first day without bleeding.</p>
 <label>Pain · {draft.pain==null?'Not logged':draft.pain+' / 10'}<input type="range" min="0" max="10" value={draft.pain??0} onChange={e=>change('pain',+e.target.value)}/></label>
 <div className="cy-bar"><button onClick={()=>change('pain',0)}>No Pain</button><button onClick={()=>change('pain',undefined)}>Skip Pain</button></div>
 <h4>What did you notice?</h4>
 <Options label="Symptoms" items={['Cramps','Left side','Right side','Backache','Bloating','Nausea','Headache','Fatigue','Clots','Pelvic pain','Pain with bowel movements']} selected={v=>symptoms.includes(v)} choose={v=>change('symptoms',symptoms.includes(v)?symptoms.filter(x=>x!==v):[...symptoms,v])}/>
 <label>Notes<textarea rows="2" placeholder="What helped? Did it affect sleep or work?" value={draft.note||''} maxLength={1800} onChange={e=>change('note',e.target.value)}/></label>
 <div className="cy-bar"><button className="cy-save" disabled={!dirty} onClick={()=>saveDay()}>Save Day</button>{days[date]&&<button onClick={()=>saveDay(true)}>Delete Day</button>}</div>
 {dirty&&<small>Unsaved changes</small>}</>}</div></div>

 <details><summary>My History &amp; Visit Summary</summary>
 <h4>Recorded periods</h4>{periods.map(r=><p key={r.start}>{nice(r.start)} to {nice(r.end)} · {r.length} {r.length===1?'day':'days'}</p>)}
 <p className="cy-tip">Only consecutive logged period days count together. Blank days are unknown.</p>
 <h4>Last 30 days</h4><p>{recent.filter(d=>bleeding(days[d])).length} period days · {recent.filter(d=>days[d].flow==='Spotting').length} spotting days</p>
 {recent.slice().reverse().map(d=><div className="cy-entry" key={d}><button onClick={()=>select(d)}>{nice(d)}</button><p>{[days[d].flow,days[d].pain!=null?'Pain '+days[d].pain+'/10':'',...(days[d].symptoms||[]),days[d].note].filter(Boolean).join(' · ')}</p></div>)}
 </details>
 <details><summary>My IUD · Liletta</summary>
 <p>Placed {nice(placed)} · Hormonal IUD</p>
 <p><strong>Birth control through {nice(anniversary(placed,8))}.</strong> Arrange removal or replacement by then. If you use it to treat heavy periods, that separate five-year treatment window ends {nice(anniversary(placed,5))}.</p>
 <p>Liletta slowly releases levonorgestrel, a progestin. It contains 52 mg in total. The other type of IUD uses copper and contains no hormones.</p>
 <p>Spotting and irregular bleeding are common in the first three to six months. Over time, periods can get lighter or stop. Acne and nausea can also occur.</p>
 <p>Contact your clinician promptly for new or persistent pelvic pain, fever, unusual discharge, heavy bleeding, or a possible pregnancy. Seek urgent medical care for severe pain, especially with dizziness or fainting.</p>
 <a href="https://www.rxabbvie.com/pdf/liletta_pi.pdf" target="_blank" rel="noreferrer">Liletta prescribing information</a> · <a href="https://www.cdc.gov/contraception/hcp/usspr/intrauterine-contraception.html" target="_blank" rel="noreferrer">CDC guide</a>
 </details>
 <details open><summary>Appointments &amp; Tests</summary>
 {visits.map((v,index)=>({...v,index})).sort((a,b)=>a.date.localeCompare(b.date)).map(v=><div className="cy-entry" key={v.index}><strong>{v.kind} · {v.status}</strong><p>{nice(v.date)} {v.time&&' · '+v.time+' MT'}</p><p>{v.note}</p><button disabled={!!visit} onClick={()=>update(v)}>Edit Visit</button></div>)}
 {!visit?<button onClick={()=>update(blank())}>Add Visit</button>:<form onSubmit={e=>{e.preventDefault();saveVisit()}}>
 <Options label="Visit type" items={['OB/GYN','Pap smear','Cervical biopsy','Ultrasound','IUD visit','Other']} selected={v=>visit.kind===v} choose={v=>revise('kind',v)}/>
 <label>Date<input type="date" required value={visit.date} onChange={e=>revise('date',e.target.value)}/></label>
 <label>Time (MT)<input type="time" value={visit.time} onChange={e=>revise('time',e.target.value)}/></label>
 <Options label="Visit status" items={['Scheduled','Completed','Follow-up needed']} selected={v=>visit.status===v} choose={v=>revise('status',v)}/>
 <label>Notes &amp; questions<textarea maxLength={2400} value={visit.note} onChange={e=>revise('note',e.target.value)}/></label>
 <div className="cy-bar"><button className="cy-save" type="submit">Save Visit</button><button type="button" onClick={()=>update(null)}>Cancel</button>{visit.index!=null&&<button type="button" onClick={()=>saveVisit(true)}>Delete Visit</button>}</div>
 </form>}
 <small>Changes here stay in your tracker. Your calendar is separate.</small>
 </details>
 <p role="status">{msg}</p>
 </fieldset></section>
}
