import React from 'react';
import {accountStorage,getAccountSnapshot,readingHistory} from './accountStorage.js';
import {createReadingQueue} from './readingQueue.js';
const KEY='ti-reading-progress-v1';
const GUEST_KEY=KEY+':guest-browser';
const Context=React.createContext(null);
export function articleKey(item){
 try{const u=new URL(typeof item==='string'?item:item?.url);if(!['http:','https:'].includes(u.protocol))return '';u.hash='';for(const k of [...u.searchParams.keys()])if(/^utm_|^(fbclid|gclid|mc_cid|mc_eid)$/i.test(k))u.searchParams.delete(k);u.searchParams.sort();u.pathname=u.pathname.replace(/\/+$/,'')||'/';return u.href}catch{return ''}
}
const normal=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
// Exact publisher/headline identity survives tracking links and duplicate collection.
// A changed headline or another publisher's independent report is not suppressed.
export function readingKey(item){
 const url=articleKey(item);if(!url)return '';
 const title=normal(item?.title),source=normal(item?.source);
 return title.length>=20&&title.length<=360&&source&&source.length<=100?'headline:'+source+'|'+title:url;
}
function load(guest){try{const value=JSON.parse((guest?localStorage.getItem(GUEST_KEY):accountStorage.getItem(KEY))||'{}');return value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.entries(value).filter(([,v])=>v==='read'||v==='dismissed'||(typeof v==='string'&&v.startsWith('headline:')))):{}}catch{return {}}}
function readingScope(auth){
 return auth.state==='signed-in'&&!auth.diningOnly&&auth.user?.id?'owner:'+auth.user.id:auth.state==='signed-out'?'guest':'unavailable';
}
export function ReadingProgressProvider({children}){
 const auth=getAccountSnapshot(),scope=readingScope(auth);
 return <ReadingProgressScope key={scope} scope={scope} owner={scope.startsWith('owner:')?auth.user.id:null}>{children}</ReadingProgressScope>;
}
function ReadingProgressScope({children,scope,owner}){
 const guest=scope==='guest',enabled=!!owner||guest;
 const [records,setRecords]=React.useState(()=>enabled?load(guest):{}),[showHandled,setShowHandled]=React.useState(false),[error,setError]=React.useState('');
 const mounted=React.useRef(true),queue=React.useRef(null);
 React.useLayoutEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
 if(!queue.current)queue.current=createReadingQueue({
  initial:records,
  active:()=>mounted.current&&readingScope(getAccountSnapshot())===scope,
  save:async (next,action,apply)=>{
   if(!guest)return readingHistory(action);
   const write=()=>{const merged=apply(load(true),action);localStorage.setItem(GUEST_KEY,JSON.stringify(merged));return merged};
   return navigator.locks?navigator.locks.request(GUEST_KEY,write):write()
  },
  changed:setRecords,
  failed:()=>setError('A reading status could not be saved. The previous status has been restored. Please try again.')
 });
 React.useEffect(()=>{
  if(!enabled)return;
  const refresh=()=>{if(document.visibilityState!=='hidden')queue.current.sync(()=>guest?load(true):readingHistory())};
  const storage=e=>{if(e.key===GUEST_KEY)refresh()};
  window.addEventListener('focus',refresh);
  document.addEventListener('visibilitychange',refresh);
  if(guest)window.addEventListener('storage',storage);
  return()=>{window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);window.removeEventListener('storage',storage)}
 },[scope,enabled,guest]);
 const status=item=>{const url=articleKey(item);return records[readingKey(item)]||records[url]||records[records['~'+url]]||''};
 const visible=item=>!enabled||showHandled||!status(item);
 function mark(item,value){
  const key=readingKey(item);if(!enabled||!key||!['read','dismissed',''].includes(value))return;
  setError('');
  queue.current.mark({key,url:articleKey(item),value});
 }
 return <Context.Provider value={{owner,guest,enabled,status,visible,showHandled,setShowHandled,mark,error,count:Object.keys(records).filter(k=>!k.startsWith('~')).length}}>{children}</Context.Provider>
}
export function useReadingProgress(){return React.useContext(Context)||{owner:null,enabled:false,status:()=>'',visible:()=>true,count:0}}
export function ReadingFilter(){const r=useReadingProgress();if(!r.enabled)return null;return <div className="reading-filter"><span>{r.showHandled?'Including previously read and dismissed stories':'Unread stories only'}{r.guest&&<small className="reading-scope">This browser only · Sign in for account history</small>}</span><button type="button" aria-pressed={r.showHandled} title="Review or restore stories you have already handled" onClick={()=>r.setShowHandled(v=>!v)}>{r.showHandled?'Hide read & dismissed':('Show read & dismissed'+(r.count?' ('+r.count+')':''))}</button>{r.error&&<span role="alert">{r.error}</span>}</div>}
export function ReadingActions({item}){const r=useReadingProgress(),state=r.status(item);if(!r.enabled||!articleKey(item))return null;return <div className="reading-actions" aria-label="Article reading status">{state?<><span className="reading-state">{state==='read'?'Read':'Not interested'}</span><button type="button" title="Return this story to your unread feed" onClick={()=>r.mark(item,'')}>Restore to feed</button></>:<><button type="button" className="reading-done" title="Finish this article and hide it from upcoming editions. Saved bookmarks stay in My Desk." onClick={()=>r.mark(item,'read')}>Mark as read</button><button type="button" title="Hide this report from your feed without affecting your bookmarks or future related news." onClick={()=>r.mark(item,'dismissed')}>Not interested</button></>}</div>}
