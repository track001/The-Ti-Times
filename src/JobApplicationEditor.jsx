import React,{useState} from 'react';
import {APPLICATION_STATUSES,applicationDetails,updateApplication,mountainToday,dateAppliedLabel,matchesApplication} from './jobApplicationLogic.js';
import './jobApplication.css';

export function JobApplicationBadge({job}){
 const {applicationStatus}=applicationDetails(job);
 return <span className="application-status" data-status={applicationStatus}>{applicationStatus}</span>;
}
export default function JobApplicationEditor({job,onSave,showNote=false}){
 const [draft,setDraft]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const details=applicationDetails(job),date=dateAppliedLabel(details.dateApplied);
 function change(field,value){
  setDraft(old=>({...old,[field]:value,...(field==='applicationStatus'&&value==='Applied'&&!old.dateApplied?{dateApplied:mountainToday()}: {})}));
  setMessage('');
 }
 async function save(event){
  event.preventDefault();if(!draft||busy)return;
  setMessage('');setBusy(true);
  try{
   const next=updateApplication(job,draft);
   const result=await onSave(applicationDetails(next));
   if(!result?.ok)throw new Error(result?.message||'Could not save. Try again.');
   setDraft(null);setMessage('Application updated.');
  }catch(error){setMessage(error.message||'Could not save. Try again.');}
  finally{setBusy(false);}
 }
 return <div className="job-application" aria-label={'Application for '+job.title}>
  <div className="application-summary"><JobApplicationBadge job={job}/>{date&&<small>Applied {date}</small>}{details.requisitionId&&<small>REQ {details.requisitionId}</small>}<button className="application-edit" type="button" aria-expanded={!!draft} disabled={busy} onClick={()=>{setDraft(draft?null:details);setMessage('')}}>{draft?'Close Editor':'Edit Application'}</button></div>
  {showNote&&details.note&&!draft&&<p className="application-note">{details.note}</p>}
  {draft&&<form onSubmit={save} className="application-form">
   <label>Role Title<input required maxLength={240} value={draft.title} onChange={e=>change('title',e.target.value)} disabled={busy}/></label>
   <label>Employer<input maxLength={160} value={draft.company} onChange={e=>change('company',e.target.value)} disabled={busy}/></label>
   <label>Status<select value={draft.applicationStatus} onChange={e=>change('applicationStatus',e.target.value)} disabled={busy}>{APPLICATION_STATUSES.map(status=><option key={status}>{status}</option>)}</select></label>
   <label className="application-date">Date Applied<input type="date" max={mountainToday()} value={draft.dateApplied} onChange={e=>change('dateApplied',e.target.value)} disabled={busy}/></label>
   <label>Requisition ID<input maxLength={100} value={draft.requisitionId} onChange={e=>change('requisitionId',e.target.value)} disabled={busy} placeholder="e.g. R72067"/></label>
   <label className="application-wide">Notes<textarea rows={3} maxLength={1000} value={draft.note} onChange={e=>change('note',e.target.value)} disabled={busy}/></label>
   <div className="application-form-actions application-wide"><button type="submit" disabled={busy}>{busy?'Saving…':'Save Changes'}</button><button type="button" disabled={busy} onClick={()=>{setDraft(null);setMessage('')}}>Cancel</button></div>
  </form>}
  {message&&<p className="application-feedback" role="status">{message}</p>}
 </div>;
}

export function JobApplicationFilters({jobs,query,status,onQuery,onStatus}){
 const count=jobs.filter(job=>matchesApplication(job,query,status)).length;
 return <div className="application-filters" aria-label="Saved application filters">
  <div className="application-filter-fields"><label>Search Applications<input type="search" value={query} onChange={e=>onQuery(e.target.value)} placeholder="Role, employer, REQ, or notes" /></label><label>Filter by Status<select value={status} onChange={e=>onStatus(e.target.value)}><option value="All">All Statuses ({jobs.length})</option>{APPLICATION_STATUSES.map(s=><option key={s} value={s}>{s} ({jobs.filter(j=>applicationDetails(j).applicationStatus===s).length})</option>)}</select></label></div>
  <div className="application-filter-summary"><small role="status">{count} of {jobs.length} applications</small>{(query||status!=='All')&&<button type="button" className="application-clear" onClick={()=>{onQuery('');onStatus('All')}}>Clear Filters</button>}</div>
 </div>;
}
