import React,{useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import './learningHints.css';

const LEARNING_TABS=new Set(['Learning','Church','MRT-C','Systems Engineering','AI & Emerging Technology','Cyber & Tech','DoD · Space & Cyber','Digital Signal Processing','Electrical Engineering','ENGR 3040','Quantitative Finance','Chess','Speedcubing','Piano','Open Library','Technical Overview']);
const EXCLUDE='.pair-recommendations,.paper-help,.section-guide,.masthead-primary-nav,.masthead-right,.edition-nav,.navigation,.gift-masthead,[role="dialog"]:not(.book-shell),.help-dock';
const CONTROL='button,summary,[role="button"],[role="tab"],select,input[type="range"],input[type="number"]';
export function explainControl(el){
 const original=el.getAttribute('title')?.trim();
 const name=(el.getAttribute('aria-label')||el.innerText||el.textContent||el.getAttribute('placeholder')||'').trim().replace(/\s+/g,' ');
 const n=name.toLowerCase();
 if(original&&original!==name)return original;
 const rules=[
 [/^previous page|^next page/, 'Move one page in the textbook without changing your zoom.'],
 [/zoom out/,'Make the textbook smaller to see more of the page.'],
 [/zoom in/,'Magnify the textbook for easier reading.'],
 [/^fit page$|^\d+%$/,'Reset the textbook to its fitted page size.'],
 [/chapters & tools/,'Open the chapter list, search, and textbook navigation tools.'],
 [/pop out/,'Open the reader in a separate window while keeping this newspaper open.'],
 [/return.*tab/,'Bring the reader back into this newspaper tab.'],
 [/close tools|close results/,'Close the reader panel and return to the page.'],
 [/reload textbook/,'Retry loading the textbook without changing your course.'],
 [/choose another pdf/,'Select a PDF from your device to read.'],
 [/^search$/,'Search within the textbook or currently selected learning material.'],
 [/^reset filters|^clear filters/,'Return to the original set of filters.'],
 [/^review missed/,'Return to a question you answered incorrectly for another attempt.'],
 [/^previous lesson/,'Go back one lesson.'],
 [/^next lesson/,'Continue to the next lesson.'],
 [/^next algorithm/,'Move to another practice algorithm.'],
 [/^reveal.*answer|^show.*answer/,'Reveal the suggested answer after you have tried it yourself.'],
 [/^hide.*answer/,'Hide the answer so you can try recalling it again.'],
 [/^reveal.*(?:cue|hint)|^show.*hint|^memory cue/,'See a clue without submitting an answer.'],
 [/^hide.*(?:cue|hint)/,'Hide the clue and continue practicing independently.'],
 [/^practice recall/,'Recall the key ideas before looking at the explanations.'],
 [/^try the knowledge check|^check your understanding|^try a question/,'Open a short question to test your understanding.'],
 [/^practice again|^restart round/,'Start a fresh practice round.'],
 [/^finish round/,'Complete the current round and see your results.'],
 [/^next question|^next stop/,'Continue to the next item in the practice round.'],
 [/^review the story|^review route/,'Return to the memory cues before trying again.'],
 [/^start forward/,'Practice the route in forward station order.'],
 [/^start reverse/,'Practice the route in reverse station order.'],
 [/^practice the sequence/,'Start a practice round to recall the sequence.'],
 [/^add station note/,'Write a personal note for this station.'],
 [/^save note/,'Store your note for later review.'],
 [/^pause animation|^pause$/,'Pause the current animation or demonstration.'],
 [/^resume animation|^play$/,'Continue the animation or step-by-step demonstration.'],
 [/^measure$/,'Measure the qubit and inspect the resulting state.'],
 [/gate$/,'Apply this quantum gate to the current qubit and observe the change.'],
 [/^issue \$100 loan/,'Model a $100 bank loan and see its effect on the balance sheet.'],
 [/^repay \$100/,'Model repayment and observe the change in the balance sheet.'],
 [/^reset$/,'Return the current exercise or demonstration to its starting state.'],
 [/^previous$/,'Move back one step in the current activity.'],
 [/^next$/,'Advance one step in the current activity.'],
 [/^check$|^submit answer/,'Check your current response against the exercise.'],
 [/^(unstar|remove saved|remove from my desk)/,'Remove this item from your saved review list.'],
 [/^(star|save article|save paper|save to my desk|save activity|save algorithm)/,'Keep this item in your saved list so you can revisit it later.'],
 [/^show fewer/,'Collapse the additional items to restore the shorter view.'],
 [/^show more|^more research/,'Expand the list to see additional readings.']
 ];
 for(const [match,copy] of rules)if(match.test(n))return copy;
 if(el.tagName==='SUMMARY')return (el.parentElement?.open?'Collapse':'Expand')+' this section to '+(el.parentElement?.open?'return to the shorter view.':'read its details at your own pace.');
 if(el.matches('select'))return 'Choose an option to change the current learning view.';
 if(el.matches('input[type="range"]'))return 'Adjust this value and observe the result.';
 if(el.matches('input[type="number"]'))return 'Enter a numerical value for this exercise.';
 if(el.closest('.month-choices,.lab-quiz,.study-quiz,.quiz-options')||el.className?.toString().includes('answer-'))return 'Select this response to check your understanding.';
 if(el.getAttribute('aria-expanded')!==null)return (el.getAttribute('aria-expanded')==='true'?'Close':'Open')+' '+(name||'these details')+'.';
 if(el.getAttribute('aria-pressed')!==null||el.getAttribute('role')==='tab')return 'Select '+(name||'this option')+' in the current activity.';
 if(name)return 'Open or use '+name+' in the current learning activity.';
 return '';
}
export default function LearningHints({tab}){
 const [hint,setHint]=useState(null);
 useEffect(()=>{
  if(!LEARNING_TABS.has(tab))return;
  let target=null, timer=null, oldDescription=null;
  function clear(){clearTimeout(timer);timer=null;if(target){if(oldDescription===null)target.removeAttribute('aria-describedby');else target.setAttribute('aria-describedby',oldDescription)}target=null;oldDescription=null;setHint(null)}
  function find(ev){const path=ev.composedPath?.()||[];return path.find(n=>n instanceof Element&&n.matches(CONTROL))||ev.target?.closest?.(CONTROL)}
  function prepare(ev){if(ev.pointerType==='touch')return;const el=find(ev);if(!el||el.closest(EXCLUDE)||el.disabled)return;if(ev.type==='focusin'&&!el.matches(':focus-visible'))return;if(el===target)return;clear();const text=explainControl(el);if(!text)return;target=el;oldDescription=el.getAttribute('aria-describedby');timer=setTimeout(()=>{if(!el.isConnected)return clear();const r=el.getBoundingClientRect();const width=Math.min(300,window.innerWidth-24);const below=r.bottom+10;const above=below+110>window.innerHeight;setHint({text,left:Math.max(12,Math.min(r.left,window.innerWidth-width-12)),top:above?Math.max(8,r.top-9):below,above,width});el.setAttribute('aria-describedby',[oldDescription,'learning-control-hint'].filter(Boolean).join(' '))},ev.type==='focusin'?120:450)}
  function leave(ev){const el=find(ev);if(el&&el===target&&!(ev.relatedTarget instanceof Node&&el.contains(ev.relatedTarget)))clear()}
  function onKey(ev){if(ev.key==='Escape')clear()}
  document.addEventListener('pointerover',prepare,true);document.addEventListener('pointerout',leave,true);
  document.addEventListener('focusin',prepare,true);document.addEventListener('focusout',leave,true);
  document.addEventListener('click',clear,true);document.addEventListener('keydown',onKey,true);
  window.addEventListener('scroll',clear,true);window.addEventListener('resize',clear);
  return()=>{clear();document.removeEventListener('pointerover',prepare,true);document.removeEventListener('pointerout',leave,true);document.removeEventListener('focusin',prepare,true);document.removeEventListener('focusout',leave,true);document.removeEventListener('click',clear,true);document.removeEventListener('keydown',onKey,true);window.removeEventListener('scroll',clear,true);window.removeEventListener('resize',clear)}
 },[tab]);
 return hint?createPortal(<div id="learning-control-hint" role="tooltip" className="learning-control-hint" style={{left:hint.left,top:hint.top,width:hint.width,transform:hint.above?'translateY(-100%)':undefined}}>{hint.text}</div>,document.body):null
}
