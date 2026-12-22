import {MealPlan} from './MealPlan.jsx'
import React,{useEffect,useState,useSyncExternalStore} from 'react'
import {ChevronDown,Clock,ShoppingBasket} from 'lucide-react'
import {getSharedRecipes,addSharedRecipe,getAccountSnapshot,subscribeAccount} from './accountStorage.js'

const safe=s=>{try{const u=new URL(s);return u.protocol==='https:'?u.href:''}catch{return ''}}
const lines=arr=>Array.isArray(arr)?arr.map(v=>typeof v==='string'?v:JSON.stringify(v)):[]
const accent={color:'var(--dining-accent, currentColor)'}
const row={display:'flex',alignItems:'center',gap:7,flexWrap:'wrap'}
function QuickRecipe({r}){
 const steps=lines(r.steps)
 // The first line is also legible in meal plans and calendar exports.
 const time=/^About \d+ min\b/.test(steps[0])?steps.shift().split(' · '):/^Serves \d+$/.test(steps[0])?['Time not saved',steps.shift()]:[]
 const note=/^Serves \d+/.test(steps[0])?steps.shift():null
 const ingredients=lines(r.ingredients).flatMap(line=>{
   const marinade=/^Marinade: /i.test(line)
   return line.replace(/^Marinade: /i,'').split(/,\s+(?=\d|[¼½¾⅓⅔])/).map(s=>marinade?s+' (marinade)':s)
 })
 const [checked,setChecked]=useState([])
 return <details className="dining-card" style={{overflowWrap:'anywhere'}}>
  <summary className="dining-summary">
   <h3>{r.title}</h3><small>{r.cuisine}</small>
   <div style={{...row,...accent,margin:'10px 0 7px'}}><Clock size={15} aria-hidden="true"/>{time.slice(0,2).join(' · ')||'Time not saved'}</div>
   <div style={{...row,fontSize:14,marginTop:'auto'}}><ShoppingBasket size={16} aria-hidden="true"/>Ingredients &amp; timing<ChevronDown className="dining-chevron" size={16} style={{marginLeft:'auto'}} aria-hidden="true"/></div>
  </summary>
  <div className="dining-expanded">
   {time[2]&&<p style={{margin:'0 0 14px'}}>{time[2]}</p>}
   <strong>Ingredients to buy</strong>
   {ingredients.length?<><p style={{margin:'6px 0',fontSize:13}}>Check off what you have. Marks last until you leave this view.</p>
    <div style={{display:'grid',gap:3}}>{ingredients.map((v,i)=><label key={i} style={{display:'flex',alignItems:'flex-start',gap:9,padding:'6px 0',cursor:'pointer',lineHeight:1.45}}>
     <input type="checkbox" style={{width:17,height:17,minWidth:17,margin:'2px 0 0',accentColor:'var(--dining-accent)'}} checked={checked.includes(i)} onChange={()=>setChecked(prev=>prev.includes(i)?prev.filter(j=>j!==i):[...prev,i])}/>
     <span style={checked.includes(i)?{textDecoration:'line-through',opacity:.65}:{}}>{v}</span>
    </label>)}</div>
    <div style={{...row,justifyContent:'space-between',margin:'10px 0'}}><small>{ingredients.length-checked.length} left</small>{checked.length>0&&<button onClick={()=>setChecked([])}>Reset checks</button>}</div>
   </>:<p>No ingredients saved yet. Check the original recipe for the shopping list.</p>}
   {steps.length>0&&<details style={{marginBlock:14}}><summary style={{cursor:'pointer',...accent}}>Cooking steps</summary><ol>{steps.map((v,i)=><li key={i} style={{marginBottom:8}}>{v}</li>)}</ol>{note&&<small>{note}</small>}</details>}
   {safe(r.source)&&<a href={safe(r.source)} target="_blank" rel="noopener noreferrer">Open recipe</a>}
   <MealPlan place={r}/>
  </div>
 </details>
}
export default function SharedRecipeShelf(){
 const a=useSyncExternalStore(subscribeAccount,getAccountSnapshot)
 return a.user?.id&&!a.diningOnly?<Shelf key={a.user.id}/>:null
}
function Shelf(){
 const [rows,R]=useState(null),[q,Q]=useState(''),[msg,M]=useState(''),[open,O]=useState(false),[saving,S]=useState(false)
 async function refresh(){try{R(await getSharedRecipes()||[]);M('')}catch{R(null);M('Shared recipes are unavailable.')}}
 useEffect(()=>{refresh()},[])
 async function save(e){
  e.preventDefault()
  const data=new FormData(e.currentTarget),get=k=>String(data.get(k)||'').trim()
  const title=get('title'),source=safe(get('url')),minutes=get('minutes'),servings=get('servings')
  if(!source||!title){M('Enter a name and a valid HTTPS recipe link.');return}
  S(true)
  try{
   await addSharedRecipe({title,cuisine:get('cuisine')||'Other',source,ingredients:get('ingredients').split(/\r?\n/).map(s=>s.trim()).filter(Boolean),steps:minutes?['About '+minutes+' min'+(servings?' · Serves '+servings:'')]:servings?['Serves '+servings]:[]})
   O(false);Q('');await refresh()
  }catch{M('Unable to save this recipe.')}finally{S(false)}
 }
 return <section className="panel"><h3>Our shared recipes</h3>
  <div className="dining-actions"><button onClick={refresh}>Refresh</button><button onClick={()=>O(!open)}>{open?'Cancel':'Add recipe'}</button></div>
  <label>Search recipes <input type="search" value={q} onChange={e=>Q(e.target.value)} placeholder="Name, cuisine, or ingredient…"/></label>
  {open&&<form onSubmit={save} style={{display:'grid',gap:12,margin:'14px 0',maxWidth:500,gridTemplateColumns:'minmax(0,1fr)'}}>
   <label>Recipe <input required name="title" maxLength={180}/></label>
   <label>Cuisine <input name="cuisine" maxLength={80}/></label>
   <label>Recipe link <input type="url" name="url" maxLength={600} required/></label>
   <label>Total minutes, including marinating <input type="number" name="minutes" min="1" max="99999"/></label>
   <label>Servings <input type="number" name="servings" min="1" max="999"/></label>
   <label>Ingredients to buy <textarea name="ingredients" rows={5} maxLength={6000} placeholder="One item per line, including amounts" style={{width:'100%',boxSizing:'border-box'}}/></label>
   <button disabled={saving}>Save together</button>
  </form>}
  <div className="dining-grid" style={{marginTop:14}}>{(rows||[]).filter(r=>[r.title,r.cuisine,...lines(r.ingredients)].join(' ').toLowerCase().includes(q.trim().toLowerCase())).map(r=><QuickRecipe key={r.id} r={r}/>)}</div>
  <p role="status">{msg}</p></section>
}
