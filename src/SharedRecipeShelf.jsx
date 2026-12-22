import {MealPlan} from './MealPlan.jsx'
import {addedLabel,filterRecipes} from './recipeFilters.js'
import './recipeFilters.css'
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
   {addedLabel(r.added_at)&&<small className="recipe-added">Added {addedLabel(r.added_at)}</small>}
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
 const [ingredients,setIngredients]=useState(''),[maxTime,setMaxTime]=useState(''),[from,setFrom]=useState(''),[to,setTo]=useState(''),[sort,setSort]=useState('newest')
 const visible=filterRecipes(rows||[],{ingredients,query:q,maxTime,from,to,sort})
 const filtered=Boolean(ingredients||q||maxTime||from||to||sort!=='newest')
 function clearFilters(){setIngredients('');Q('');setMaxTime('');setFrom('');setTo('');setSort('newest')}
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
  <div className="recipe-filters">
   <label className="recipe-ingredient-search">Find by ingredients
    <input type="search" value={ingredients} onChange={e=>setIngredients(e.target.value)} placeholder="e.g. chicken, garlic, rice" aria-describedby="recipe-ingredient-help"/>
    <small id="recipe-ingredient-help">Matches recipes containing all entered ingredients.</small>
   </label>
   <label>Recipe name or cuisine<input type="search" value={q} onChange={e=>Q(e.target.value)} placeholder="e.g. Japanese"/></label>
   <label>Total time<select value={maxTime} onChange={e=>setMaxTime(e.target.value)}>
    <option value="">Any time</option><option value="15">15 minutes or less</option><option value="30">30 minutes or less</option><option value="45">45 minutes or less</option><option value="60">1 hour or less</option><option value="90">1½ hours or less</option><option value="120">2 hours or less</option><option value="unknown">Time not saved</option>
   </select></label>
   <label>Added on or after<input type="date" value={from} max={to||undefined} onChange={e=>setFrom(e.target.value)}/></label>
   <label>Added on or before<input type="date" value={to} min={from||undefined} onChange={e=>setTo(e.target.value)}/></label>
   <label>Sort by<select value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Newest added</option><option value="oldest">Oldest added</option><option value="fastest">Fastest first</option></select></label>
  </div>
  {rows!==null&&<div className="recipe-filter-summary"><small role="status">{visible.length} of {rows.length} recipes</small>{filtered&&<button type="button" onClick={clearFilters}>Clear filters</button>}</div>}
  {open&&<form onSubmit={save} style={{display:'grid',gap:12,margin:'14px 0',maxWidth:500,gridTemplateColumns:'minmax(0,1fr)'}}>
   <label>Recipe <input required name="title" maxLength={180}/></label>
   <label>Cuisine <input name="cuisine" maxLength={80}/></label>
   <label>Recipe link <input type="url" name="url" maxLength={600} required/></label>
   <label>Total minutes, including marinating <input type="number" name="minutes" min="1" max="99999"/></label>
   <label>Servings <input type="number" name="servings" min="1" max="999"/></label>
   <label>Ingredients to buy <textarea name="ingredients" rows={5} maxLength={6000} placeholder="One item per line, including amounts" style={{width:'100%',boxSizing:'border-box'}}/></label>
   <button disabled={saving}>Save together</button>
  </form>}
  <div className="dining-grid" style={{marginTop:14}}>{visible.map(r=><QuickRecipe key={r.id} r={r}/>)}</div>
  {rows!==null&&visible.length===0&&<p>{rows.length?'No recipes match. Try removing a filter.':'No shared recipes yet.'}</p>}
  <p role="status">{msg}</p></section>
}
