import React,{useLayoutEffect,useRef,useState} from 'react';
import {Maximize2,Minimize2,ShieldCheck} from 'lucide-react';
import {createPortal} from 'react-dom';
import releases from './craftReleases.json';
import './craftWorkspace.css';

const manifest=new Map(releases.map(entry=>[entry.id,entry]));
export default function CraftWorkspace({craftId,openQuickTool,markDirty}){
 const app=manifest.get(craftId?.replace(/^craft-/,'')),frame=useRef(null),dialog=useRef(null);
 const [opened,setOpened]=useState(false),[expanded,setExpanded]=useState(false),[status,setStatus]=useState('');
 const [attempt,setAttempt]=useState(0),[zoom,setZoom]=useState(1);
 const label=app?.id==='pdfcraft'?'PdfCraft':app?.id==='cadcraft'?'CADCraft':app?.id?.replace('craft','Craft').replace(/^./,c=>c.toUpperCase());
 const quick={photocraft:['image','Quick image editor'],pdfcraft:['pdf','Quick PDF editor'],wordcraft:['word','Quick Word editor'],lightcraft:['image','Quick image editor']}[app?.id];
 useLayoutEffect(()=>{
   if(!opened)return;
   const receive=e=>{
     if(e.source!==frame.current?.contentWindow||e.origin!=='null')return;
     if(e.data?.type==='newspaper-craft-ready'){e.source.postMessage({type:'newspaper-craft-start'},'*');setStatus('Starting the local editor…')}
     if(e.data?.type==='newspaper-craft-booted')setStatus('Editor runtime loaded. Wait for the workspace, then use its Open and Save or Export commands.');
     if(e.data?.type==='newspaper-craft-error')setStatus('The browser could not initialize this editor. Try again or use a quick editor.');
   };
   window.addEventListener('message',receive);
   return()=>window.removeEventListener('message',receive);
 },[opened,attempt]);
 useLayoutEffect(()=>{
   if(!opened||!dialog.current)return;
   const node=dialog.current, before=document.body.style.overflow;
   node.showModal();document.body.style.overflow='hidden';
   return()=>{if(node.open)node.close();document.body.style.overflow=before};
 },[opened]);
 if(!app)return <p role="alert">This Craft editor is not available.</p>;
 const close=()=>{if(window.confirm('Close the editor? Save or export any changes first.')){setExpanded(false);setZoom(1);setOpened(false);setStatus('');markDirty?.(false)}};
 return <div className="craft-workspace">
   {!opened&&<><p className="tb-muted">Official open-source Craft browser build, version {app.version}. Files stay in the editor on this device; save a copy before closing.</p>
   <div className="craft-start"><ShieldCheck size={22} aria-hidden="true"/><div><strong>Isolated editor</strong><p className="tb-small">Your newspaper account and private desk are not shared with the editor. No additional account or subscription is required.</p></div></div>
   <p className="tb-small">First launch downloads the editor from this newspaper. It may take a while on mobile data. Desktop or landscape tablet is recommended for advanced editing.</p>
   <div className="tb-actions"><button type="button" onClick={()=>{setOpened(true);setStatus('Loading the isolated editor…');markDirty?.(true)}}>Open {label}</button>{quick&&<button type="button" onClick={()=>openQuickTool?.(quick[0])}>{quick[1]}</button>}</div></>}
   {opened&&createPortal(<dialog ref={dialog} className={'tb-shell craft-editor-dialog'+(expanded?' craft-expanded':'')} aria-label={label+' editor'} onCancel={e=>{e.preventDefault();if(expanded)setExpanded(false);else close()}}>
     <div className="craft-frame-heading"><strong>{label} · v{app.version}</strong><div className="tb-actions"><button type="button" onClick={()=>setExpanded(v=>!v)}>{expanded?<Minimize2 size={16}/>:<Maximize2 size={16}/>} {expanded?'Restore size':'Expand editor'}</button><button type="button" onClick={close}>Close editor</button></div></div>
     <p className="tb-small" role="status">{status}</p>
     <div className="craft-scale-bar"><label>Editor scale <select aria-label="Editor scale" value={zoom} onChange={e=>setZoom(Number(e.target.value))}><option value={1}>Fit (100%)</option><option value={1.25}>125%</option><option value={1.5}>150%</option><option value={2}>200%</option></select></label>{zoom>1&&<span className="tb-small">Scroll the editor using its outer scrollbars. Choose Fit to restore the full view.</span>}</div>
     <div className="craft-viewport" tabIndex={0} aria-label="Scrollable editor viewport" style={{'--craft-scale':zoom}}><div className="craft-scaled"><iframe key={attempt} ref={frame} title={label+' isolated editor'} src={import.meta.env.BASE_URL+'craft-apps/'+app.id+'/'} sandbox="allow-scripts allow-downloads" referrerPolicy="no-referrer" className="craft-frame"/></div></div>
     <div className="craft-frame-foot"><p className="tb-small">Save or export from the editor before closing. Restricted browser storage means autosave and some clipboard, audio, or advanced workflows may be unavailable.</p><button type="button" onClick={()=>{if(window.confirm('Restart the editor and discard unsaved work?')){setStatus('Restarting…');setAttempt(v=>v+1)}}}>Restart editor</button></div>
   </dialog>,document.body)}
   <p className="tb-small"><a target="_blank" rel="noopener noreferrer" href={'https://github.com/storytold/'+app.id}>Upstream source and license</a> · <a target="_blank" rel="noopener noreferrer" href="https://craft.wiki/">Craft documentation</a></p>
 </div>
}
