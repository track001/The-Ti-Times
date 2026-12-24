import GoogleMark from './GoogleMark.jsx';
import React,{useEffect,useState,useRef} from 'react'
import {boardCall,helpUser,signInForWhiteboard} from './accountStorage.js'
import {gallerySnapshot,galleryDate,isGalleryImage,THUMB_PREFIX,PNG_PREFIX,MAX_PNG_LENGTH,MAX_THUMB_LENGTH} from './whiteboardGalleryLogic.js'
import './PaperWall.css'

export function PersonalNote({entry,refresh}){
 const [note,N]=useState(''),[status,S]=useState(''),[busy,B]=useState(true)
 useEffect(()=>{let live=true
 boardCall('personal',{entry}).then(r=>{if(live){N(r.note||'');B(false)}}).catch(()=>S('Could not read your note. Reopen this sketch to retry.'))
 return()=>{live=false}
 },[entry])
 async function save(action){
  if(action==='share'&&!confirm('Post a copy with this note to this paper’s gallery? Anyone signed in can see it. Your private copy stays here.'))return
  B(true)
  try{await boardCall(action,{entry,words:note});S(action==='share'?'Copy posted to the signed-in gallery.':'Private note saved.');if(action==='share')refresh()}
  catch{S('Could not confirm the change. Check the gallery and try again.')}
  finally{B(false)}
 }
 return <div className="paper-wall"><label>Private note<textarea maxLength={360} disabled={busy} value={note} onChange={e=>N(e.target.value)}/></label>
 <button disabled={busy} onClick={()=>save('annotate')}>Save private note</button> <button disabled={busy} onClick={()=>save('share')}>Post a copy with this note</button>
 <small role="status">{status}</small></div>
}

export default function PaperWall({canvasRef,visible,hasActiveStroke,version}){
 const [data,D]=useState({}),[view,V]=useState('shown'),[page,P]=useState(0),[status,S]=useState(''),[busy,B]=useState(false),[note,N]=useState(''),[edit,E]=useState(null),[full,F]=useState(null)
 const dialog=useRef(),seq=useRef(0),user=helpUser(),items=data.items||[]
 async function load(){
  const ticket=++seq.current
  try{
   const next=await boardCall('list',{words:view,page_start:page*12})
   if(ticket!==seq.current)return
   if(!Array.isArray(next?.items))throw Error()
   if(page&&!next.items.length){P(page-1);return}
   D(next)
  }catch{if(ticket===seq.current)S('Gallery unavailable. Refresh or sign back in.')}
 }
 useEffect(()=>{D({});E(null);S('');if(user)load();return()=>{seq.current++}},[view,page,version,!!user])
 useEffect(()=>{if(full)dialog.current?.showModal()},[full])
 async function act(action,item){
  if(busy)return
  if(action==='delete'&&!confirm('Are you sure you want to permanently delete this gallery post and its note? This cannot be undone.'))return
  if(action==='post'&&(!visible||hasActiveStroke()||!confirm('Post this drawing and note for anyone signed in to see? The paper owner can hide, archive, or delete the post.')))return
  S('');B(true)
  try{
   const args={entry:item?.id}
   if(action==='post'){
    const snap=gallerySnapshot(canvasRef.current)
    Object.assign(args,{picture:snap.image_png,thumb:snap.thumbnail,words:note})
   }
   if(action==='note')args.words=edit.note
   const response=await boardCall(action,args)
   if(action==='open'){
    if(!isGalleryImage(response?.image,PNG_PREFIX,MAX_PNG_LENGTH))throw Error()
    F({...item,image:response.image});return
   }
   if(!response?.ok)throw Error()
   if(action==='post'){N('');V('shown');P(0)}
   E(null);S(({delete:'Post deleted.',hidden:'Hidden from the gallery.',archived:'Post archived.',shown:'Post restored.',note:'Note saved.',post:'Drawing posted.'})[action])
   await load()
  }catch{S('Could not confirm this action. Refresh to check the gallery.')}
  finally{B(false)}
 }
 const credit=item=><footer>{item.artist_name==='Ti'&&data.avatar&&<img src={data.avatar} alt=""/>}<span>{item.artist_name}{item.own?' (you)':''}</span><time dateTime={item.created_at}>{galleryDate(item.created_at)}</time></footer>
 return <section className="wb-gallery paper-wall" aria-label="Signed-in gallery"><h3>Paper gallery</h3>
 <p>Anyone signed in can see posts here. Only the artist can edit a note. The date stays with the drawing.</p>
 {!user?<button onClick={signInForWhiteboard}><GoogleMark/>Sign in to view the gallery</button>:<>
 {visible&&<div className="wall-compose"><label>Artist’s note (optional)<textarea value={note} maxLength={360} onChange={e=>N(e.target.value)} placeholder="A few words about your sketch…"/></label><button disabled={busy} onClick={()=>act('post')}>Post to gallery</button></div>}
 <div className="wall-actions">{Object.entries({shown:'On display',mine:'My posts',...(data.host?{hidden:'Hidden',archived:'Archive'}:{})}).map(([key,label])=><button key={key} disabled={busy} aria-pressed={key===view} onClick={()=>{V(key);P(0)}}>{label}</button>)}<button disabled={busy} onClick={()=>{S('');load()}}>Refresh gallery</button></div>
 {status&&<p role="status">{status}</p>}
 {data.items&&!items.length&&<p>No drawings here yet.</p>}
 <div className="wb-gallery-grid">{items.slice(0,12).map(item=><article key={item.id}>
 <button className="wb-gallery-preview" aria-label={'Open sketch by '+item.artist_name} disabled={busy} onClick={()=>act('open',item)}>{isGalleryImage(item.thumbnail,THUMB_PREFIX,MAX_THUMB_LENGTH)&&<img src={item.thumbnail} alt="Sketch"/>}</button>
 {item.state!=='shown'&&<small>{item.state}</small>}
 {edit?.id===item.id?<><textarea aria-label="Artist note" maxLength={360} value={edit.note} onChange={e=>E({...edit,note:e.target.value})}/><button disabled={busy} onClick={()=>act('note',item)}>Save note</button><button onClick={()=>E(null)}>Cancel</button></>:<>{item.note&&<p>{item.note}</p>}{item.own&&<button onClick={()=>E(item)}>{item.note?'Edit note':'Add note'}</button>}</>}
 <div className="wall-actions">{data.host&&Object.entries({shown:'Restore',hidden:'Hide',archived:'Archive'}).map(([k,v])=>item.state!==k&&<button key={k} disabled={busy} onClick={()=>act(k,item)}>{v}</button>)}
 {(data.host||item.own)&&<button disabled={busy} onClick={()=>act('delete',item)}>Delete post</button>}</div>
 {credit(item)}</article>)}</div>
 {!!page&&<button onClick={()=>P(page-1)}>Newer posts</button>}{items.length>12&&<button onClick={()=>P(page+1)}>Older posts</button>}
 {full&&<dialog className="wb-gallery-dialog" ref={dialog} onClose={()=>F(null)}><div className="wb-gallery-detail"><button onClick={()=>dialog.current.close()}>Close</button><img src={full.image} alt="Gallery sketch"/><p>{full.note}</p>{credit(full)}</div></dialog>}
 </>}</section>
}