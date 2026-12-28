import React from 'react';
import {accountStorage,getAccountSnapshot} from './accountStorage.js';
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
function load(guest){try{const value=JSON.parse((guest?localStorage.getItem(GUEST_KEY):accountStorage.getItem(KEY))||'{}');return value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.entries(value).filter(([,v])=>v==='read'||v==='dismissed')):{}}catch{return {}}}
export function ReadingProgressProvider({children}){
 const auth=getAccountSnapshot();const owner=auth.state==='signed-in'&&!auth.diningOnly?auth.user?.id:null;
 const guest=auth.state==='signed-out',enabled=!!owner||guest;
 const [records,setRecords]=React.useState(()=>enabled?load(guest):{}),[showHandled,setShowHandled]=React.useState(false),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const saving=React.useRef(false);
 const status=item=>records[readingKey(item)]||records[articleKey(item)]||'';
 const visible=item=>!enabled||showHandled||!status(item);
 async function mark(item,value){
  const key=readingKey(item);if(!enabled||!key||saving.current||!['read','dismissed',''].includes(value))return;
  const next={...records};delete next[articleKey(item)];if(value)next[key]=value;else delete next[key];
  saving.current=true;setBusy(true);setError('');
  try{
   if(guest){localStorage.setItem(GUEST_KEY,JSON.stringify(next));if(getAccountSnapshot().state==='signed-out')setRecords(next);}
   else if(await accountStorage.setItem(KEY,JSON.stringify(next))){if(getAccountSnapshot().user?.id===owner)setRecords(next)}
   else setError('Could not save the reading status. Try again.');
  }catch{setError('Could not save the reading status. Try again.')}finally{saving.current=false;setBusy(false)}
 }
 return <Context.Provider value={{owner,guest,enabled,status,visible,showHandled,setShowHandled,mark,busy,error,count:Object.keys(records).length}}>{children}</Context.Provider>
}
export function useReadingProgress(){return React.useContext(Context)||{owner:null,enabled:false,status:()=>'',visible:()=>true,count:0}}
export function ReadingFilter(){const r=useReadingProgress();if(!r.enabled)return null;return <div className="reading-filter"><span>{r.showHandled?'Including previously read and dismissed stories':'Unread stories only'}{r.guest&&<small className="reading-scope">This browser only · Sign in for account history</small>}</span><button type="button" aria-pressed={r.showHandled} title="Review or restore stories you have already handled" onClick={()=>r.setShowHandled(v=>!v)}>{r.showHandled?'Hide read & dismissed':('Show read & dismissed'+(r.count?' ('+r.count+')':''))}</button>{r.error&&<span role="alert">{r.error}</span>}</div>}
export function ReadingActions({item}){const r=useReadingProgress(),state=r.status(item);if(!r.enabled||!articleKey(item))return null;return <div className="reading-actions" aria-label="Article reading status">{state?<><span className="reading-state">{state==='read'?'Read':'Not interested'}</span><button type="button" disabled={r.busy} title="Return this story to your unread feed" onClick={()=>r.mark(item,'')}>Restore to feed</button></>:<><button type="button" className="reading-done" disabled={r.busy} title="Finish this article and hide it from upcoming editions. Saved bookmarks stay in My Desk." onClick={()=>r.mark(item,'read')}>Mark as read</button><button type="button" disabled={r.busy} title="Hide this report from your feed without affecting your bookmarks or future related news." onClick={()=>r.mark(item,'dismissed')}>Not interested</button></>}</div>}
