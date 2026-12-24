import GoogleMark from './GoogleMark.jsx';
import PaperWall,{PersonalNote} from './PaperWall.jsx'
import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import {subscribeAccount,getAccountSnapshot,signInForWhiteboard,listWhiteboardGallery,saveWhiteboardDrawing,loadWhiteboardDrawing,deleteWhiteboardDrawing} from './accountStorage.js';
import {gallerySnapshot,galleryDate,galleryPage,appendGalleryPage,GALLERY_PAGE_SIZE,PNG_PREFIX,THUMB_PREFIX,MAX_PNG_LENGTH,MAX_THUMB_LENGTH,isGalleryImage} from './whiteboardGalleryLogic.js';
import {drawingFileName} from './whiteboardLogic.js';

export default function WhiteboardGallery({canvasRef,visible,hasActiveStroke,guestAvailable,onRestoreGuest,actionTarget,feedbackTarget}){
 const [version,refresh]=useState(0)
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot),owner=auth.user?.id;
 const [items,setItems]=useState([]),[more,setMore]=useState(false),[offset,setOffset]=useState(0),[loading,setLoading]=useState(false),[ready,setReady]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[selected,setSelected]=useState(null);
 const [saveFeedback,setSaveFeedback]=useState(null);
 const alive=useRef(false),readId=useRef(0),dialog=useRef(null),opening=useRef(null);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;readId.current++}},[]);
 const reload=async(start=0)=>{
  if(!owner)return;
  const ticket=++readId.current;setLoading(true);setError('');
  try{
   const rows=await listWhiteboardGallery(owner,start,GALLERY_PAGE_SIZE+1);
   if(!alive.current||ticket!==readId.current)return;
   const page=galleryPage(rows);
   setItems(old=>start?appendGalleryPage(old,page.items):page.items);setOffset(start+page.items.length);setMore(page.hasMore);setReady(true);
  }catch{if(alive.current&&ticket===readId.current)setError('Could not load your gallery. Try again.')}
  finally{if(alive.current&&ticket===readId.current)setLoading(false)}
 };
 useEffect(()=>{setItems([]);setSelected(null);setOffset(0);setReady(false);setMore(false);setStatus('');setError('');setSaveFeedback(null);if(owner)reload();return()=>{readId.current++}},[owner]);
 const save=async()=>{
  if(!owner||!visible||busy||loading||hasActiveStroke())return;
  setBusy(true);setStatus('');setError('');setSaveFeedback({text:'Saving drawing…',error:false});
  try{
   const data=gallerySnapshot(canvasRef.current);
   await saveWhiteboardDrawing(owner,data);
   if(!alive.current)return;
   setSaveFeedback({text:'Drawing saved to your account.',error:false});await reload();
  }catch{if(alive.current)setSaveFeedback({text:'Could not save this drawing. Your draft is still here. Try again or download a PNG.',error:true})}
  finally{if(alive.current)setBusy(false)}
 };
 const open=async(item)=>{
  if(busy||loading)return;
  setBusy(true);setStatus('');setError('');opening.current=document.activeElement;
  try{
   const row=await loadWhiteboardDrawing(owner,item.id);
   if(!alive.current)return;
   if(!row||!isGalleryImage(row.image_png,PNG_PREFIX,MAX_PNG_LENGTH))throw Error('Image unavailable');
   setSelected(row);
  }catch{if(alive.current)setError('Could not open this drawing. Refresh the gallery and try again.')}
  finally{if(alive.current)setBusy(false)}
 };
 useEffect(()=>{if(selected&&dialog.current&&!dialog.current.open)dialog.current.showModal()},[selected]);
 const close=()=>{setSelected(null);opening.current?.focus?.()};
 const remove=async item=>{
  if(busy||!confirm('Permanently delete the drawing saved '+galleryDate(item.created_at)+'?'))return;
  setBusy(true);setStatus('');setError('');
  try{
   await deleteWhiteboardDrawing(owner,item.id);
   if(!alive.current)return;
   setStatus('Drawing deleted.');await reload();
  }catch{if(alive.current)setError('Could not delete the drawing. Try again.')}
  finally{if(alive.current)setBusy(false)}
 };
 const copySaved=async()=>{
  try{
   if(!window.isSecureContext||!navigator.clipboard?.write||typeof ClipboardItem==='undefined')throw Error();
   const blob=fetch(selected.image_png).then(r=>r.blob());
   await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);setStatus('Image copied. Paste it into a message or email.');
  }catch{setStatus('Clipboard unavailable. Download the PNG instead.')}
 };
 const galleryAction=<button type="button" className="wb-save wb-gallery-save" title={owner?'Save this drawing to your private gallery':'Sign in with Google to save drawings to your private gallery'} disabled={!!owner&&(!visible||busy||loading)} onClick={owner?save:signInForWhiteboard}>{!owner&&<GoogleMark/>}{owner&&busy&&saveFeedback?.text==='Saving drawing…'?'Saving…':'Save to gallery'}</button>;
 const feedback=<>
  {saveFeedback&&<p className={saveFeedback.error?'wb-gallery-error':'wb-status'} role={saveFeedback.error?'alert':'status'}>{saveFeedback.text}</p>}
  {owner&&guestAvailable&&<div className="wb-draft-restore"><small>A sketch from before sign-in is available on this device.</small><button type="button" onClick={onRestoreGuest}>Restore guest sketch</button></div>}
 </>;
 return <>
  {actionTarget&&createPortal(galleryAction,actionTarget)}
  {feedbackTarget&&createPortal(feedback,feedbackTarget)}
  <section className="wb-gallery" aria-label="My sketch gallery">
  <div className="wb-gallery-head"><div><h3>My sketch gallery</h3><p>{owner?'Private. Open a sketch to add a note or post a copy.':'Sign in using Save to gallery above to keep your drawings in a private gallery.'}</p></div></div>
  {status&&<p className="wb-status" role="status">{status}</p>}
  {error&&<p className="wb-gallery-error" role="alert">{error} {owner&&<button type="button" disabled={loading||busy} onClick={()=>reload()}>Refresh gallery</button>}</p>}
  {owner&&loading&&!ready&&<p className="wb-gallery-empty" role="status">Loading gallery…</p>}
  {owner&&ready&&!items.length&&!loading&&<p className="wb-gallery-empty">Nothing saved yet. Draw something above and select Save to gallery.</p>}
  {owner&&items.length>0&&<div className="wb-gallery-grid">{items.map(item=><article key={item.id} className="wb-gallery-card">
   <button type="button" className="wb-gallery-preview" disabled={busy||loading} onClick={()=>open(item)} aria-label={'View drawing saved '+galleryDate(item.created_at)}>
    {isGalleryImage(item.thumbnail,THUMB_PREFIX,MAX_THUMB_LENGTH)?<img loading="lazy" src={item.thumbnail} alt="Saved drawing"/>:<span>Preview unavailable</span>}
   </button>
   <div className="wb-gallery-card-meta"><time dateTime={item.created_at}>{galleryDate(item.created_at)}</time><button type="button" aria-label={'Delete drawing saved '+galleryDate(item.created_at)} disabled={busy||loading} onClick={()=>remove(item)}>Delete</button></div>
  </article>)}</div>}
  {owner&&more&&<button className="wb-more" type="button" disabled={loading||busy} onClick={()=>reload(offset)}>{loading?'Loading…':'Load older drawings'}</button>}
  {selected&&<dialog ref={dialog} className="wb-gallery-dialog" onClose={close} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}><div className="wb-gallery-detail">
   <div className="wb-gallery-head"><h3>{galleryDate(selected.created_at)}</h3><button type="button" aria-label="Close drawing" onClick={()=>dialog.current.close()}>Close</button></div>
   <img src={selected.image_png} alt="Saved drawing at full resolution"/>
   <PersonalNote entry={selected.id} refresh={()=>refresh(v=>v+1)}/>
   <div className="wb-gallery-detail-actions"><button type="button" onClick={copySaved}>Copy image</button><a className="wb-download" href={selected.image_png} download={drawingFileName(new Date(selected.created_at))}>Download PNG</a></div>
   {status&&<p role="status" className="wb-status">{status}</p>}
  </div></dialog>}
 </section>
 <PaperWall {...{canvasRef,visible,hasActiveStroke,version}}/></>;
}
