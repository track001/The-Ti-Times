import React,{useEffect,useState,useSyncExternalStore} from 'react';
import {getAccountSnapshot,subscribeAccount,jobWatchPush} from '../accountStorage.js';
import {Status,Actions} from './Common.jsx';
import {defaultPreferences,normalizePreferences,parseLines,matchesPreferences,ROLE_OPTIONS,LOCATION_OPTIONS,EXCLUDE_OPTIONS,FREQUENCY_LABELS} from '../../supabase/functions/newspaper-job-watch/preferences.mjs';
const support=()=>typeof navigator!=='undefined'&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&window.isSecureContext;
const scope=()=>new URL(import.meta.env.BASE_URL,location.href).href;
const keyBytes=key=>Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-key.length%4)%4)),c=>c.charCodeAt(0));
const makeDraft=(prefs,live=true)=>({roles:prefs.roles.join('\n'),locations:prefs.locations.join('\n'),exclude:prefs.exclude.join('\n'),interval:prefs.interval,live});
const savedPrefs=info=>normalizePreferences(info?.preferences)||{roles:[info?.q||''],locations:[info?.location||'Anywhere'],exclude:[],interval:15};
function ChipChoices({label,choices,value,onToggle}){
 const selected=parseLines(value).map(x=>x.toLowerCase());
 return <details className="tb-alert-choices"><summary>{label}</summary><div className="tb-alert-chips">{choices.map(choice=><button type="button" key={choice} aria-pressed={selected.includes(choice.toLowerCase())} onClick={()=>onToggle(choice)}>{choice}</button>)}</div></details>
}
export default function JobWatchPush({q,location:place,live,loadedJobs=[],site='ti'}){
 const account=useSyncExternalStore(subscribeAccount,getAccountSnapshot,getAccountSnapshot),signed=account.state==='signed-in';
 const [reg,R]=useState(null),[key,K]=useState(''),[sub,S]=useState(null),[info,I]=useState(null),[busy,B]=useState(false),[error,E]=useState(''),[message,M]=useState('');
 const [draft,D]=useState(()=>makeDraft(defaultPreferences(site))),[preview,P]=useState(null);
 const supported=support();
 const preferences=normalizePreferences({roles:parseLines(draft.roles),locations:parseLines(draft.locations),exclude:parseLines(draft.exclude),interval:draft.interval});
 const update=(field,value)=>{D(d=>({...d,[field]:value}));P(null)};
 const toggle=(field,value)=>{const items=parseLines(draft[field]),has=items.some(x=>x.toLowerCase()===value.toLowerCase());update(field,(has?items.filter(x=>x.toLowerCase()!==value.toLowerCase()):[...items,value]).join('\n'))};
 useEffect(()=>{
  let stop=false;R(null);K('');S(null);I(null);E('');M('');P(null);D(makeDraft(defaultPreferences(site)));
  if(!supported||!signed)return;
  (async()=>{
   try{
    const registered=await navigator.serviceWorker.register(new URL('job-watch-sw.js',scope()).href,{scope:scope(),updateViaCache:'none'});
    const ready=registered.active?registered:await navigator.serviceWorker.ready;
    const response=await jobWatchPush({action:'key'}),existing=await ready.pushManager.getSubscription();
    if(stop)return;R(ready);K(response.publicKey||'');S(existing);
    if(existing){const status=await jobWatchPush({action:'status',subscription:existing.toJSON()});if(!stop){I(status);if(status.enabled)D(makeDraft(savedPrefs(status),status.live))}}
   }catch(e){if(!stop)E(e.message||'Unable to prepare background notifications.')}
  })();
  return()=>{stop=true};
 },[supported,signed,account.user?.id,site]);
 async function enable(){
  if(!reg||!key||!preferences)return;
  B(true);E('');M('');
  try{
   const subscription=sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(key)});
   S(subscription);
   const response=await jobWatchPush({action:'enable',preferences,live:draft.live,subscription:subscription.toJSON()});
   I(response);
   M(info?.enabled?'Alert preferences updated. Changing matching rules creates a new silent baseline.':'Background alerts are on for this device. Your first check establishes a silent baseline.');
  }catch(e){E(Notification.permission==='denied'?'Notifications are blocked. Allow them in your browser or system settings, then retry.':e.message||'Unable to enable notifications.')}
  finally{B(false)}
 }
 async function disable(){
  if(!sub)return;
  B(true);E('');M('');
  try{try{await jobWatchPush({action:'disable',subscription:sub.toJSON()})}finally{await sub.unsubscribe()}S(null);I({enabled:false});M('Background alerts are off on this device.')}
  catch(e){E('Could not confirm the server change. The browser subscription has been disabled if supported; retry if needed.')}
  finally{B(false)}
 }
 async function test(){
  B(true);E('');M('');
  try{await jobWatchPush({action:'test',subscription:sub.toJSON()});M('Test accepted by the push provider. Check your notification center.')}
  catch(e){E(e.message||'Unable to send a test notification.')}
  finally{B(false)}
 }
 async function refreshStatus(){
  B(true);E('');M('');
  try{I(await jobWatchPush({action:'status',subscription:sub.toJSON()}))}
  catch(e){E(e.message||'Unable to refresh notification status.')}finally{B(false)}
 }
 function previewRules(){
  if(!preferences)return;
  const source=loadedJobs.filter(j=>draft.live||j.source!=='Employer live board');
  const rows=source.filter(j=>matchesPreferences(j,preferences));
  P({count:rows.length,total:source.length,examples:rows.slice(0,5)});
 }
 const enabled=!!info?.enabled,saved=enabled?savedPrefs(info):null;
 const changed=enabled&&(!info.preferences||JSON.stringify(saved)!==JSON.stringify(preferences)||info.live!==draft.live);
 return <section className="tb-subpanel tb-alert-panel" aria-label="Background job notifications">
  <h4>Background notifications</h4>
  <p className="tb-muted">Choose which jobs may trigger alerts. Browsing searches above never change these preferences.</p>
  {!signed?<p className="tb-muted">Sign in to enable alerts on this device.</p>:!supported?<p className="tb-muted">On iPhone or iPad, open this newspaper in Safari, use Share and Add to Home Screen, then open its icon. For other browsers, use a browser that supports Web Push.</p>:<>
   <p className="tb-small" role="status">{enabled?'Enabled on this device':reg?'Off on this device':'Preparing notification support…'}{info?.status?' · '+info.status:''}</p>
   {enabled&&<p className="tb-small">Watching {saved.roles.length} {saved.roles.length===1?'role':'roles'} across {saved.locations.length} {saved.locations.length===1?'location':'locations'} · {FREQUENCY_LABELS[saved.interval]}{info.pendingCount?' · '+info.pendingCount+' queued for digest':''}{info.lastChecked?' · Last background check '+new Date(info.lastChecked).toLocaleString():''}</p>}
   <div className="tb-alert-editor">
    <div className="tb-actions"><button type="button" onClick={()=>{D(makeDraft(defaultPreferences(site)));P(null)}}>Suggested preferences</button><button type="button" onClick={()=>{D(d=>({...d,roles:q.trim(),locations:place.trim(),live}));P(null)}}>Use browsing search</button></div>
    <label className="tb-field">Alert roles<textarea rows={4} maxLength={1050} value={draft.roles} onChange={e=>update('roles',e.target.value)} placeholder="One role or title phrase per line"/></label>
    <p className="tb-small">Match any listed role in the job title, not the employer name. Use one phrase per line, such as Technical writer or Electrical engineer.</p>
    <ChipChoices label="Quick role choices" choices={ROLE_OPTIONS[site]} value={draft.roles} onToggle={v=>toggle('roles',v)}/>
    <label className="tb-field">Alert locations<textarea rows={3} maxLength={880} value={draft.locations} onChange={e=>update('locations',e.target.value)} placeholder="One city, metro area, or Remote per line"/></label>
    <p className="tb-small">Match any selected location. Metro areas include nearby cities. Remote listings may still have eligibility restrictions. Use Denver metro, Seattle metro, or Remote; type Anywhere only if you want all locations.</p>
    <ChipChoices label="Quick location choices" choices={LOCATION_OPTIONS} value={draft.locations} onToggle={v=>toggle('locations',v)}/>
    <label className="tb-field">Exclude titles containing<textarea rows={3} maxLength={1400} value={draft.exclude} onChange={e=>update('exclude',e.target.value)} placeholder="One excluded title word or phrase per line"/></label>
    <p className="tb-small">Any excluded title overrides a matching role and location. Leave empty if you do not want exclusions.</p>
    <ChipChoices label="Quick exclusions" choices={EXCLUDE_OPTIONS} value={draft.exclude} onToggle={v=>toggle('exclude',v)}/>
    <label className="tb-field">Notification frequency<select value={draft.interval} onChange={e=>update('interval',Number(e.target.value))}>{Object.entries(FREQUENCY_LABELS).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
    <p className="tb-small">The server checks every 15 minutes. Digests collect new matches after the first discovery and send one grouped alert at your selected interval.</p>
    <label className="tb-check"><input type="checkbox" checked={draft.live} onChange={e=>update('live',e.target.checked)}/> Include live employer boards in alerts</label>
    {!preferences&&<p className="tb-small" role="status">Enter 1 to 12 role phrases, 1 to 10 locations, and up to 16 exclusions. Each must contain 2 to 85 characters.</p>}
    <Actions><button type="button" disabled={!preferences} onClick={previewRules}>Preview matching jobs</button></Actions>
    {preview&&<div className="tb-alert-preview" role="status"><strong>{preview.count} of {preview.total} loaded listings match</strong><p className="tb-small">Preview of sources loaded by the browsing search, not a guarantee of future alerts. Existing listings create a silent baseline.</p>{preview.examples.map(j=><div className="tb-result-item" key={j.url}><strong>{j.title}</strong><p>{j.location||'Location unspecified'} · {j.company||'Employer'}</p></div>)}{preview.total===0&&<p className="tb-muted">Refresh job matches above to load listings.</p>}</div>}
   </div>
   {changed&&<p className="tb-small">Unsaved alert preferences. Your existing rules remain active until you save.</p>}
   <Actions><button type="button" disabled={busy||!reg||!key||!preferences||(enabled&&!changed)} onClick={enable}>{enabled?'Save alert preferences':'Enable background alerts'}</button>{sub&&<button type="button" disabled={busy} onClick={disable}>Disable on this device</button>}{enabled&&<><button type="button" disabled={busy} onClick={test}>Send test notification</button><button type="button" disabled={busy} onClick={refreshStatus}>Refresh alert status</button></>}</Actions>
   <p className="tb-small">Alerts contain a match count, not your private filters. Only newly discovered listings are queued. Matching-rule edits restart the baseline, and frequency-only edits retain queued matches.</p>
  </>}
  <Status error={!!error}>{error||message}</Status>
 </section>
}
