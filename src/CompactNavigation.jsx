import React,{useEffect,useRef,useState} from 'react';
import {ChevronDown} from 'lucide-react';
import './compactNavigation.css';
const COLORS={'Feed':'#e6b0bc','Current Events':'#f2ad84','DoD · Space & Cyber':'#e0ad80','Cyber & Tech':'#a5c9df','AI & Emerging Technology':'#b8b5e7','Space & Aviation':'#8fb9dc','Climbing':'#a5c6a0','Entertainment':'#edb0cc','Whiteboard':'#e9a8b8','Art Gallery':'#d7bd90','Finance':'#b7cc9a','Restaurants of the Week':'#e7b8b6','Learning':'#b8b5e7','ADHD':'#dbc1d4','Career':'#e7b8a3','Systems Engineering':'#a3c7d5','Technical Overview':'#a3c7d5','Flight Tracker':'#e9a8b8'};
const groups=[
 ['News',['Current Events','Cyber & Tech','AI & Emerging Technology','DoD · Space & Cyber','Space & Aviation']],
 ['Interests',['Climbing','Art Gallery','Finance','Restaurants of the Week']],
 ['Games & entertainment',['Entertainment','Whiteboard']],
 ['Learning & tools',['Learning','ADHD','Systems Engineering','Flight Tracker','Career','Technical Overview']]
];
function primaryNames(){
 const wide=window.matchMedia('(min-width: 1150px)').matches,medium=window.matchMedia('(min-width: 880px)').matches,small=window.matchMedia('(min-width: 580px)').matches;
 return wide?['Feed','Cyber & Tech','Climbing','Career','Learning','ADHD','Flight Tracker']:medium?['Feed','Career','Learning','ADHD','Flight Tracker']:small?['Feed','Career','Learning','ADHD']:['Feed','Career','ADHD'];
}
export default function CompactNavigation({tabs,active,navigate}){
 const [primary,setPrimary]=useState(primaryNames),[pinned,setPinned]=useState(false),[hovered,setHovered]=useState(false);
 const menu=useRef(null),trigger=useRef(null);const open=pinned||hovered,activeHidden=!primary.includes(active)&&active!=='My Desk';
 const close=()=>{setPinned(false);setHovered(false)};
 useEffect(()=>{const update=()=>setPrimary(primaryNames());const sizes=['(min-width: 1150px)','(min-width: 880px)','(min-width: 580px)'].map(x=>window.matchMedia(x));sizes.forEach(x=>x.addEventListener('change',update));return()=>sizes.forEach(x=>x.removeEventListener('change',update))},[]);
 useEffect(()=>{const outside=e=>{if(!menu.current?.contains(e.target))close()};const esc=e=>{if(e.key==='Escape'){close();if(menu.current?.contains(document.activeElement))trigger.current?.focus()}};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',esc);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',esc)}},[]);
 const byName=new Map(tabs.map(t=>[t.name,t]));
 const choose=name=>{navigate(name);close()};
 const tabButton=name=>{const t=byName.get(name);if(!t)return null;const Icon=t.icon;return <button key={name} type="button" className={active===name?'active':''} style={{'--tab-accent':COLORS[name]||'#e6b0bc'}} aria-current={active===name?'page':undefined} aria-pressed={active===name} onClick={()=>choose(name)}><Icon size={16}/><span>{name}</span></button>};
 return <nav className="navigation compact-navigation" aria-label="Newspaper sections"><div className="compact-nav-primary">{primary.map(tabButton)}</div>
 <div className="compact-nav-more" ref={menu} onPointerEnter={e=>{if(e.pointerType==='mouse')setHovered(true)}} onPointerLeave={e=>{if(e.pointerType==='mouse')setHovered(false)}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))close()}}>
 <button ref={trigger} type="button" className={'compact-nav-trigger'+(activeHidden?' active':'')} style={{'--tab-accent':COLORS[active]||'#e6b0bc'}} aria-expanded={open} aria-controls="compact-nav-menu" onClick={()=>{if(pinned)close();else setPinned(true)}}><span className="compact-nav-trigger-label">{activeHidden?active:'More'}</span><ChevronDown size={16} aria-hidden="true"/></button>
 {open&&<div className="compact-nav-popover" id="compact-nav-menu">{groups.map(([label,names])=>{const rest=names.filter(n=>!primary.includes(n));return rest.length?<div key={label}><h3>{label}</h3><div className="compact-nav-group">{rest.map(tabButton)}</div></div>:null})}</div>}</div></nav>
}

