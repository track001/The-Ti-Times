import {shoppingLines,groceryKey,publishShopping} from './recipeGrocery.js'
import {MealPlan} from './MealPlan.jsx'
import {addedLabel,filterRecipes,recipeStatus,recipeInTab} from './recipeFilters.js'
import './recipeFilters.css'
import {recipeSourceMode} from './recipeSourceMode.js'
import RecipePrintReader from './RecipePrintReader.jsx'
import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react'
import {ChevronDown,Clock,ShoppingBasket,ExternalLink,Star} from 'lucide-react'
import {getSharedGrocery,saveSharedGrocery,getSharedRecipes,addSharedRecipe,setSharedRecipeStatus,getAccountSnapshot,subscribeAccount} from './accountStorage.js'

const safe=s=>{try{const u=new URL(s);return u.protocol==='https:'?u.href:''}catch{return ''}}
const lines=arr=>Array.isArray(arr)?arr.map(v=>typeof v==='string'?v:JSON.stringify(v)):[]
const collections=[['all','All Recipes'],['classics','Classics'],['to_try','To Try'],['made','Made Before']]
const statusLabels={classic:'Classic',made:'Made Before',to_try:'To Try'}
function QuickRecipe({r,expanded,onToggle,onStatus,busy}){
 const status=recipeStatus(r),classic=status==='classic'
 const starLabel=(classic?'Remove classic star from ':'Star as a classic: ')+r.title
 const steps=lines(r.steps)
 const time=/^About \d+ min\b/.test(steps[0])?steps.shift().split(' · '):/^Serves \d+$/.test(steps[0])?['Time not saved',steps.shift()]:[]
 const note=/^Serves \d+/.test(steps[0])?steps.shift():null
 const ingredients=shoppingLines(lines(r.ingredients))
 const [checked,setChecked]=useState([])
 const [sending,setSending]=useState(false)
 const [feedback,setFeedback]=useState('')
 const [printOpen,setPrintOpen]=useState(false)
 useEffect(()=>{if(!expanded)setPrintOpen(false)},[expanded])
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
 return <div className="recipe-entry">
  <button className="recipe-star" type="button" aria-pressed={classic} aria-label={starLabel} title={starLabel} disabled={busy} onClick={()=>onStatus(classic?'made':'classic')}><Star size={20} fill={classic?'currentColor':'none'} aria-hidden="true"/></button>
  <details className="recipe-leaf" open={expanded}>
  <summary onClick={e=>{e.preventDefault();onToggle()}} className="recipe-leaf-summary">
   <div className="recipe-leaf-title"><span className="recipe-cuisine">{r.cuisine}</span><h4>{r.title}</h4>
   {statusLabels[status]&&<small className="recipe-status-label">{statusLabels[status]}</small>}{addedLabel(r.added_at)&&<small className="recipe-added">Added {addedLabel(r.added_at)}</small>}</div>
   <div className="recipe-leaf-meta"><span><Clock size={16} aria-hidden="true"/>{time[0]||'Time not saved'}</span>{time[1]&&<span>{time[1]}</span>}<span><ShoppingBasket size={16} aria-hidden="true"/>{ingredients.length} ingredients</span><ChevronDown className="recipe-chevron" size={20} aria-hidden="true"/></div>
  </summary>
  <div className="recipe-leaf-body">
   <div className="recipe-status-actions">
    {status!=='made'&&status!=='classic'&&<button type="button" disabled={busy} onClick={()=>onStatus('made')} title="Keep this recipe in Made Before.">Mark as Made</button>}
    {status!=='to_try'&&<button type="button" disabled={busy} onClick={()=>onStatus('to_try')} title="Move this recipe to To Try and remove its classic star.">Move to To Try</button>}
   </div>
   <div className="recipe-print"><button type="button" className="recipe-print-action" aria-expanded={printOpen} onClick={()=>setPrintOpen(v=>!v)}>{printOpen?'Close Printer Friendly':'Open Printer Friendly'}</button></div>
   {expanded&&printOpen?<RecipePrintReader recipe={r}/>:<>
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
   </>}
   <div className="recipe-leaf-footer">{recipeSourceMode(r.source)!=='none'&&<a href={safe(r.source)} target="_blank" rel="noopener noreferrer">{recipeSourceMode(r.source)==='original'?'Open Original Recipe':'Open Publisher Print View'} <ExternalLink size={15} aria-hidden="true"/></a>}<MealPlan place={r}/></div>
  </div>
 </details></div>
}
export default function SharedRecipeShelf(){
 const a=useSyncExternalStore(subscribeAccount,getAccountSnapshot)
 return a.user?.id&&!a.diningOnly?<Shelf key={a.user.id}/>:null
}
function Shelf(){
 const [rows,R]=useState(null),[q,Q]=useState(''),[msg,M]=useState(''),[open,O]=useState(false),[saving,S]=useState(false)
 const [openRecipe,setOpenRecipe]=useState(null)
 const [collection,setCollection]=useState('all'),[statusBusy,setStatusBusy]=useState(false)
 const pending=useRef(false),revision=useRef(0)
 const [ingredients,setIngredients]=useState(''),[maxTime,setMaxTime]=useState(''),[from,setFrom]=useState(''),[to,setTo]=useState(''),[sort,setSort]=useState('newest')
 const visible=filterRecipes(rows||[],{ingredients,query:q,maxTime,from,to,sort,collection})
 const collectionCount=(rows||[]).filter(r=>recipeInTab(r,collection)).length
 const filtered=Boolean(ingredients||q||maxTime||from||to||sort!=='newest')
 function clearFilters(){setIngredients('');Q('');setMaxTime('');setFrom('');setTo('');setSort('newest')}
 async function refresh(){
  if(pending.current)return
  const rev=++revision.current
  try{const data=await getSharedRecipes()||[];if(rev===revision.current&&!pending.current){R(data);M('')}}
  catch{if(rev===revision.current&&!pending.current){R(null);M('Shared recipes are unavailable.')}}
 }
 useEffect(()=>{refresh();const onFocus=()=>{if(document.visibilityState==='visible')refresh()};window.addEventListener('focus',onFocus);return()=>{revision.current++;window.removeEventListener('focus',onFocus)}},[])
 async function changeStatus(recipe,next){
  if(pending.current)return
  pending.current=true;revision.current++;setStatusBusy(true);M('')
  try{
   const updated=await setSharedRecipeStatus(recipe.id,recipeStatus(recipe),next)
   R(old=>old?.map(r=>r.id===updated.id?{...r,recipe_status:updated.recipe_status}:r))
   M(recipe.title+' saved to '+(next==='classic'?'Classics':next==='made'?'Made Before':'To Try')+'.')
  }catch{
   M('Could not save that change. Refresh the recipes and try again.')
  }finally{pending.current=false;setStatusBusy(false)}
 }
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
  <div className="dining-actions"><button onClick={refresh} disabled={statusBusy||saving}>Refresh</button><button onClick={()=>O(!open)}>{open?'Cancel':'Add recipe'}</button></div>
  <div className="recipe-collections" role="group" aria-label="Recipe collection">
   {collections.map(([key,label])=><button key={key} type="button" aria-pressed={collection===key} onClick={()=>{setCollection(key);setOpenRecipe(null)}}>{label}{rows!==null&&<span>{rows.filter(r=>recipeInTab(r,key)).length}</span>}</button>)}
  </div>
  <p className="recipe-collection-note">Star the recipes we keep coming back to. Changes are shared between our newspapers.</p>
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
  {rows!==null&&<div className="recipe-filter-summary"><small role="status">{visible.length} of {collectionCount} recipes</small>{filtered&&<button type="button" onClick={clearFilters}>Clear filters</button>}</div>}
  {open&&<form onSubmit={save} style={{display:'grid',gap:12,margin:'14px 0',maxWidth:500,gridTemplateColumns:'minmax(0,1fr)'}}>
   <label>Recipe <input required name="title" maxLength={180}/></label>
   <label>Cuisine <input name="cuisine" maxLength={80}/></label>
   <label>Recipe link <input type="url" name="url" maxLength={600} required/></label>
   <label>Total minutes, including marinating <input type="number" name="minutes" min="1" max="99999"/></label>
   <label>Servings <input type="number" name="servings" min="1" max="999"/></label>
   <label>Ingredients to buy <textarea name="ingredients" rows={5} maxLength={6000} placeholder="One item per line, including amounts" style={{width:'100%',boxSizing:'border-box'}}/></label>
   <button disabled={saving||statusBusy}>Save together</button>
  </form>}
  <div className="recipe-book">{visible.map(r=><QuickRecipe key={r.id} r={r} expanded={openRecipe===r.id} busy={statusBusy||saving} onStatus={next=>changeStatus(r,next)} onToggle={()=>setOpenRecipe(id=>id===r.id?null:r.id)}/>)}</div>
  {rows!==null&&visible.length===0&&<p>{collectionCount?'No recipes match. Try removing a filter.':collection==='all'?'No shared recipes yet.':'No recipes in this collection yet.'}</p>}
  <p role="status">{msg}</p></section>
}

