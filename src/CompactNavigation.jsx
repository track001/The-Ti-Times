import {accountStorage,getAccountSnapshot,subscribeAccount} from './accountStorage.js';
import React,{useEffect,useRef,useState} from 'react';
import {ChevronDown} from 'lucide-react';
import './compactNavigation.css';
import {COLORS,SHORT_LABELS,primaryTopics,groupedRemaining,prioritizeChurch} from './compactNavigationLogic.js';
import {isChurchSunday} from './churchLogic.js';
const primaryNames=()=>primaryTopics(window.innerWidth,isChurchSunday());
// Modal disclosure: preserve the reading position and prevent a swipe from
// behaving like a tab selection. The top-layer dialog also makes the page inert.
function useNavigationDrawer(open,setOpen,trigger){
 const dialog=useRef(null),unlock=useRef(()=>{}),gesture=useRef(null);
 React.useLayoutEffect(()=>{
  if(!open)return;
  const el=dialog.current;if(!el)return;
  const root=document.documentElement,body=document.body,x=window.scrollX,y=window.scrollY;
  const oldRoot=root.style.overflow,oldBody={};
  const gutter=Math.max(0,window.innerWidth-root.clientWidth);
  const padding=parseFloat(getComputedStyle(body).paddingRight)||0;
  const styles={position:'fixed',top:`-${y}px`,left:`-${x}px`,right:'0',width:'100%',boxSizing:'border-box',overflow:'hidden',paddingRight:`${padding+gutter}px`};
  for(const name of Object.keys(styles))oldBody[name]=body.style[name];
  root.style.overflow='hidden';Object.assign(body.style,styles);
  gesture.current=null;
  el.showModal();
  unlock.current=()=>{
   if(el.open)el.close();
   Object.assign(body.style,oldBody);root.style.overflow=oldRoot;
   window.scrollTo({top:y,left:x,behavior:'instant'});
   unlock.current=()=>{};
  };
  return ()=>unlock.current();
 },[open]);
 const close=()=>{unlock.current();setOpen(false);trigger.current?.focus({preventScroll:true})};
 const onPointerDownCapture=e=>{gesture.current={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}};
 const onPointerMoveCapture=e=>{const g=gesture.current;if(g?.id===e.pointerId&&Math.hypot(e.clientX-g.x,e.clientY-g.y)>10)g.moved=true};
 const onPointerCancelCapture=e=>{if(gesture.current?.id===e.pointerId)gesture.current.moved=true};
 const onClickCapture=e=>{if(e.detail!==0&&gesture.current?.moved){e.preventDefault();e.stopPropagation()}};
 return {dialog,close,gestureProps:{onPointerDownCapture,onPointerMoveCapture,onPointerCancelCapture,onClickCapture}};
}

export default function CompactNavigation({tabs,active,navigate,privateActions,privateMenu}){
 const [defaults,setPrimary]=useState(primaryNames),[pinned,setPinned]=useState(false);
 const auth=React.useSyncExternalStore(subscribeAccount,getAccountSnapshot);const key='ti-navigation-presets-v1';const fixed='Feed';const available=tabs.map(t=>t.name).filter(x=>x!=='My Desk'&&x!==fixed);const read=()=>{try{return JSON.parse(accountStorage.getItem(key)||'{}')}catch{return {}}};const prefs=read();const presets=Array.isArray(prefs.presets)?prefs.presets:[];const chosen=presets.find(x=>x.name===prefs.active);const desktop=primaryTopics(1600,false);const normalize=routes=>[...new Set([...(Array.isArray(routes)?routes:[]),...desktop,...available].filter(x=>available.includes(x)))].slice(0,6);const preferred=chosen?[fixed,...normalize(chosen.routes)]:defaults.slice(0,7);const width=window.innerWidth,limit=width>=1450?7:width>=1150?5:width>=880?4:width>=720?3:1;const sunday=defaults.includes('Church');const primary=prioritizeChurch(preferred,sunday,chosen?8:!privateActions?7:limit);const [,setRevision]=useState(0);useEffect(()=>{const refresh=()=>setRevision(v=>v+1);window.addEventListener('navigation-prefs-changed',refresh);return()=>window.removeEventListener('navigation-prefs-changed',refresh)},[]);
 const trigger=useRef(null);const open=pinned,activeHidden=!primary.includes(active)&&active!=='My Desk'&&!['Audit log'].includes(active);
 const {dialog,close,gestureProps}=useNavigationDrawer(open,setPinned,trigger);
 useEffect(()=>{const update=()=>setPrimary(primaryNames());const sizes=['(min-width: 1450px)','(min-width: 720px)','(min-width: 1150px)','(min-width: 880px)','(min-width: 580px)'].map(x=>window.matchMedia(x));sizes.forEach(x=>x.addEventListener('change',update));const timer=setInterval(update,30000);window.addEventListener('focus',update);return()=>{sizes.forEach(x=>x.removeEventListener('change',update));clearInterval(timer);window.removeEventListener('focus',update)}},[]);
 const byName=new Map(tabs.map(t=>[t.name,t]));
 const choose=name=>{if(open)close();navigate(name)};
 const tabButton=name=>{const t=byName.get(name);if(!t)return null;const Icon=t.icon;return <button key={name} type="button" className={active===name?'active':''} style={{'--tab-accent':COLORS[name]||'#e6b0bc'}} aria-current={active===name?'page':undefined} aria-pressed={active===name} onClick={()=>choose(name)}><Icon size={16}/><span>{name==='Restaurants of the Week'?'Cooking & Dining':name==='Art Gallery'?'Gallery':name==='Current Events'?'News & Trends':name}</span></button>};
 return <nav data-custom-tabs={chosen?"true":undefined} className="navigation compact-navigation" aria-label="Newspaper sections"><div className="compact-nav-primary">{chosen?primary.slice(0,sunday?2:1).map(tabButton):primary.map(tabButton)}</div>
 {chosen&&<div className="compact-favorites">{primary.slice(sunday?2:1).map(tabButton)}</div>}
 {privateActions}<div className="compact-nav-more">
 <button ref={trigger} type="button" className={'compact-nav-trigger'+(activeHidden?' active':'')} style={{'--tab-accent':COLORS[active]||'#e6b0bc'}} aria-expanded={open} aria-current={activeHidden&&!open?'page':undefined} aria-label={activeHidden?(SHORT_LABELS[active]||active)+', more topics':'More'} title={activeHidden?(SHORT_LABELS[active]||active):'More topics'} aria-controls={open?"compact-nav-menu":undefined} onClick={()=>{if(pinned)close();else setPinned(true)}}><span className="compact-nav-trigger-label">{activeHidden?(SHORT_LABELS[active]||active):'More'}</span><ChevronDown size={16} aria-hidden="true"/></button>
 {open&&<dialog ref={dialog} className="compact-nav-popover nav-drawer" closedby="closerequest" id="compact-nav-menu" aria-labelledby="compact-nav-menu-title" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===dialog.current){e.preventDefault();e.stopPropagation()}}} {...gestureProps}><header className="nav-drawer-header"><h2 id="compact-nav-menu-title">Newspaper sections</h2><button type="button" autoFocus className="nav-drawer-close" onClick={close}>Close navigation</button></header><div className="nav-drawer-scroll" tabIndex={0} aria-label="Scrollable sections">{groupedRemaining(primary,(getAccountSnapshot().state==='signed-in'&&!getAccountSnapshot().diningOnly),byName.has('Pets'),byName.has('Open Library'),byName.has('MRT-C')).map(([label,names])=><div key={label}><h3>{label}</h3><div className="compact-nav-group">{names.map(tabButton)}</div></div>)}{privateMenu&&<div><h3>Private desk</h3><div className="compact-nav-group" onClick={e=>{if(e.target.closest("button,a"))close()}}>{privateMenu}</div></div>}</div></dialog>}</div></nav>
}

