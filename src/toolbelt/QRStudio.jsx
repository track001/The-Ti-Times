import SavedInputs from '../SavedInputs.jsx'
import React,{useMemo,useRef,useState} from 'react';
import {QrCode,ImagePlus,Download,ShieldCheck} from 'lucide-react';
import {download} from './logic.js';
import {qrDesign,qrContrast} from './qrDesign.js';
import './qrStudio.css';
function loadImage(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Could not read this image.'));img.src=url})}
async function rasterLogo(file){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024)throw Error('Choose a PNG, JPG, or WebP image up to 5 MB.');
 const url=URL.createObjectURL(file);try{const img=await loadImage(url);const scale=Math.min(1,512/Math.max(img.naturalWidth,img.naturalHeight));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/png')}finally{URL.revokeObjectURL(url)}
}
export default function QRStudio(){
 const [text,T]=useState(''),[foreground,F]=useState('#17202f'),[background,B]=useState('#ffffff'),[logo,L]=useState(''),[logoName,N]=useState(''),[logoPercent,P]=useState(15),[size,S]=useState(1024),[name,Name]=useState('qr-code'),[busy,Busy]=useState(false),[message,M]=useState(''),[loadingLogo,Loading]=useState(false);const picker=useRef(null),revision=useRef(0);
 const result=useMemo(()=>{try{return {design:qrDesign(text,{foreground,background,logo,logoPercent}),error:''}}catch(e){return {design:null,error:e.message}}},[text,foreground,background,logo,logoPercent]);const design=result.design;
 const preview=design?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(design.svg):'';
 const fileName=ext=>(name.trim().replace(/[^\w-]+/g,'-').slice(0,64)||'qr-code')+'.'+ext;
 async function upload(file){if(!file)return;const id=++revision.current;M('');Loading(true);try{const data=await rasterLogo(file);if(id!==revision.current)return;L(data);N(file.name)}catch(e){if(id===revision.current)M(e.message)}finally{if(id===revision.current)Loading(false)}}
 function remove(){revision.current++;Loading(false);L('');N('');M('');if(picker.current)picker.current.value=''}
 function svg(){if(design)download(new Blob([design.svg],{type:'image/svg+xml'}),fileName('svg'))}
 async function png(){if(!design||busy)return;Busy(true);M('');try{const img=await loadImage(preview);const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d');ctx.fillStyle=background;ctx.fillRect(0,0,size,size);const actual=design.side*Math.floor(size/design.side),offset=Math.floor((size-actual)/2);ctx.imageSmoothingEnabled=false;ctx.drawImage(img,offset,offset,actual,actual);const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!blob)throw Error('Could not create PNG.');download(blob,fileName('png'))}catch(e){M(e.message)}finally{Busy(false)}}
 return <section className="tb-qr-studio" aria-label="QR code maker workspace">
  <div className="qr-studio-intro"><ShieldCheck size={20}/><div><strong>Free, static QR codes</strong><p className="tb-small">No subscriptions, redirects, tracking, or upload. The code works as long as its destination does.</p></div></div>
  <div className="qr-studio-layout"><div className="qr-studio-controls">
   <SavedInputs kind="qr" label="QR text and colors" title={name||text.slice(0,40)} value={text?{text,foreground,background,size,name}:null} restore={v=>{T(v.text);F(v.foreground);B(v.background);S(v.size);Name(v.name);L('');N('')}}/><label className="tb-field">Link or text<textarea rows={4} value={text} maxLength={1500} onChange={e=>T(e.target.value)} placeholder="https://example.com/scorecard"/></label>
   <small className="tb-small">{text.length} / 1500 characters</small>
   <div className="qr-studio-colors"><label className="tb-field">Code color<input type="color" value={foreground} onChange={e=>F(e.target.value)}/></label><label className="tb-field">Background<input type="color" value={background} onChange={e=>B(e.target.value)}/></label><button type="button" onClick={()=>{F('#17202f');B('#ffffff')}}>Reset colors</button></div>
   <p className="tb-small">Contrast: {qrContrast(foreground,background).toFixed(1)}:1 · dark on light required</p>
   <label className="tb-field"><span><ImagePlus size={16}/> Center icon (optional)</span><input ref={picker} type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>upload(e.target.files?.[0])}/></label>
   {loadingLogo&&<p role="status">Preparing icon…</p>}
   {logo&&<div className="qr-logo-setting"><img src={logo} alt="Uploaded center icon"/><div><p>{logoName}</p><label className="tb-field">Icon size: {logoPercent}%<input type="range" min="10" max="18" value={logoPercent} onChange={e=>P(+e.target.value)}/></label><button type="button" onClick={remove}>Remove icon</button></div></div>}
   <div className="tb-grid2"><label className="tb-field">PNG resolution<select value={size} onChange={e=>S(+e.target.value)}><option value={512}>512 × 512</option><option value={1024}>1024 × 1024</option><option value={2048}>2048 × 2048</option></select></label><label className="tb-field">File name<input value={name} onChange={e=>Name(e.target.value)} maxLength={64}/></label></div>
  </div><div className="qr-studio-preview"><div className="qr-preview-frame">{design?<img src={preview} alt="Live QR code preview"/>:<div className="qr-preview-empty"><QrCode size={56}/><p>{result.error?'Adjust the settings to preview':'Enter a link or text to preview'}</p></div>}</div><p className="tb-small">{design?'High error correction · four-module quiet border':'Preview updates as you type'}</p><div className="tb-actions"><button type="button" disabled={!design||busy||loadingLogo} onClick={png}><Download size={17}/> Download PNG</button><button type="button" disabled={!design||busy||loadingLogo} onClick={svg}>Download SVG</button></div><small className="tb-small">SVG is ideal for posters and printed scorecards. Scan the finished code with your phone before printing or distributing it.</small></div></div>
  {result.error&&<p className="qr-studio-error" role="alert">{result.error}</p>}{message&&<p className="qr-studio-error" role="alert">{message}</p>}
 </section>
}
