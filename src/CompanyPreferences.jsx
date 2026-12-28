import React,{createContext,useContext,useState,useRef,useEffect,useSyncExternalStore} from 'react';
import {accountStorage,getAccountSnapshot,subscribeAccount} from './accountStorage.js';

import {readCompanies,isLimited} from './companyPreferences.js';
const key='ti-career-company-preferences-v1';
const Context=createContext({owner:null,limited:[],busy:false,status:'',toggle:()=>{},open:false,requestOpen:()=>{},closeRequest:()=>{}});
export function CompanyPreferencesProvider({children}){
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot);
 const owner=auth.state==='signed-in'&&!auth.diningOnly?auth.user?.id:null;
 const [limited,setLimited]=useState(()=>owner?readCompanies(accountStorage.getItem(key)):[]),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[open,setOpen]=useState(false);
 const lock=useRef(false);
 async function toggle(company){
  if(!owner||!company||lock.current||getAccountSnapshot().user?.id!==owner)return;
  const remove=isLimited(company,limited),next=remove?limited.filter(v=>!isLimited(v,[company])):[...limited,company];
  if(next.length>100){setStatus('Restore a company before adding another.');return}
  lock.current=true;setBusy(true);setStatus('Saving…');
  const ok=await accountStorage.setItem(key,JSON.stringify(next)).catch(()=>false);
  if(getAccountSnapshot().user?.id===owner){if(ok)setLimited(next);setStatus(ok?(remove?'Restored '+company+'.':'Showing fewer jobs from '+company+'. Undo in Job Preferences.'):'Could not save. Please retry.');setBusy(false)}
  lock.current=false;
 }
 return <Context.Provider value={{owner,limited,busy,status,toggle,open,requestOpen:()=>setOpen(true),closeRequest:()=>setOpen(false)}}><style>{'.career-company-action{font-size:12px;min-height:36px;align-self:flex-start;padding:5px 9px;background:transparent;border:1px solid currentColor;border-radius:6px;opacity:.85}.career-company-manager{margin:14px 0;padding-top:10px;border-top:1px solid #8885}.career-company-manager p{margin:5px 0 10px}.career-company-list{display:flex;flex-wrap:wrap;gap:8px}.career-company-list button{min-height:38px;white-space:normal;overflow-wrap:anywhere}.career-company-status{font-size:12px}'}</style>{children}</Context.Provider>
}
export const useCompanyPreferences=()=>useContext(Context);
export function CompanyAction({company}){
 const pref=useCompanyPreferences();
 if(!pref.owner||!company)return null;
 const limited=isLimited(company,pref.limited);
 return <button type="button" className="career-company-action" disabled={pref.busy} onClick={()=>pref.toggle(company)} title={limited?'Include this company in your normal recommendations again':'Remove this company from default job suggestions; search and saved jobs stay available'} aria-label={(limited?'Restore ':'Not interested in ')+company}>{limited?'Restore company':'Not interested in company'}</button>
}
export function CompanyManager(){
 const pref=useCompanyPreferences();
 if(!pref.owner)return null;
 return <section className="career-company-manager"><strong>Company Preferences</strong><p>Companies you mark as not interested are hidden from routine suggestions. Search for them directly or view saved jobs at any time.</p><div className="career-company-list">{pref.limited.length?pref.limited.map(company=><button type="button" key={company} disabled={pref.busy} onClick={()=>pref.toggle(company)} title={'Restore '+company}>Restore {company}</button>):<small>No companies limited.</small>}</div></section>
}
export function CompanyStatus(){const {status}=useCompanyPreferences();return status?<p className="career-company-status" role="status">{status}</p>:null}
export function PreferencesShortcut({navigate}){const pref=useCompanyPreferences();if(!pref.owner)return null;return <button type="button" className="small-button" onClick={()=>{pref.requestOpen();navigate()}} title="Edit preferred roles, skills, search words, and restore companies">Job Preferences</button>}
export function PreferenceAutoOpen({detailsRef}){const pref=useCompanyPreferences();useEffect(()=>{if(pref.open&&detailsRef.current){detailsRef.current.open=true;detailsRef.current.scrollIntoView({block:'nearest'});detailsRef.current.querySelector('summary')?.focus({preventScroll:true});pref.closeRequest()}},[pref.open,detailsRef]);return null}