export function NavigationPreferences({tabs}){
 const auth=React.useSyncExternalStore(subscribeAccount,getAccountSnapshot);const key='ti-navigation-presets-v1';const fixed='Feed';const available=tabs.map(t=>t.name).filter(x=>x!=='My Desk'&&x!==fixed);const read=()=>{try{return JSON.parse(accountStorage.getItem(key)||'{}')}catch{return {}}};const prefs=read();const presets=Array.isArray(prefs.presets)?prefs.presets:[];const chosen=presets.find(x=>x.name===prefs.active);const desktop=primaryTopics(1600,false);const normalize=routes=>[...new Set([...(Array.isArray(routes)?routes:[]),...desktop,...available].filter(x=>available.includes(x)))].slice(0,6);
const [name,setName]=useState(''),[draft,setDraft]=useState(null),[notice,setNotice]=useState(''),[,setRevision]=useState(0);const order=normalize(draft||chosen?.routes||desktop);const save=async value=>{const ok=await accountStorage.setItem(key,JSON.stringify(value));setNotice(ok?'Saved to your account.':'Unable to save. Try again.');if(ok){setDraft(null);setRevision(v=>v+1);window.dispatchEvent(new Event('navigation-prefs-changed'))}};
 React.useEffect(()=>{setDraft(null);setName('');setNotice('')},[auth.user?.id]);
 if(auth.state!=='signed-in')return <section className="navigation-preferences"><h3>Navigation</h3><p>Sign in to bookmark six favorite tabs and save your layout. Feed always stays first.</p></section>;
 return <section className="navigation-preferences" aria-label="Navigation preferences"><h3>Navigation</h3><p>Feed stays first. Bookmark six favorite sections in the order you want. Smaller screens keep the other sections under More.</p><p><strong>Default:</strong> {normalize(desktop).map(v=>v).join(' · ')}.</p><label>Active layout<select value={prefs.active||''} onChange={e=>save({presets,active:e.target.value})}><option value="">Default layout</option>{presets.map(v=><option key={v.name}>{v.name}</option>)}</select></label><div className="navigation-bookmarks">{order.map((route,i)=><label key={i}><span aria-hidden="true">★ {i+1}</span><select aria-label={'Favorite tab '+(i+1)} value={route} onChange={e=>{const next=[...order],at=next.indexOf(e.target.value);if(at>=0)next[at]=route;next[i]=e.target.value;setDraft(next)}}>{available.map(v=><option key={v} value={v}>{v==='Art Gallery'?'Gallery':v==='Current Events'?'News & Trends':v}</option>)}</select></label>)}</div><label>Layout name<input maxLength={40} value={name} onChange={e=>setName(e.target.value)} placeholder={prefs.active||'My favorites'}/></label><div className="navigation-preference-actions"><button type="button" onClick={()=>{const title=name.trim()||prefs.active||'My favorites';save({active:title,presets:[...presets.filter(v=>v.name!==title),{name:title,routes:order}].slice(-12)});setName('')}}>Save favorites</button><button type="button" onClick={()=>save({active:'',presets})}>Restore navigation defaults</button></div><small role="status">{notice}</small></section>;
}
