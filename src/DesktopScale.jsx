import React,{useState} from 'react';
export const SCALE_KEY='newspaper:ti:desktop-scale';
export const SCALE_OPTIONS=['80','85','90','100'];
export function readDesktopScale(){
 try{const value=localStorage.getItem(SCALE_KEY);return SCALE_OPTIONS.includes(value)?value:'85'}catch{return '85'}
}
export function initializeDesktopScale(value=readDesktopScale()){
 const scale=SCALE_OPTIONS.includes(value)?value:'85';
 document.documentElement.dataset.tiDesktopScale=scale;
 return scale;
}
export function DesktopScale(){
 const [value,setValue]=useState(readDesktopScale);
 function choose(event){
  const next=initializeDesktopScale(event.target.value);
  setValue(next);try{localStorage.setItem(SCALE_KEY,next)}catch{}
 }
 return <div className="ti-desktop-scale"><label htmlFor="ti-desktop-scale">Desktop reading density</label><select id="ti-desktop-scale" value={value} onChange={choose}>{SCALE_OPTIONS.map(scale=><option key={scale} value={scale}>{scale}%{scale==='85'?' (default)':''}</option>)}</select><small>Saved on this browser. Adjusts reading text and spacing; controls and mobile stay at their normal size.</small></div>
}

