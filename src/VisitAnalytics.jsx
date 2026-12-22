import React,{useEffect,useState,useSyncExternalStore} from 'react';
import {createVisitTracker,privacySignal,analyticsKey,OPT_OUT} from './visitAnalytics.js';
import {analyticsPaper,recordVisitMetric,getAccountSnapshot,subscribeAccount,canReadAuditLog,readVisitMetrics} from './accountStorage.js';
import './visitAnalytics.css';
const paper=analyticsPaper;
let tracker;
const track=(topic,force=false)=>{try{tracker??=createVisitTracker({paper,send:recordVisitMetric,storage:localStorage,privacy:()=>privacySignal(navigator),visible:()=>!document.hidden});tracker(topic,force)}catch{}};
export function useVisitAnalytics(topic){
 useEffect(()=>{track(topic);const onVisible=()=>{if(!document.hidden)track(topic,true)};document.addEventListener('visibilitychange',onVisible);window.addEventListener('focus',onVisible);return()=>{document.removeEventListener('visibilitychange',onVisible);window.removeEventListener('focus',onVisible)}},[topic]);
}
export function AnalyticsPrivacy(){
 const [off,O]=useState(()=>{try{return localStorage.getItem(OPT_OUT)==='1'}catch{return true}});
 const signal=privacySignal(navigator);
 return <details className="analytics-privacy"><summary>Anonymous visit counts & privacy</summary><p>Only daily totals for visits and public sections. A local timestamp helps estimate repeat visits; it never leaves your browser. No account IDs, cookies, IP addresses or private activity are stored by these counters. Hosting providers may retain network logs.</p><label><input type="checkbox" checked={!off&&!signal} disabled={signal} onChange={e=>{try{localStorage.setItem(OPT_OUT,e.target.checked?'0':'1');if(!e.target.checked){for(const p of ['ti','solafliy'])localStorage.removeItem(analyticsKey(p))}O(!e.target.checked)}catch{O(true)}}}/> Allow anonymous visit counts on this browser</label>{signal&&<p>Disabled by your browser privacy preference.</p>}</details>
}
const name=p=>p==='ti'?'The Ti Times':'The Solafliy Times';
const pretty=t=>({'Overview':'Feed','Restaurants of the Week':'Cooking & Dining','Career Opportunities':'Career','Competition Climbing':'Climbing & Culture','The Human Element':'Human Element'}[t]||t);
const fmt=x=>Number(x).toLocaleString();
export default function VisitAnalytics(){
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot),owner=auth.state==='signed-in'?auth.user?.id:null;
 const [days,D]=useState(30),[paper,P]=useState('all'),[state,S]=useState({owner:null,rows:[],loading:true,allowed:false,error:''}),[refresh,R]=useState(0);
 useEffect(()=>{let cancelled=false;S({owner,rows:[],loading:!!owner,allowed:false,error:''});if(owner)(async()=>{try{if(await canReadAuditLog()!==true){if(!cancelled)S({owner,rows:[],allowed:false,loading:false,error:''});return;}if(cancelled)return;const rows=await readVisitMetrics(days);if(!cancelled&&getAccountSnapshot().user?.id===owner)S({owner,rows:Array.isArray(rows)?rows:[],allowed:true,loading:false,error:''})}catch{if(!cancelled)S({owner,rows:[],allowed:false,loading:false,error:'Could not load private analytics.'})}})();return()=>{cancelled=true}},[owner,days,refresh]);
 if(!owner||state.owner!==owner)return null;
 if(!state.allowed)return state.loading?<p role="status">Checking analytics access…</p>:state.error?<p role="status">{state.error}</p>:null;
 const rows=state.rows.filter(r=>paper==='all'||r.paper===paper);
 const sum=(metric,filter=()=>true)=>rows.filter(r=>r.metric===metric&&filter(r)).reduce((n,r)=>n+Number(r.total),0);
 const visits=sum('visit'),returns=sum('return'),views=sum('tab');
 const ranked=Object.entries(rows.filter(r=>r.metric==='tab').reduce((m,r)=>(m[r.paper+'|'+r.topic]=(m[r.paper+'|'+r.topic]||0)+Number(r.total),m),{})).sort((a,b)=>b[1]-a[1]);
 const dates=Array.from(new Set(rows.map(r=>r.day))).sort().slice(-30);
 const max=Math.max(1,...dates.map(d=>sum('visit',r=>r.day===d)));
 return <section className="visit-analytics" aria-label="Private site analytics"><header><h2>Reader analytics</h2><p>Daily anonymous counts · Mountain time · Both newspapers</p></header><div className="analytics-controls"><label>Newspaper<select value={paper} onChange={e=>P(e.target.value)}><option value="all">Both newspapers</option><option value="ti">The Ti Times</option><option value="solafliy">The Solafliy Times</option></select></label><label>Period<select value={days} onChange={e=>D(Number(e.target.value))}>{[7,30,90].map(d=><option key={d} value={d}>Past {d} days</option>)}</select></label><button onClick={()=>R(n=>n+1)}>Refresh</button></div>
 <div className="analytics-stats">{[['Visits',fmt(visits)],['Public tab views',fmt(views)],['Returning visits',fmt(returns)],['Repeat visit rate',visits?Math.round(100*returns/visits)+'%':'—']].map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
 {!rows.length?<p>No counts recorded in this period yet.</p>:<><h3>Daily visits · latest 30 active days</h3><div className="analytics-bars">{dates.map(d=><div key={d}><small>{d.slice(5)}</small><span className="analytics-bar"><i style={{width:100*sum('visit',r=>r.day===d)/max+'%'}}/></span><b>{fmt(sum('visit',r=>r.day===d))}</b></div>)}</div><h3>Most visited public tabs</h3><div className="analytics-bars">{ranked.map(([key,count])=>{const [p,t]=key.split('|');return <div key={key}><small>{pretty(t)}{paper==='all'&&<span> · {name(p)}</span>}</small><span className="analytics-bar"><i style={{width:100*count/Math.max(1,ranked[0][1])+'%'}}/></span><b>{fmt(count)}</b></div>})}</div></>}
 <p className="analytics-note">Visits begin after 30 minutes of inactivity. Returning visits reflect a browser with a previous visit in the past 90 days, not identifiable people. Clearing browser storage, blocking tracking or opening multiple devices affects counts. No per-person histories, private desk activity, search terms, or account details. Public counters may be affected by bots and are not billing-grade. Counts start when the feature deploys.</p></section>
}
