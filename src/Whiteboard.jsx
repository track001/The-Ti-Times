import React,{useRef,useState,useLayoutEffect} from 'react';
import {BOARD_WIDTH,BOARD_HEIGHT,DEFAULT_COLOR,brushWidth,canvasPoint,makeStroke,emptyDrawing,normalizeDrawing,commitDrawing,undoDrawing,redoDrawing,visibleStrokes,drawDot,drawSegment,renderDrawing,drawingFileName} from './whiteboardLogic.js';
import './whiteboard.css';
import WhiteboardGallery from './WhiteboardGallery.jsx';

const PALETTE=[
 ['Ink','#202735'],['Red','#cf3549'],['Orange','#e18a38'],['Yellow','#e9c34a'],['Green','#42966c'],['Blue','#417fd0'],['Purple','#8655ba'],['Rose','#d681a9'],['White','#ffffff']
];
function loadDraft(key){
 try{
  const raw=localStorage.getItem(key);return {doc:raw?normalizeDrawing(JSON.parse(raw)):emptyDrawing(),error:false};
 }catch{return {doc:emptyDrawing(),error:true}}
}
function pngBlob(canvas){
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG conversion failed')),'image/png'));
}
function saveDraft(key,doc){
 try{localStorage.setItem(key,JSON.stringify(doc));return true}catch{return false}
}
export default function Whiteboard({storageKey='newspaper-whiteboard',accent='#e8bc69'}){
 const [initial]=useState(()=>loadDraft(storageKey));
 const [history,setHistory]=useState(initial.doc),historyRef=useRef(initial.doc),canvasRef=useRef(null),active=useRef(null);
 const [galleryActionTarget,setGalleryActionTarget]=useState(null),[galleryFeedbackTarget,setGalleryFeedbackTarget]=useState(null);
 const [tool,setTool]=useState('pen'),[color,setColor]=useState(DEFAULT_COLOR),[size,setSize]=useState(8);
 const [status,setStatus]=useState(''),[storageError,setStorageError]=useState(initial.error),[busy,setBusy]=useState(false);
 const visible=visibleStrokes(history).length>0;
 const guestKey=storageKey.replace(/:[^:]+$/,':guest'),signedIn=storageKey!==guestKey;
 const [guestDraft]=useState(()=>signedIn?loadDraft(guestKey).doc:null);
 const guestAvailable=!!guestDraft&&visibleStrokes(guestDraft).length>0;

 useLayoutEffect(()=>{const ctx=canvasRef.current?.getContext('2d');if(ctx)renderDrawing(ctx,history)},[history]);
 const apply=next=>{
  if(next===historyRef.current)return;
  historyRef.current=next;setHistory(next);
  setStorageError(!saveDraft(storageKey,next));setStatus('');
 };
 function restoreGuest(){
  if(!guestDraft||active.current)return;
  if(visible&&!confirm('Replace the current canvas with the guest sketch? Saved gallery drawings are unaffected.'))return;
  apply(guestDraft);
  setStatus('Guest sketch restored. Save it to the gallery to keep it in your account.');
 }
 function begin(event){
  if(active.current||event.button!==0||event.isPrimary===false)return;
  const canvas=canvasRef.current,ctx=canvas?.getContext('2d');if(!ctx)return;
  const point=canvasPoint(event.clientX,event.clientY,canvas.getBoundingClientRect());if(!point)return;
  event.preventDefault();
  canvas.focus({preventScroll:true});
  try{canvas.setPointerCapture(event.pointerId)}catch{}
  const stroke=makeStroke(color,size,tool==='eraser');stroke.points.push(point);
  active.current={pointer:event.pointerId,stroke};drawDot(ctx,stroke,point);
 }
 function move(event){
  const drawing=active.current;if(!drawing||drawing.pointer!==event.pointerId)return;
  const canvas=canvasRef.current,ctx=canvas?.getContext('2d');if(!ctx)return;
  event.preventDefault();
  const rect=canvas.getBoundingClientRect(),coalesced=event.nativeEvent?.getCoalescedEvents?.()||[],samples=coalesced.length?coalesced:[event];
  for(const sample of samples){
   const point=canvasPoint(sample.clientX,sample.clientY,rect);if(!point)continue;
   const prev=drawing.stroke.points.at(-1);
   if(Math.hypot(point[0]-prev[0],point[1]-prev[1])<.65)continue;
   drawSegment(ctx,drawing.stroke,prev,point);drawing.stroke.points.push(point);
  }
 }
 function finish(event){
  const drawing=active.current;if(!drawing||drawing.pointer!==event.pointerId)return;
  if(event.type==='pointerup')move(event);
  active.current=null;
  try{if(canvasRef.current?.hasPointerCapture(event.pointerId))canvasRef.current.releasePointerCapture(event.pointerId)}catch{}
  apply(commitDrawing(historyRef.current,drawing.stroke));
 }
 const undo=()=>{if(!active.current)apply(undoDrawing(historyRef.current))};
 const redo=()=>{if(!active.current)apply(redoDrawing(historyRef.current))};
 const clear=()=>{if(!active.current&&visibleStrokes(historyRef.current).length)apply(commitDrawing(historyRef.current,{type:'clear'}))};
 function keydown(event){
  if(!(event.ctrlKey||event.metaKey)||event.altKey)return;
  const key=event.key.toLowerCase();
  if(key==='z'||key==='y'){event.preventDefault();if(key==='y'||event.shiftKey)redo();else undo()}
 }
 async function download(){
  if(!canvasRef.current||busy)return;
  setBusy(true);setStatus('');
  try{const blob=await pngBlob(canvasRef.current),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=drawingFileName();document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);setStatus('PNG download started.')}
  catch{setStatus('Could not export the image. Try again.')}
  finally{setBusy(false)}
 }
 async function copyImage(){
  if(!canvasRef.current||busy)return;
  if(!window.isSecureContext||!navigator.clipboard?.write||typeof ClipboardItem==='undefined'){setStatus('This browser does not support copying images. Use Download PNG instead.');return}
  setBusy(true);setStatus('');
  try{
   // Start the clipboard write inside the click gesture. PNG encoding can finish asynchronously.
   await navigator.clipboard.write([new ClipboardItem({'image/png':pngBlob(canvasRef.current)})]);
   setStatus('Image copied. Paste it into a message or email.');
  }catch{setStatus('Could not copy the image. Check browser clipboard permissions or use Download PNG.')}
  finally{setBusy(false)}
 }
 return <section className="panel wb-panel" aria-label="Whiteboard" style={{'--wb-accent':accent}} onKeyDown={keydown}>
  <div className="wb-header"><div><h2>Whiteboard</h2><p>Draw, doodle, or sketch an idea to share.</p></div><div className="wb-share"><div className="wb-gallery-action-slot" ref={setGalleryActionTarget}/><button type="button" disabled={busy||!visible} onClick={copyImage}>Copy image</button><button type="button" disabled={busy||!visible} onClick={download}>Download PNG</button></div></div>
  <div className="wb-gallery-feedback" ref={setGalleryFeedbackTarget}/>
  {status&&<p className="wb-status" role="status">{status}</p>}
  <div className="wb-toolbar" aria-label="Drawing tools">
   <div className="wb-tools"><button type="button" aria-pressed={tool==='pen'} onClick={()=>setTool('pen')}>Brush</button><button type="button" aria-pressed={tool==='eraser'} onClick={()=>setTool('eraser')}>Eraser</button></div>
   <div className="wb-palette" role="group" aria-label="Brush color">{PALETTE.map(([name,value])=><button type="button" key={value} className="wb-swatch" style={{'--swatch':value}} aria-label={name+' brush'} title={name} aria-pressed={tool==='pen'&&color===value} onClick={()=>{setColor(value);setTool('pen')}}/>)}<label className="wb-custom" title="Custom color"><span>Custom</span><input aria-label="Custom brush color" type="color" value={color} onChange={event=>{setColor(event.target.value);setTool('pen')}}/></label></div>
   <label className="wb-size"><span>Size <b>{size}</b> px</span><input aria-label="Brush size" type="range" min="1" max="48" value={size} onChange={event=>setSize(brushWidth(event.target.value))}/><span aria-hidden="true" className="wb-size-preview"><i style={{width:Math.max(2,Math.min(23,size/2)),height:Math.max(2,Math.min(23,size/2)),background:tool==='eraser'?'#fff':color}}/></span></label>
   <div className="wb-history"><button type="button" disabled={!history.past.length} onClick={undo}>Undo</button><button type="button" disabled={!history.future.length} onClick={redo}>Redo</button><button type="button" disabled={!visible} onClick={clear}>Clear</button></div>
  </div>
  <div className="wb-canvas-wrap"><canvas ref={canvasRef} width={BOARD_WIDTH} height={BOARD_HEIGHT} className="wb-canvas" tabIndex={0} aria-label="Drawing canvas. Draw with your mouse, touch, or stylus." onPointerDown={begin} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}>Your browser does not support canvas drawing.</canvas></div>
  <div className="wb-footer"><small>{storageError?'Draft storage unavailable. Save a PNG before leaving.':'Your current draft stays on this device. Save finished sketches to your gallery above.'}</small><small>Ctrl/Cmd+Z to undo · Ctrl/Cmd+Shift+Z to redo</small></div>
  <WhiteboardGallery canvasRef={canvasRef} visible={visible} hasActiveStroke={()=>!!active.current} guestAvailable={guestAvailable} onRestoreGuest={restoreGuest} actionTarget={galleryActionTarget} feedbackTarget={galleryFeedbackTarget}/>
 </section>
}
