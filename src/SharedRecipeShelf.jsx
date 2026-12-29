import {shoppingLines,groceryKey,publishShopping} from './recipeGrocery.js'
import {MealPlan} from './MealPlan.jsx'
import {addedLabel,filterRecipes} from './recipeFilters.js'
import './recipeFilters.css'
import {recipeSourceMode} from './recipeSourceMode.js'
import React,{useEffect,useState,useSyncExternalStore} from 'react'
import {ChevronDown,Clock,ShoppingBasket,ExternalLink} from 'lucide-react'
import {getSharedGrocery,saveSharedGrocery,getSharedRecipes,addSharedRecipe,getAccountSnapshot,subscribeAccount} from './accountStorage.js'

const safe=s=>{try{const u=new URL(s);return u.protocol==='https:'?u.href:''}catch{return ''}}
const lines=arr=>Array.isArray(arr)?arr.map(v=>typeof v==='string'?v:JSON.stringify(v)):[]
function RecipePrintLink({r,expanded}){
 const source=safe(r.source),mode=recipeSourceMode(source)
 const [preview,setPreview]=useState(false)
 useEffect(()=>{if(!expanded)setPreview(false)},[expanded])
 if(mode!=='embed'&&mode!=='tab')return null
 return <div className="recipe-print">
  {mode==='embed'?<button type="button" className="recipe-print-action" aria-expanded={preview} onClick={()=>setPreview(v=>!v)}>{preview?'Close Printer Friendly':'Open Printer Friendly'}</button>:<a className="recipe-print-action" href={source} target="_blank" rel="noopener noreferrer">Open Printer Friendly <ExternalLink size={15} aria-hidden="true"/></a>}
  {mode==='embed'&&preview&&expanded&&<div className="recipe-print-preview">
   <div className="recipe-print-toolbar"><span>Publisher’s print view</span><a className="recipe-print-action" href={source} target="_blank" rel="noopener noreferrer">Open in New Tab <ExternalLink size={15} aria-hidden="true"/></a></div>
   <iframe title={r.title+' printer-friendly recipe'} src={source} sandbox="" referrerPolicy="no-referrer" />
   <small>If the preview is unavailable, open it in a new tab.</small>
  </div>}
 </div>
}
function QuickRecipe({r,expanded,onToggle}){
 const steps=lines(r.steps)
 const time=/^About \d+ min\b/.test(steps[0])?steps.shift().split(' · '):/^Serves \d+$/.test(steps[0])?['Time not saved',steps.shift()]:[]
 const note=/^Serves \d+/.test(steps[0])?steps.shift():null
 const ingredients=shoppingLines(lines(r.ingredients))
 const [checked,setChecked]=useState([])
 const [sending,setSending]=useState(false)
 const [feedback,setFeedback]=useState('')
 function toggleHave(value){
  const key=groceryKey(value)
  const indices=ingredients.flatMap((s,i)=>groceryKey(s)===key?[i]:[])
  setFeedback('')
  setChecked(old=>old.includes(indices[0])?old.filter(i=>!indices.includes(i)):[...old,...indices])
 }
 async function send(){
  if(sending)return
  setSending(true);setFeedback('')
  const id=getAccountSnapshot().user?.id
  const guard=()=>{if(!id||getAccountSnapshot().user?.id!==id)throw Error('Account changed')}
  try{
   const {added,skipped,done}=await publishShopping(ingredients,checked,()=>{guard();return getSharedGrocery()},(version,data)=>{guard();return saveSharedGrocery(version,data)})
   setFeedback([added.length?'Added '+added.length+' to shared groceries.':'Nothing new to add.',skipped.length?skipped.length+' already on the list.':'',done.length?'Already completed: '+done.join(', ')+'. Restore from My Desk if needed.':''].filter(Boolean).join(' '))
  }catch(error){
   setFeedback(error instanceof RangeError?'Check the 100-item list limit and 300-character item limit.':'Could not confirm the shared list. Try again to check for missing items.')
  }finally{setSending(false)}
 }
 return <details className="recipe-leaf" open={expanded}>
  <summary onClick={e=>{e.preventDefault();onToggle()}} className="recipe-leaf-summary">
   <div className="recipe-leaf-title"><span className="recipe-cuisine">{r.cuisine}</span><h4>{r.title}</h4>
   {addedLabel(r.added_at)&&<small className="recipe-added">Added {addedLabel(r.added_at)}</small>}</div>
   <div className="recipe-leaf-meta"><span><Clock size={16} aria-hidden="true"/>{time[0]||'Time not saved'}</span>{time[1]&&<span>{time[1]}</span>}<span><ShoppingBasket size={16} aria-hidden="true"/>{ingredients.length} ingredients</span><ChevronDown className="recipe-chevron" size={20} aria-hidden="true"/></div>
  </summary>
  <div className="recipe-leaf-body">
   <RecipePrintLink r={r} expanded={expanded}/>
   {time[2]&&<p className="recipe-prep-time">{time[2]}</p>}
   <div className="recipe-spread">
    <section className="recipe-ingredients"><div className="recipe-section-heading"><h5>Ingredients</h5><span>{ingredients.length-checked.length} left</span></div>
     {ingredients.length?<><p className="recipe-helper">Check what you have. Repeated ingredients are grouped. Water is skipped.</p><div className="recipe-checklist">{ingredients.map((v,i)=><label key={i} className={checked.includes(i)?'recipe-checked':''}><input type="checkbox" checked={checked.includes(i)} disabled={sending} onChange={()=>toggleHave(v)}/><span>{v}</span></label>)}</div>
      <div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:12}}>
       <button type="button" disabled={sending||checked.length===ingredients.length} onClick={send} style={{display:'inline-flex',alignItems:'center',justifyContent:'center',gap:7,maxWidth:'100%',whiteSpace:'normal',color:'var(--dining-accent,inherit)'}}><ShoppingBasket size={16} aria-hidden="true"/>{sending?'Checking shared list…':'Add missing to shared groceries'}</button>
       {checked.length>0&&<button type="button" disabled={sending} onClick={()=>{setChecked([]);setFeedback('')}}>Reset checks</button>}
      </div>
      {feedback&&<p className="recipe-helper" role="status">{feedback}</p>}</>:<p>No ingredients saved yet. Open the original recipe if available.</p>}
    </section>
    <section className="recipe-method"><h5>Method</h5>{steps.length?<ol>{steps.map((v,i)=><li key={i}><span>{v}</span></li>)}</ol>:<p>Cooking instructions haven’t been saved. Use the original recipe if available.</p>}{note&&<small>{note}</small>}</section>
   </div>
   <div className="recipe-leaf-footer">{recipeSourceMode(r.source)==='original'&&<a href={safe(r.source)} target="_blank" rel="noopener noreferrer">Open Original Recipe <ExternalLink size={15} aria-hidden="true"/></a>}<MealPlan place={r}/></div>
  </div>
 </details>
}
export default function SharedRecipeShelf(){
 const a=useSyncExternalStore(subscribeAccount,getAccountSnapshot)
 return a.user?.id&&!a.diningOnly?<Shelf key={a.user.id}/>:null
}
function Shelf(){
 const [rows,R]=useState(null),[q,Q]=useState(''),[msg,M]=useState(''),[open,O]=useState(false),[saving,S]=useState(false)
 const [openRecipe,setOpenRecipe]=useState(null)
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
 return <section className="panel recipe-collection"><h3>Our shared recipes</h3>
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
  <div className="recipe-book">{visible.map(r=><QuickRecipe key={r.id} r={r} expanded={openRecipe===r.id} onToggle={()=>setOpenRecipe(id=>id===r.id?null:r.id)}/>)}</div>
  {rows!==null&&visible.length===0&&<p>{rows.length?'No recipes match. Try removing a filter.':'No shared recipes yet.'}</p>}
  <p role="status">{msg}</p></section>
}
