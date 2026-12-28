import React,{useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {learningHintCopy} from './learningHintCopy.js';
import './learningHints.css';

// Matched explanations can appear on any reading or learning tab, including Feed.
// No generic fallback and no hover bubbles on touch-only interaction.
const EXCLUDE='.pair-recommendations,.paper-help,.masthead-primary-nav,.masthead-right,.edition-nav,.navigation,.gift-masthead,[role="dialog"]:not(.book-shell),.help-dock,.paper-action-dock,.ti-atmosphere,.ti-nav-preference-menu';
const CONTROL='button,summary,[role="button"],[role="tab"],select,input[type="range"],input[type="number"],input[type="checkbox"],[data-learning-hint]';
const normalize=value=>String(value||'').trim().replace(/\s+/g,' ');
function labeledText(el){
 const aria=normalize(el.getAttribute('aria-label'));
 if(aria)return aria;
 const ids=el.getAttribute('aria-labelledby');
 if(ids){const labels=normalize(ids.split(/\s+/).map(id=>document.getElementById(id)?.textContent).filter(Boolean).join(' '));if(labels)return labels;}
 if(el.matches('select,input')){
  const label=el.labels?.[0]||el.closest('label');
  if(label){const copy=label.cloneNode(true);copy.querySelectorAll('select,input,textarea,button,svg,option').forEach(n=>n.remove());const name=normalize(copy.textContent);if(name)return name;}
 }
 const text=normalize(el.innerText||el.textContent);
 if(text)return text;
 return normalize(el.getAttribute('title')||el.getAttribute('placeholder'));
}
function contextFor(el){
 for(const [selector,name] of [
  ['.chess-lab','chess'],['.piano-studio','piano'],['.cube-trainer,.cube-page-banner','cube'],['.rail-memory','rail'],['.month-memory','month'],
  ['.book-shell','book'],['.study-course,.learning-panel,.study-room,.study-experiment','study'],
  ['.lab-quiz,.study-quiz,.month-choices,.quiz-options','quiz']
 ])if(el.closest(selector))return name;
 return '';
}
export function explainControl(el,tab=''){
 const authored=normalize(el.getAttribute('data-learning-hint'));if(authored)return authored;
 const label=labeledText(el);
 const context=contextFor(el)||(tab==='Systems Engineering'?'systems':tab==='Speedcubing'?'cube':'');
 const hint=learningHintCopy(label,{context,tab,kind:el.tagName.toLowerCase()});
 if(hint)return hint;
 // Preserve native titles for controls we haven't authored; don't manufacture a
 // redundant tooltip from their label, nor turn every unrelated button into a popup.
 return '';
}
export default function LearningHints({tab}){
 const [hint,setHint]=useState(null);
 useEffect(()=>{
  let target=null,timer=null,oldDescription=null,oldTitle=null;
  function clear(){clearTimeout(timer);timer=null;if(target){if(oldDescription===null)target.removeAttribute('aria-describedby');else target.setAttribute('aria-describedby',oldDescription);if(oldTitle!==null)target.setAttribute('title',oldTitle);}target=null;oldDescription=null;oldTitle=null;setHint(null)}
  function find(ev){
   const path=ev.composedPath?.()||[];
   for(const node of path){if(!(node instanceof Element))continue;if(node.matches(CONTROL))return node;if(node.matches('label')){const control=node.control||node.querySelector(CONTROL);if(control?.matches(CONTROL))return control;}}
   return ev.target?.closest?.(CONTROL);
  }
  function prepare(ev){
   if(ev.pointerType==='touch')return;
   const el=find(ev);if(el===target)return;
   clear();
   if(!el||(el.closest(EXCLUDE)&&!el.closest('.learning-sections-preference'))||el.disabled||el.getAttribute('aria-disabled')==='true')return;
   if(ev.type==='focusin'&&!el.matches(':focus-visible'))return;
   const copy=explainControl(el,tab);if(!copy)return;
   target=el;oldDescription=el.getAttribute('aria-describedby');oldTitle=el.getAttribute('title');
   // Prevent a duplicate native bubble only while our enhanced hint is active.
   if(oldTitle!==null)el.removeAttribute('title');
   timer=setTimeout(()=>{
    if(!el.isConnected)return clear();
    const r=el.getBoundingClientRect(),width=Math.min(320,window.innerWidth-24);
    const lines=Math.ceil(copy.length/40),estimatedHeight=34+lines*19.5;
    const below=r.bottom+9,above=below+estimatedHeight>window.innerHeight&&r.top>estimatedHeight;
    setHint({text:copy,left:Math.max(12,Math.min(r.left,window.innerWidth-width-12)),top:above?r.top-9:Math.max(8,Math.min(below,window.innerHeight-estimatedHeight-8)),above,width});
    el.setAttribute('aria-describedby',[oldDescription,'learning-control-hint'].filter(Boolean).join(' '));
   },ev.type==='focusin'?120:450);
  }
  function leave(ev){const el=find(ev);if(el&&el===target&&!(ev.relatedTarget instanceof Node&&(el.contains(ev.relatedTarget)||el.closest('label')?.contains(ev.relatedTarget))))clear();}
  function onKey(ev){if(ev.key==='Escape')clear();}
  document.addEventListener('pointerover',prepare,true);document.addEventListener('pointerout',leave,true);
  document.addEventListener('focusin',prepare,true);document.addEventListener('focusout',leave,true);
  document.addEventListener('click',clear,true);document.addEventListener('keydown',onKey,true);
  window.addEventListener('scroll',clear,true);window.addEventListener('resize',clear);
  return()=>{clear();document.removeEventListener('pointerover',prepare,true);document.removeEventListener('pointerout',leave,true);document.removeEventListener('focusin',prepare,true);document.removeEventListener('focusout',leave,true);document.removeEventListener('click',clear,true);document.removeEventListener('keydown',onKey,true);window.removeEventListener('scroll',clear,true);window.removeEventListener('resize',clear)};
 },[tab]);
 return hint?createPortal(<div id="learning-control-hint" role="tooltip" className="learning-control-hint" style={{left:hint.left,top:hint.top,width:hint.width,transform:hint.above?'translateY(-100%)':undefined}}>{hint.text}</div>,document.body):null;
}
