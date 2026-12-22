import React,{createContext,useContext,useEffect,useState,useSyncExternalStore} from 'react'
import {pairRows,getAccountSnapshot,subscribeAccount} from './accountStorage.js'
import {calendarURL,mealDetails} from './mealPlan.js'
import {coloradoDate} from './omakasePlanning.js'
import './mealPlan.css'
const Access=createContext(false)
const table='paper_meal_plans'
export function MealAccess({children}){
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot)
 const id=auth.state==='signed-in'&&!auth.diningOnly?auth.user?.id:null
 const [member,setMember]=useState(null)
 useEffect(()=>{
  let active=true
  setMember(null)
  if(id)pairRows('rpc/newspaper_dining_access','','POST',{}).then(ok=>{if(active&&ok===true)setMember(id)}).catch(()=>{})
  return ()=>{active=false}
 },[id])
 return <Access.Provider value={id&&id===member?id:null}>{children}</Access.Provider>
}
export function MealPlan({place,date='',time='',saved=null}){
 const member=useContext(Access)
 const [open,setOpen]=useState(false)
 return <div className="meal-plan">
  <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)}>{saved?'Add to Google Calendar':'Plan a meal'}</button>
  {open&&<Editor key={[date,time,member,place.name||place.title].join('|')} {...{place,date,time,member,saved}}/>}
 </div>
}
function Editor({place,date,time,member,saved}){
 const [day,setDay]=useState(date||(time?coloradoDate(new Date()):''))
 const [hour,setHour]=useState(time)
 const recipeTime=Number(String(place.steps?.[0]||'').match(/^About (\d+) min/)?.[1])
 const initial=saved?.minutes||(recipeTime>=15&&recipeTime<=720?recipeTime:90)
 const [minutes,duration]=useState(initial)
 const [location,locate]=useState(saved?.location||place.address||(place.city?place.city+', CO':''))
 const [notes,note]=useState('')
 const [msg,status]=useState('')
 const [busy,working]=useState(false)
 const title=saved?.title||place.name||place.title
 const details=[saved?.details||mealDetails(place,day,hour),notes.trim()].filter(Boolean).join('\n')
 const plan={title,location,details,minutes,plan_date:day||null,plan_time:hour||null}
 const url=calendarURL(plan)
 async function save(){
  if(!member||getAccountSnapshot().user?.id!==member||busy)return
  working(true)
  try{
   await pairRows(table,'','POST',plan)
   status('Saved to both desks under Shared restaurants.')
   window.dispatchEvent(new Event('meal-plans-changed'))
  }catch(e){status(e.status===409?'Already saved on both desks.':'Could not save. Check sign-in and try again.')}
  finally{working(false)}
 }
 return <div className="meal-editor" onChange={()=>status('')}>
  <div className="meal-fields">
   <label>Date<input type="date" value={day} onChange={e=>{setDay(e.target.value);if(!e.target.value)setHour('')}}/></label>
   <label>Time (Mountain)<input type="time" value={hour} onChange={e=>{setHour(e.target.value);if(!day)setDay(coloradoDate(new Date()))}}/></label>
   <label>Duration<select value={minutes} onChange={e=>duration(Number(e.target.value))}>{[...new Set([30,60,90,120,150,180,240,initial])].sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n} minutes</option>)}</select></label>
  </div>
  <label>Location<input value={location} maxLength={500} onChange={e=>locate(e.target.value)}/></label>
  <p className="meal-description">{saved?.details||mealDetails(place,day,hour)}</p>
  <label>Extra details<textarea rows={2} maxLength={750} placeholder="Party size, reservation time, or other notes" value={notes} onChange={e=>note(e.target.value)}/></label>
  <div className="dining-actions">
   {member&&!saved&&<button type="button" disabled={busy} onClick={save}>{busy?'Saving…':'Save to both desks'}</button>}
   {url&&<a href={url} target="_blank" rel="noopener noreferrer">Add to Google Calendar</a>}
  </div>
  <small>{url?'Choose a calendar and save in Google. This does not book a table.':'Choose a date and time to open Google Calendar.'}</small>
  <p role="status">{msg}</p>
 </div>
}
export function SharedMeals(){
 const member=useContext(Access)
 return member?<List key={member} member={member}/>:null
}
function List({member}){
 const [plans,set]=useState([]),[message,report]=useState('')
 useEffect(()=>{
  let seq=0
  async function refresh(){
   const current=++seq
   try{
    const rows=await pairRows(table,'?select=*&order=plan_date.asc.nullslast,plan_time.asc.nullslast,created_at.desc')
    if(current===seq){set(rows);report('')}
   }catch{if(current===seq){set([]);report('Could not load shared meal plans.')}}
  }
  refresh()
  const timer=setInterval(()=>{if(!document.hidden)refresh()},30000)
  window.addEventListener('meal-plans-changed',refresh)
  return ()=>{seq++;clearInterval(timer);window.removeEventListener('meal-plans-changed',refresh)}
 },[])
 async function remove(p){
  if(member!==getAccountSnapshot().user?.id||!window.confirm('Remove '+p.title+' from both desks? Calendar events will stay unchanged.'))return
  try{await pairRows(table,'?id=eq.'+encodeURIComponent(p.id),'DELETE');window.dispatchEvent(new Event('meal-plans-changed'))}
  catch{report('Could not remove plan.')}
 }
 return <section className="meal-shelf"><h3>Our meal plans</h3>{message&&<p role="status">{message}</p>}
 {plans.length===0&&!message&&<small>Save a restaurant or recipe from Plan a meal.</small>}
 {plans.map(p=><details key={p.id} className="meal-plan"><summary>{p.title} · {p.plan_date||'Any day'} {p.plan_time&&p.plan_time.slice(0,5)+' MT'}</summary>
 <p>{p.location}</p><p className="meal-description">{p.details}</p>
 <MealPlan place={p} saved={p} date={p.plan_date||''} time={p.plan_time?.slice(0,5)||''}/>
 <button type="button" onClick={()=>remove(p)}>Remove from both desks</button></details>)}</section>
}
