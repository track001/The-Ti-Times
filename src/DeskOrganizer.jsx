import React,{useState} from 'react';
import {KeyRound,CalendarDays,ShoppingBasket,Briefcase,BookOpen,Star,Mountain,GraduationCap,Wrench,Utensils,NotebookPen,Palette,Search,SlidersHorizontal,RotateCcw,ChevronDown,ChevronUp,Pin,LayoutGrid} from 'lucide-react';
import {accountStorage,getAccountSnapshot} from './accountStorage.js';
import './deskOrganizer.css';
const styles={passwords:[KeyRound,'#bdddff'],calendar:[CalendarDays,'#c1b5ef'],grocery:[ShoppingBasket,'#9acfb6'],career:[Briefcase,'#e1b38b'],job:[Briefcase,'#e1b38b'],reading:[BookOpen,'#9fc8e8'],article:[Star,'#edcf85'],competition:[Mountain,'#a5c9a1'],learning:[GraduationCap,'#bcb4ed'],toolbelt:[Wrench,'#a5cce4'],dining:[Utensils,'#e3afaf'],restaurant:[Utensils,'#e3afaf'],journal:[NotebookPen,'#e9b1c8'],verses:[BookOpen,'#d5c18c'],art:[Palette,'#c0addd']};
function tileFor(section){const name=(section.id+' '+section.title).toLowerCase(),key=Object.keys(styles).find(k=>section.id===k)||Object.keys(styles).find(k=>name.includes(k));return styles[key]||[LayoutGrid,'#bdc8d8']}
function PasswordBank(){
 const linkProps={target:'_blank',rel:'noopener noreferrer'};
 return <div style={{background:'radial-gradient(ellipse at top right,#274261,transparent 65%),var(--desk-base)',color:'#f5f7ff',borderRadius:16,padding:'clamp(16px,3vw,28px)',marginTop:8,fontSize:'0.94rem',lineHeight:1.55}}>
   <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:16}}>
     <div style={{flex:'1 1 260px'}}>
       <strong style={{color:'#bbdcff',fontSize:'1.15rem'}}>Your Bitwarden vault</strong>
       <div>Save logins in your personal vault to keep them private. This newspaper never reads or syncs your passwords.</div>
     </div>
     <a {...linkProps} href="https://vault.bitwarden.com/" style={{background:'#bdddff',color:'#102842',borderRadius:24,padding:'11px 19px',fontWeight:700,textDecoration:'none'}}>Open Bitwarden</a>
   </div>
   <div style={{margin:'14px 0',fontSize:'0.86rem',color:'#d4e3f5'}}>Bitwarden opens in a new tab. Check which account is active. Lock Bitwarden separately when you leave My Desk.</div>
   <details>
     <summary style={{cursor:'pointer',fontWeight:650,color:'#bbdcff'}}>Set up free sharing for two</summary>
     <ol style={{paddingLeft:22}}>
       <li>Each person creates a free Bitwarden account in the same server region. Use separate master passwords.</li>
       <li>One person creates a free two-person shared vault and invites the other. Accept the invitation, then have the owner verify and confirm the member.</li>
       <li>To share one login, select that item in Bitwarden and move it to a shared folder you both can access. This transfers ownership to the shared vault. Other personal logins stay private.</li>
     </ol>
     <a {...linkProps} href="https://bitwarden.com/help/sharing/" style={{color:'#bbdcff',textDecoration:'underline'}}>Bitwarden sharing guide</a>
   </details>
 </div>
}
export default function DeskOrganizer({storageKey,sections:deskSections,children}){
 const sections=getAccountSnapshot().user?.id
   ? [...deskSections,{id:'passwords',title:'Password Bank',keywords:'bitwarden vault passwords login credentials shared security',content:<PasswordBank/>}]
   : deskSections;
 const ids=sections.map(s=>s.id),[layout,setLayout]=useState(()=>{try{return JSON.parse(accountStorage.getItem(storageKey)||'{}')||{}}catch{return{}}}),[query,setQuery]=useState(''),[editing,setEditing]=useState(false),[status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 const order=[...new Set([...(Array.isArray(layout.order)?layout.order:[]).filter(k=>ids.includes(k)),...ids])],closed=Array.isArray(layout.closed)?layout.closed:[],q=query.trim().toLowerCase(),matches=s=>!q||[s.title,s.keywords,s.searchText].join(' ').toLowerCase().includes(q);
 async function save(next){if(busy)return;const previous=layout;setLayout(next);setBusy(true);const owner=getAccountSnapshot().user?.id;setStatus('Saving layout…');try{const ok=await accountStorage.setItem(storageKey,JSON.stringify(next));if(getAccountSnapshot().user?.id===owner){if(!ok)setLayout(previous);setStatus(ok?'Layout saved to your account.':'Layout could not be saved. Retry or reset.')}}finally{setBusy(false)}}
 function move(id,delta){const next=[...order],i=next.indexOf(id),j=i+delta;if(j<0||j>=next.length)return;[next[i],next[j]]=[next[j],next[i]];save({order:next,closed})}
 function toggle(id){save({order,closed:closed.includes(id)?closed.filter(x=>x!==id):[...closed,id]})}
 function jump(id){if(closed.includes(id)&&!q&&!busy)save({order,closed:closed.filter(x=>x!==id)});requestAnimationFrame(()=>{const el=document.getElementById('desk-section-'+id);if(el){el.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});el.querySelector('button')?.focus({preventScroll:true})}})}
 function openGrocery(){const list=document.querySelector('.dk-grocery');if(list){list.open=true;list.scrollIntoView({block:'start'});list.querySelector('summary')?.focus({preventScroll:true})}}
 function tile(section,action,pinned=false){const [Icon,color]=tileFor(section);return <button key={section.id} type="button" className="desk-tile" style={{'--tile-accent':color}} onClick={action}><span className="desk-tile-icon"><Icon size={21}/></span><span>{section.title}</span>{pinned&&<Pin size={13} className="desk-pin" aria-label="Pinned"/>}</button>}
 return <div className="desk-organizer" data-paper={storageKey.startsWith('ti-')?'ti':'sol'}><section className="panel desk-organizer-controls" aria-label="Organize My Desk"><div className="desk-organizer-heading"><h2>My Desk</h2><div><button type="button" aria-pressed={editing} onClick={()=>setEditing(v=>!v)}><SlidersHorizontal size={15}/>{editing?'Done arranging':'Reorder sections'}</button><button type="button" disabled={busy} onClick={()=>save({order:ids,closed:[]})}><RotateCcw size={15}/> Reset layout</button></div></div><label className="desk-search"><span><Search size={15}/> Find in My Desk</span><input type="search" value={query} placeholder="Search desk sections and saved titles…" onChange={e=>setQuery(e.target.value)}/></label>
 <div className="desk-organizer-jumps">{tile({id:'calendar',title:'Calendar & tasks'},()=>jump('calendar'),true)}{tile({id:'grocery',title:'Shared grocery list'},openGrocery)}{order.map(id=>sections.find(s=>s.id===id)).filter(matches).map(s=>tile(s,()=>jump(s.id)))}</div>
 <div className="desk-organizer-actions"><button type="button" disabled={busy} onClick={()=>save({order,closed:ids})}><ChevronUp size={15}/> Collapse all sections</button><button type="button" disabled={busy} onClick={()=>save({order,closed:[]})}><ChevronDown size={15}/> Expand all sections</button></div>{q&&!sections.some(matches)&&<p>No matching sections. Calendar and tasks stay pinned.</p>}{status&&<p role="status">{status}</p>}</section><div id="desk-section-calendar" className="desk-organizer-pinned">{children}</div>{order.map((id,index)=>{const s=sections.find(x=>x.id===id),open=q?true:!closed.includes(id),[Icon,color]=tileFor(s);return <section key={id} id={'desk-section-'+id} className="desk-organizer-block" hidden={!matches(s)} style={{'--tile-accent':color}}><div className="desk-organizer-bar"><button type="button" aria-expanded={open} aria-controls={'desk-content-'+id} disabled={busy||!!q} onClick={()=>toggle(id)}><Icon size={18}/><span>{s.title}</span>{open?<ChevronUp size={16}/>:<ChevronDown size={16}/>}</button>{editing&&<div><button type="button" aria-label={'Move '+s.title+' up'} disabled={busy||index===0} onClick={()=>move(id,-1)}>Move up</button><button type="button" aria-label={'Move '+s.title+' down'} disabled={busy||index===order.length-1} onClick={()=>move(id,1)}>Move down</button></div>}</div><div id={'desk-content-'+id} hidden={!open}>{s.content}</div></section>})}</div>
}
