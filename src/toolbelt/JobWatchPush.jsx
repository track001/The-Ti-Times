import React,{useEffect,useState,useSyncExternalStore} from 'react';
import {getAccountSnapshot,subscribeAccount,jobWatchPush,accountStorage} from '../accountStorage.js';
import {Status,Actions} from './Common.jsx';
const support=()=>typeof navigator!=='undefined'&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&window.isSecureContext;
const scope=()=>new URL(import.meta.env.BASE_URL,location.href).href;
const keyBytes=key=>Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-key.length%4)%4)),c=>c.charCodeAt(0));
export default function JobWatchPush({q,location:place,live}){
 const account=useSyncExternalStore(subscribeAccount,getAccountSnapshot,getAccountSnapshot),signed=account.state==='signed-in';
 const [reg,R]=useState(null),[key,K]=useState(''),[sub,S]=useState(null),[info,I]=useState(null),[busy,B]=useState(false),[error,E]=useState(''),[message,M]=useState('');
 const supported=support();
 useEffect(()=>{
  let stop=false;R(null);K('');S(null);I(null);E('');M('');
  if(!supported||!signed)return;
  (async()=>{
   try{
    const registered=await navigator.serviceWorker.register(new URL('job-watch-sw.js',scope()).href,{scope:scope(),updateViaCache:'none'});
    const ready=registered.active?registered:await navigator.serviceWorker.ready;
    const response=await jobWatchPush({action:'key'}),existing=await ready.pushManager.getSubscription();
    if(stop)return;R(ready);K(response.publicKey||'');S(existing);
    if(existing){const status=await jobWatchPush({action:'status',subscription:existing.toJSON()});if(!stop)I(status)}
   }catch(e){if(!stop)E(e.message||'Unable to prepare background notifications.')}
  })();
  return()=>{stop=true};
 },[supported,signed,account.user?.id]);
 async function enable(){
  if(!reg||!key)return;
  B(true);E('');M('');
  try{
   // subscribe() is invoked directly from the button event on browsers that require a user gesture.
   const subscription=sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(key)});
   S(subscription);
   const response=await jobWatchPush({action:'enable',q,location:place,live,subscription:subscription.toJSON()});
   I(response);
   try{const k='ti-toolbelt-jobwatch',old=JSON.parse(accountStorage.getItem(k)||'{}');await accountStorage.setItem(k,JSON.stringify({q:q.trim(),location:place.trim(),live,seen:old.q===q.trim()&&old.location===place.trim()?old.seen||[]:[]}))}catch{}
   M('Background alerts are on for this device. Your first check establishes a silent baseline.');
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
 const enabled=!!info?.enabled,changed=enabled&&(info.q!==q.trim()||info.location!==place.trim()||info.live!==live);
 return <section className="tb-subpanel" aria-label="Background job notifications">
  <h4>Background notifications</h4>
  <p className="tb-muted">Check public job sources every 15 minutes, even when the newspaper is closed. Alerts report newly discovered matching listings, not guaranteed posting times.</p>
  {!signed?<p className="tb-muted">Sign in to enable alerts on this device.</p>:!supported?<p className="tb-muted">On iPhone or iPad, open this newspaper in Safari, use Share and Add to Home Screen, then open its icon. For other browsers, use a browser that supports Web Push.</p>:<>
   <p className="tb-small" role="status">{enabled?'Enabled on this device':reg?'Off on this device':'Preparing notification support…'}{info?.status?' · '+info.status:''}</p>
   {enabled&&<p className="tb-small">Watching: {info.q}{info.location?' in '+info.location:''}{info.lastChecked?' · Last background check '+new Date(info.lastChecked).toLocaleString():''}</p>}
   {changed&&<p className="tb-small">Your search changed. Update alerts to use the new filters.</p>}
   <Actions><button type="button" disabled={busy||!reg||!key||q.trim().length<2||(enabled&&!changed)} onClick={enable}>{enabled?'Update alert filters':'Enable background alerts'}</button>{sub&&<button type="button" disabled={busy} onClick={disable}>Disable on this device</button>}{enabled&&<button type="button" disabled={busy} onClick={test}>Send test notification</button>}</Actions>
   <p className="tb-small">Your notification shows a match count, not your private search preferences. The first successful check of each source is silent. Alerts may be delayed by the provider or operating system.</p>
  </>}
  <Status error={!!error}>{error||message}</Status>
 </section>
}
