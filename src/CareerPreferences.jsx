import React,{useState,useRef,useSyncExternalStore} from 'react'
import {accountStorage,getAccountSnapshot,subscribeAccount} from './accountStorage.js'
import {emptyProfile,profileFrom,resumeSkills,terms,overleafLink} from './careerPreferences.js'
import {SlidersHorizontal,FileText} from 'lucide-react'
import './careerPreferences.css'
import {CompanyManager,PreferenceAutoOpen} from './CompanyPreferences.jsx'

export const profileKey='ti-career-preferences-v1'
export function useCareerOwner(){
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot)
 return auth.state==='signed-in'&&!auth.diningOnly?auth.user?.id:null
}
export function savedProfile(){
 return profileFrom(accountStorage.getItem(profileKey))
}
const fields=[
 ['roles','Roles to prioritize','Cyber analyst, technical writer'],
 ['skills','Skills I enjoy','Python, PowerShell, React'],
 ['avoid','Skills I’d rather use less','Cold calling, payroll'],
 ['exclude','Job types to hide','Senior, sales, manager']
]
export function CareerPreferences({owner,profile,apply,paused,pause}){
 const [draft,set]=useState(profile),[status,message]=useState(''),[busy,wait]=useState(false)
 const [link,url]=useState(''),[source,paste]=useState(''),[importing,reading]=useState(false)
 const serial=useRef(0),detailsRef=useRef(null)
 const validLink=overleafLink(link)
 const change=(key,value)=>{set(d=>({...d,[key]:value}));message('Unsaved changes')}
 function suggest(text){
  const found=resumeSkills(text.slice(0,300000))
  if(!found.length){message('No recognized skills. Try selectable text or enter skills below. Your previous skills are unchanged.');return}
  set(d=>({...d,resume:found.join(', '),imported:new Date().toISOString().slice(0,10)}))
  paste('');url('')
  message('Found '+found.length+' skills. Review the suggestions below, then save.')
 }
 async function upload(file){
  if(!file)return
  const token=++serial.current
  reading(true);message('Reading on this device…')
  try{
   const text=await (await import('./resumeImport.js')).readResume(file)
   if(token===serial.current&&getAccountSnapshot().user?.id===owner)suggest(text)
  }catch{if(token===serial.current)message('Use an unlocked PDF up to 30 pages, DOCX, or .tex under 8 MB. You can also paste text.')}
  finally{if(token===serial.current)reading(false)}
 }
 async function save(next){
  if(busy||importing||getAccountSnapshot().user?.id!==owner)return
  wait(true)
  const ok=await accountStorage.setItem(profileKey,JSON.stringify(next)).catch(()=>false)
  if(getAccountSnapshot().user?.id!==owner)return
  wait(false)
  if(!ok){message('Could not save. Your changes are still here. Please retry.');return}
  set(next);apply(next);pause(false);paste('');url('')
  message(Object.values(next).some(Boolean)?'Saved to your private desk. Career results updated.':'Preferences cleared. Default ranking restored.')
 }
 const active=Object.values(profile).some(Boolean)
 return <details className="career-personal" ref={detailsRef}><PreferenceAutoOpen detailsRef={detailsRef}/>
  <summary><SlidersHorizontal size={16} aria-hidden="true"/> Job preferences <small>{paused?'Paused':active?'Personalized':'Private'}</small></summary>
  <p>Separate phrases with commas or new lines. Preferred roles and skills move matches up. Avoided skills lower priority. Hidden types stay available in Saved only.</p>
  <CompanyManager/><fieldset disabled={busy||importing}>
  <div className="career-inputs">{fields.map(([key,title,hint])=><label key={key}>{title}<textarea rows={2} maxLength={900} placeholder={hint} value={draft[key]} onChange={e=>change(key,e.target.value)}/></label>)}</div>
  <details className="career-import">
   <summary><FileText size={16} aria-hidden="true"/> Import latest résumé</summary>
   <p>Processed here. Only reviewed preferences, skills, and the import date save to your account. No file, pasted source, or Overleaf link is saved.</p>
   <label className="career-drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy&&!importing)upload(e.dataTransfer.files[0])}}>Choose or drop a PDF, DOCX, or LaTeX file
    <input type="file" accept=".pdf,.docx,.tex,.txt" onChange={e=>{upload(e.target.files[0]);e.target.value=''}}/></label>
   <label>Overleaf project or read-only URL<input type="url" autoComplete="off" placeholder="https://www.overleaf.com/project/…" value={link} onChange={e=>url(e.target.value)}/></label>
   {link&&!validLink&&<p>Use an HTTPS project or read link from overleaf.com.</p>}
   {validLink&&<a target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" href={validLink}>Open résumé in Overleaf</a>}
   <p>Open the project and paste its LaTeX below, or drop the exported PDF above. The newspaper cannot read the editor from its URL alone.</p>
   <label>LaTeX or résumé text<textarea rows={3} maxLength={300000} spellCheck={false} autoComplete="off" value={source} onChange={e=>paste(e.target.value)}/></label>
   <button type="button" disabled={!source.trim()} onClick={()=>suggest(source)}>Find skills</button>
  </details>
  {(draft.imported||draft.resume)&&<div className="career-suggestions">
   <label>Résumé skills · {draft.imported}<textarea rows={3} maxLength={1800} value={draft.resume} onChange={e=>change('resume',e.target.value)}/></label>
   <p>Remove anything inaccurate. Reimporting replaces this field and keeps your manual preferences.</p>
   <button type="button" onClick={()=>{set({...draft,resume:'',imported:''});message('Save preferences to remove résumé skills.')}}>Remove résumé skills</button>
  </div>}
  <div className="career-personal-actions">
   <button type="button" onClick={()=>save(draft)}>Save preferences</button>
   {active&&<button type="button" onClick={()=>{pause(!paused);message('')}}>{paused?'Resume preferences':'Show standard results'}</button>}
   <button type="button" onClick={()=>{set(emptyProfile());url('');paste('');message('Save preferences to clear your profile.')}}>Clear fields</button>
  </div></fieldset>
  <p role="status">{busy?'Saving…':status}</p>
  <p>Applies to jobs collected for this Career page. Existing location and eligibility filters still apply. Job Watch alerts are separate.</p>
  {terms(profile.roles).length>0&&<details><summary>Search for additional roles</summary><p>Opening a link sends that role to LinkedIn.</p><div className="career-personal-actions">{terms(profile.roles).map(role=><a key={role} target="_blank" rel="noopener noreferrer" href={'https://www.linkedin.com/jobs/search/?keywords='+encodeURIComponent(role)}>{role}</a>)}</div></details>}
 </details>
}
