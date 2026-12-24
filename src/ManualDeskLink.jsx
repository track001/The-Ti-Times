import GoogleMark from './GoogleMark.jsx';
import React,{useEffect,useState,useSyncExternalStore} from 'react';
import {getAccountSnapshot,subscribeAccount,signIn,lookupBookmarkTitle} from './accountStorage.js';
import {parseDeskURL,inferDeskKind,inferDeskTopic,matchDeskRecord,makeDeskRecord,isSubstackURL,savedReadingTopic,MAX_DESK_TITLE,canRefreshDeskTitle,collectDeskTitleUpdates} from './deskLinks.js';

export default function ManualDeskLink({onAdd,onRefresh,savedBookmarks=[],topics=[],jobs=[],articles=[],careerUrl,accent='#e7b482'}){
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot);
 const [url,U]=useState(''),[kind,K]=useState('auto'),[topic,T]=useState(''),[title,N]=useState(''),[note,Q]=useState(''),[busy,B]=useState(false),[message,M]=useState(''),[error,E]=useState(false),[localJobs,J]=useState([]);
 useEffect(()=>{if(!careerUrl||!auth.user)return;let live=true;fetch(careerUrl,{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{if(live&&Array.isArray(d?.jobs))J(d.jobs)}).catch(()=>{});return()=>{live=false}},[careerUrl,auth.user?.id]);
 const candidates=jobs.length?jobs:localJobs;
 let parsed=null;try{parsed=parseDeskURL(url)}catch{}
 const detected=parsed?(isSubstackURL(parsed)?'article':matchDeskRecord(parsed.href,candidates,'job')?'job':matchDeskRecord(parsed.href,articles,'article')?'article':inferDeskKind(parsed)):'job';
 const actual=kind==='auto'?detected:kind;
 const matchedArticle=parsed?matchDeskRecord(parsed.href,articles,'article'):null;
 const suggested=parsed?(isSubstackURL(parsed)?'Substack':matchedArticle&&savedReadingTopic(matchedArticle)!=='Uncategorized'?savedReadingTopic(matchedArticle):inferDeskTopic(parsed,topics)):'General reading';
 const choices=[...new Set(['General reading','Substack',...topics,...(suggested?[suggested]:[])])];
 const refreshable=savedBookmarks.filter(canRefreshDeskTitle).length;
 const refresh=async()=>{if(busy)return;B(true);M('Checking publisher titles…');E(false);try{const {updates,checked}=await collectDeskTitleUpdates(savedBookmarks,lookupBookmarkTitle,articles);const result=await onRefresh(updates);if(!result?.ok){E(true);M(result?.message||'Unable to update titles.');return}M('Updated '+(result.count||0)+' of '+checked+' bookmark titles. Titles unavailable from the publisher were left unchanged.')}catch{E(true);M('Unable to refresh titles. Try again later.')}finally{B(false)}};
 const submit=async e=>{
  e.preventDefault();if(busy)return;M('');E(false);
  let record;try{record=makeDeskRecord({url,kind,topic:actual==='article'?(topic||suggested):'',topicOverride:actual==='article'&&!!topic,title,note,topics,jobs:candidates,articles})}catch(err){E(true);M(err.message);return}
  B(true);
  try{
   if(record.kind==='article'&&record.titleSource==='url'){M('Looking for the full publisher title…');try{const full=await lookupBookmarkTitle(record.url);if(full)record=makeDeskRecord({url,kind,topic:topic||suggested,topicOverride:!!topic,title,resolvedTitle:full,note,topics,jobs:candidates,articles})}catch{}}
   const result=await onAdd(record);
   if(!result?.ok){E(true);M(result?.message||'Could not save. Check your account and try again.');return}
   M((result.message||('Saved to your account · '+(record.kind==='job'?'career opportunities':record.category||'saved reading')+'.'))+(record.kind==='article'&&record.titleSource==='url'?' Publisher title unavailable; saved using the URL as a suggestion.':''));
   U('');K('auto');T('');N('');Q('');
  }catch{E(true);M('Could not save. Your link is still here; please try again.')}
  finally{B(false)}
 };
 return <section className="panel desk-link-panel" style={{'--desk-link-accent':accent}}>
 <style>{`.desk-link-panel{margin:12px 0 16px;padding:16px;display:grid;gap:9px}.desk-link-panel h3,.desk-link-panel p{margin:0}.desk-link-panel form{display:grid;gap:10px}.desk-link-line{display:grid;grid-template-columns:minmax(0,1fr) minmax(130px,auto);gap:8px;align-items:end}.desk-link-panel label{display:grid;gap:4px;font-size:12px;min-width:0}.desk-link-panel input,.desk-link-panel select,.desk-link-panel textarea{box-sizing:border-box;min-width:0;width:100%;padding:8px 10px;font:inherit}.desk-link-panel .desk-link-submit{border-color:var(--desk-link-accent);color:var(--desk-link-accent);white-space:nowrap;padding:9px 13px}.desk-link-panel .desk-link-submit:hover,.desk-link-panel .desk-link-submit:focus-visible{box-shadow:0 0 12px color-mix(in srgb,var(--desk-link-accent) 35%,transparent)}.desk-link-panel summary{cursor:pointer;color:var(--desk-link-accent);font-size:12px}.desk-link-extra{display:grid;gap:8px;margin-top:8px}.desk-link-status{font-size:12px;overflow-wrap:anywhere}.desk-link-title-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(130px,auto);gap:8px;align-items:end}.desk-link-panel .desk-link-actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}.desk-link-panel .desk-link-actions button{min-height:40px}@media(max-width:680px){.desk-link-line,.desk-link-title-row{grid-template-columns:minmax(0,1fr)}.desk-link-panel .desk-link-actions button{width:100%}.desk-link-panel{padding:12px}}`}</style>
 <h3>Add a job or article</h3>
 {!auth.user?<><p className="muted">Sign in to save links privately to your own desk.</p><div><button type="button" className="desk-link-submit" onClick={()=>signIn()}><GoogleMark/>Sign in with Google</button></div></>:<form onSubmit={submit}>
 <div className="desk-link-line"><label>Paste URL<input inputMode="url" autoComplete="off" required maxLength={4096} placeholder="https://…" value={url} onChange={e=>{U(e.target.value);M('');T('')}} disabled={busy}/></label><label>Save as<select value={kind} onChange={e=>{K(e.target.value);T('')}} disabled={busy}><option value="auto">Auto-detect{parsed?' · '+(detected==='job'?'Job':'Article'):''}</option><option value="job">Job posting</option><option value="article">Article / reading</option></select></label></div>
 <div className="desk-link-title-row"><label>Title (optional)<input value={title} onChange={e=>N(e.target.value)} maxLength={MAX_DESK_TITLE} placeholder="Article or posting title" disabled={busy}/></label>
 {actual==='article'&&<label className="desk-link-topic">Topic<select value={topic||suggested} onChange={e=>T(e.target.value)} disabled={busy}>{choices.map(t=><option key={t}>{t}</option>)}</select></label>}</div>
 <details><summary>Add a note (optional)</summary><div className="desk-link-extra"><label>Note<textarea value={note} onChange={e=>Q(e.target.value)} maxLength={1000} rows={2} placeholder="Why you want to revisit this" disabled={busy}/></label></div></details>
 <div className="desk-link-actions">{onRefresh&&refreshable>0&&<button type="button" className="desk-link-submit" disabled={busy} onClick={refresh}>Refresh saved titles ({refreshable})</button>}<button type="submit" className="desk-link-submit" disabled={busy||!url.trim()}>{busy?'Saving…':'☆ Save link'}</button></div>
 <p className="muted" style={{fontSize:11}}>Saves to your private account. Outside links retain their original URL; posting details are not independently verified.</p>
 {message&&<p className="desk-link-status" role={error?'alert':'status'} style={{color:error?'#f0a5a5':accent}}>{message}</p>}
 </form>}
 </section>
}
