import React from 'react';
import {accountStorage,getAccountSnapshot} from './accountStorage.js';
const KEY='ti-reading-progress-v1';
const Context=React.createContext(null);
export function articleKey(item){
 try{const u=new URL(typeof item==='string'?item:item?.url);if(!['http:','https:'].includes(u.protocol))return '';u.hash='';for(const k of [...u.searchParams.keys()])if(/^utm_|^(fbclid|gclid|mc_cid|mc_eid)$/i.test(k))u.searchParams.delete(k);u.searchParams.sort();u.pathname=u.pathname.replace(/\/+$/,'')||'/';return u.href}catch{return ''}
}
function load(){try{const value=JSON.parse(accountStorage.getItem(KEY)||'{}');return value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.entries(value).filter(([,v])=>v==='read'||v==='dismissed')):{}}catch{return {}}}
export function ReadingProgressProvider({children}){
 const auth=getAccountSnapshot();const owner=auth.state==='signed-in'&&!auth.diningOnly?auth.user?.id:null;
 const [records,setRecords]=React.useState(()=>owner?load():{}),[showHandled,setShowHandled]=React.useState(false),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const saving=React.useRef(false);
 const status=item=>records[articleKey(item)]||'';
 const visible=item=>!owner||showHandled||!status(item);
 async function mark(item,value){
  const key=articleKey(item);if(!owner||!key||saving.current||!['read','dismissed',''].includes(value))return;
  const next={...records};if(value)next[key]=value;else delete next[key];
  saving.current=true;setBusy(true);setError('');
  try{if(await accountStorage.setItem(KEY,JSON.stringify(next))){if(getAccountSnapshot().user?.id===owner)setRecords(next)}else setError('Could not save the reading status. Try again.')}catch{setError('Could not save the reading status. Try again.')}finally{saving.current=false;setBusy(false)}
 }
 return <Context.Provider value={{owner,status,visible,showHandled,setShowHandled,mark,busy,error,count:Object.keys(records).length}}>{children}</Context.Provider>
}
export function useReadingProgress(){return React.useContext(Context)||{owner:null,status:()=>'',visible:()=>true,count:0}}
export function ReadingFilter(){const r=useReadingProgress();if(!r.owner)return null;return <div className="reading-filter"><span>{r.showHandled?'Including previously read and dismissed stories':'Unread stories only'}</span><button type="button" aria-pressed={r.showHandled} onClick={()=>r.setShowHandled(v=>!v)}>{r.showHandled?'Hide read & dismissed':('Show read & dismissed'+(r.count?' ('+r.count+')':''))}</button>{r.error&&<span role="alert">{r.error}</span>}</div>}
export function ReadingActions({item}){const r=useReadingProgress(),state=r.status(item);if(!r.owner||!articleKey(item))return null;return <div className="reading-actions" aria-label="Article reading status">{state?<><span className="reading-state">{state==='read'?'Read':'Not interested'}</span><button type="button" disabled={r.busy} onClick={()=>r.mark(item,'')}>Restore to feed</button></>:<><button type="button" disabled={r.busy} onClick={()=>r.mark(item,'read')}>Mark as read</button><button type="button" disabled={r.busy} onClick={()=>r.mark(item,'dismissed')}>Not interested</button></>}</div>}
