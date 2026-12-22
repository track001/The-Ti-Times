import React,{useState,useEffect,useSyncExternalStore} from 'react'
import {loadSavedDiningLists,updateSavedDiningList,canManagePlaces,getAccountSnapshot,subscribeAccount} from './accountStorage.js'
import {safeLink,suggestName,placeMap,addPlace} from './placeLinks.js'
import './placesToTry.css'

const blank={link:'',name:'',street:'',hours:''}
const external={target:'_blank',rel:'noopener noreferrer'}
export function DeskPlaces(){
  const uid=useSyncExternalStore(subscribeAccount,getAccountSnapshot).user?.id
  return uid?<DeskLists key={uid}/>:null
}
function DeskLists(){
  const [lists,setLists]=useState([]),[admin,setAdmin]=useState(false),[failed,setFailed]=useState(false)
  async function refresh(){
    try{
      const rows=await loadSavedDiningLists()
      setLists(rows);setFailed(false)
      setAdmin(await canManagePlaces().catch(()=>false)===true)
    }catch{setFailed(true)}
  }
  useEffect(()=>{refresh()},[])
  if(failed)return <button onClick={refresh}>Retry loading places to try</button>
  return lists.length?<PlacesToTry {...{lists,admin,refresh}}/>:null
}

export default function PlacesToTry({lists,admin,refresh}){
  const [key,choose]=useState('local'),[data,setData]=useState(blank),[search,filter]=useState('')
  const [busy,wait]=useState(false),[message,say]=useState(''),[saved,show]=useState(null)
  const row=lists.find(r=>r.list_key===key)
  if(!row)return null
  async function change(remove=null){
    if(busy||!admin)return
    if(remove&&!window.confirm('Remove '+remove.name+' from both newspapers? Google Maps will stay unchanged.'))return
    wait(true);say('');show(null)
    try{
      const next=remove?row.places.filter(p=>p!==remove):addPlace(row,data)
      await updateSavedDiningList(key,next,row.places)
      if(!remove){setData(blank);filter('');show(next[0])}
      say((remove?remove.name+' removed':next[0].name+' saved')+' in both newspapers. Google Maps is separate.')
      await refresh()
    }catch(e){say(e.status?'Unable to save. Check your sign-in and refresh.':e.message)}
    finally{wait(false)}
  }
  const visible=row.places.filter(p=>p.name.toLowerCase().includes(search.trim().toLowerCase()))
  return <details className="places-to-try">
    <summary>Places to try · COS &amp; Denver {admin?'· Add or remove':''}</summary>
    <div className="place-actions">
      <label>List <select disabled={busy} value={key} onChange={e=>{choose(e.target.value);filter('');say('');show(null)}}>
        <option value="local">Colorado Springs</option><option value="out">Denver · Out of the way food</option>
      </select></label>
      {safeLink(row.map_url)&&<a {...external} href={safeLink(row.map_url)}>Open Google Maps list</a>}
      <button type="button" disabled={busy} onClick={refresh}>Refresh lists</button>
    </div>
    {admin&&<form onSubmit={e=>{e.preventDefault();change()}}>
      <fieldset disabled={busy}>
        <legend>Add a restaurant</legend>
        <label>Restaurant or Maps link<input required type="url" maxLength={2048} placeholder="https://" value={data.link} onChange={e=>{
          const link=e.target.value.trim()
          setData({...data,link,name:!data.name||data.name===suggestName(data.link)?suggestName(link):data.name})
        }}/></label>
        <label>Confirm name<input required maxLength={100} value={data.name} onChange={e=>setData({...data,name:e.target.value})}/></label>
        <label>Street only (optional)<input maxLength={140} value={data.street} onChange={e=>setData({...data,street:e.target.value})}/></label>
        <label>Hours (optional)<input placeholder="Mon–Sat 11 AM–9 PM" maxLength={250} value={data.hours} onChange={e=>setData({...data,hours:e.target.value})}/></label>
        <small>Check the name and city before saving. Places without hours stay here but skip open-only picks.</small>
        <button>Save to both newspapers</button>
      </fieldset>
    </form>}
    <p role="status">{message}</p>
    {saved&&<p><a {...external} href={placeMap(saved)}>Find {saved.name} in Google Maps</a> · Choose Save, then {row.title}.</p>}
    <label>Search all saved places, including closed ones<input type="search" value={search} onChange={e=>filter(e.target.value)}/></label>
    <div className="place-scroll">
      {visible.map((p,i)=><div className="place-actions" key={i}>
        <strong>{p.name}</strong>
        {safeLink(p.website)&&<a {...external} href={safeLink(p.website)}>Link</a>}
        <a {...external} href={placeMap(p)}>Maps</a>
        {admin&&<button type="button" disabled={busy} aria-label={'Remove '+p.name} onClick={()=>change(p)}>Remove</button>}
      </div>)}
      {!visible.length&&<p>{search?'No saved places match.':'No direct saves here yet.'}</p>}
    </div>
    {key==='out'&&<small>Suggestions from other lists still appear in the northern Colorado rotation. Manage those in their original lists.</small>}
  </details>
}
