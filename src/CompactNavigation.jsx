import React,{useEffect,useRef,useState} from 'react';
import {ChevronDown} from 'lucide-react';
import './compactNavigation.css';
import {COLORS,SHORT_LABELS,primaryTopics,groupedRemaining} from './compactNavigationLogic.js';
import {isChurchSunday} from './churchLogic.js';
const primaryNames=()=>primaryTopics(window.innerWidth,isChurchSunday());
export default function CompactNavigation({tabs,active,navigate}){
 const [primary,setPrimary]=useState(primaryNames),[pinned,setPinned]=useState(false);
 const menu=useRef(null),trigger=useRef(null);const open=pinned,activeHidden=!primary.includes(active)&&active!=='My Desk';
 const close=()=>setPinned(false);
 useEffect(()=>{const update=()=>setPrimary(primaryNames());const sizes=['(min-width: 1150px)','(min-width: 880px)','(min-width: 580px)'].map(x=>window.matchMedia(x));sizes.forEach(x=>x.addEventListener('change',update));const timer=setInterval(update,30000);window.addEventListener('focus',update);return()=>{sizes.forEach(x=>x.removeEventListener('change',update));clearInterval(timer);window.removeEventListener('focus',update)}},[]);
 useEffect(()=>{const outside=e=>{if(!menu.current?.contains(e.target))close()};const esc=e=>{if(e.key==='Escape'){close();if(menu.current?.contains(document.activeElement))trigger.current?.focus()}};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',esc);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',esc)}},[]);
 const byName=new Map(tabs.map(t=>[t.name,t]));
 const choose=name=>{const fromMenu=menu.current?.contains(document.activeElement);navigate(name);close();if(fromMenu)requestAnimationFrame(()=>trigger.current?.focus({preventScroll:true}))};
 const tabButton=name=>{const t=byName.get(name);if(!t)return null;const Icon=t.icon;return <button key={name} type="button" className={active===name?'active':''} style={{'--tab-accent':COLORS[name]||'#e6b0bc'}} aria-current={active===name?'page':undefined} aria-pressed={active===name} onClick={()=>choose(name)}><Icon size={16}/><span>{name}</span></button>};
 return <nav className="navigation compact-navigation" aria-label="Newspaper sections"><div className="compact-nav-primary">{primary.map(tabButton)}</div>
 <div className="compact-nav-more" ref={menu} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))close()}}>
 <button ref={trigger} type="button" className={'compact-nav-trigger'+(activeHidden?' active':'')} style={{'--tab-accent':COLORS[active]||'#e6b0bc'}} aria-expanded={open} aria-current={activeHidden&&!open?'page':undefined} aria-label={activeHidden?active+', more topics':'More'} title={activeHidden?active:'More topics'} aria-controls={open?"compact-nav-menu":undefined} onClick={()=>{if(pinned)close();else setPinned(true)}}><span className="compact-nav-trigger-label">{activeHidden?(SHORT_LABELS[active]||active):'More'}</span><ChevronDown size={16} aria-hidden="true"/></button>
 {open&&<div className="compact-nav-popover" id="compact-nav-menu">{groupedRemaining(primary).map(([label,names])=><div key={label}><h3>{label}</h3><div className="compact-nav-group">{names.map(tabButton)}</div></div>)}</div>}</div></nav>
}

