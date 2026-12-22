import {useLocalDownload} from './Common.jsx';
import React,{useState,useRef,useLayoutEffect} from 'react'
import {FileInput,Status,useTask,Actions} from './Common.jsx'
import {checkFile,download as saveLocal,stem} from './logic.js'
import {imageCanvas,canvasBlob} from './pdf.js'
import {render,layout,defaults,looks,recommend,hex,rgb} from './photoRender.js'
import './photoStudio.css'

const groups=['Looks','Light','Color','Skin','Color mix','Effects','Crop','Text & frame','Transparency','Export']
const pixels=(original,f,scale)=>{
 const {w,h}=layout(original,f)
 return [w,h].map(n=>Math.max(1,Math.round(n*scale/100))).join(' × ')
}
function Thumb({source,name}){
 const ref=useRef()
 useLayoutEffect(()=>{render(source,ref.current,{...defaults,filter:name,Strength:100},124)},[source,name])
 return <canvas aria-hidden="true" ref={ref}/>
}
export function ImageStudio(){
 const download=useLocalDownload(saveLocal);

 const [original,setOriginal]=useState(null),[name,setName]=useState('image'),[size,setSize]=useState('')
 const [format,F]=useState('image/png'),[quality,Q]=useState(.9),[scale,C]=useState(100)
 const [color,setColor]=useState('#ffffff'),[tolerance,T]=useState(45),[result,R]=useState('')
 const [tab,setTab]=useState('Looks'),[compare,show]=useState(false),[tip,suggest]=useState([])
 const [history,setHistory]=useState({back:[],fx:defaults,next:[]}),{back,fx,next}=history
 const canvas=useRef(),raw=useRef(),task=useTask(),session=useRef(null),[removed,count]=useState(0)
 function edit(delta,group=null){
   const merge=group&&group===session.current
   session.current=group
   show(false);R('')
   setHistory(h=>({fx:{...h.fx,...delta},back:merge?h.back:[...h.back.slice(-49),h.fx],next:[]}))
 }
 function undo(redo){
   session.current=null;show(false);R('')
   setHistory(redo?{fx:next[0],next:next.slice(1),back:[...back,fx]}:{fx:back.at(-1),back:back.slice(0,-1),next:[fx,...next]})
 }
 const load=files=>files.length&&task.run(async()=>{
   const file=checkFile(files[0])
   if(file.type.startsWith('video/')||/\.(mov|mp4|webm|avi|mkv|m4v)$/i.test(file.name))throw Error('Choose a still image. Video editing is unavailable.')
   let c
   try{c=await imageCanvas(file)}catch(e){if(e.name!=='InvalidStateError')throw e;throw Error('This browser cannot decode that image. Try a PNG, JPEG, or WebP copy.')}
   setOriginal(c);suggest(recommend(c));show(false);setTab('Looks');C(100);Q(.9);F('image/png');R('')
   session.current=null;setHistory({back:[],next:[],fx:defaults});T(45);setColor('#ffffff')
   setName(stem(file.name));setSize(Math.round(file.size/1024)+' KB · '+c.width+' × '+c.height)
 })
 useLayoutEffect(()=>{
   if(!original)return
   const id=requestAnimationFrame(()=>{
     const state=compare?defaults:fx
     count(render(original,canvas.current,state,900))
     if(['Skin','Color mix','Transparency'].includes(tab)){
       raw.current=document.createElement('canvas')
       render(original,raw.current,{...defaults,angle:state.angle,flipX:state.flipX,flipY:state.flipY,
         Straighten:state.Straighten,Zoom:state.Zoom,ratio:state.ratio,Horizontal:state.Horizontal,Vertical:state.Vertical},900)
     }else raw.current=null
   })
   return()=>cancelAnimationFrame(id)
 },[original,fx,compare,tab])
 function sample(e){
   if(!raw.current||compare)return
   const c=raw.current,r=canvas.current.getBoundingClientRect()
   const p=c.getContext('2d').getImageData(Math.max(0,Math.min(c.width-1,Math.floor((e.clientX-r.left)*c.width/r.width))),Math.max(0,Math.min(c.height-1,Math.floor((e.clientY-r.top)*c.height/r.height))),1,1).data
   if(!p[3])return
   if(tab==='Transparency')setColor(hex(p))
   else edit({[tab==='Skin'?'skin':'target']:hex(p)})
 }
 function slider(k,min=-100,max=100,label=k){
   return <div className="ps-slide" key={k}><label>{label} <output>{fx[k]}</output>
   <input type="range" aria-label={label} min={min} max={max} value={fx[k]} onChange={e=>edit({[k]:+e.target.value},k)} onPointerUp={()=>session.current=null} onBlur={()=>session.current=null}/></label>
   <button title={'Reset '+label} aria-label={'Reset '+label} disabled={fx[k]===defaults[k]} onClick={()=>edit({[k]:defaults[k]})}>Reset</button></div>
 }
 const swatch=(k,label)=><label className="ps-color">{label}<input type="color" value={fx[k]} onChange={e=>edit({[k]:e.target.value},k)}/></label>
 function save(){show(false);task.run(async()=>{
   const out=document.createElement('canvas');render(original,out,fx,Infinity,scale/100)
   if(format==='image/jpeg'){const g=out.getContext('2d');g.globalCompositeOperation='destination-over';g.fillStyle='#fff';g.fillRect(0,0,out.width,out.height)}
   const blob=await canvasBlob(out,format,quality)
   if(blob.type!==format)throw Error('This browser cannot export that format.')
   R('Saved '+Math.round(blob.size/1024)+' KB · '+out.width+' × '+out.height)
   download(blob,name+'.'+({'image/jpeg':'jpg','image/webp':'webp','image/png':'png'}[format]),format)
 })}
 return <div className="photo-studio">
 <FileInput label="Open image" accept="image/*" disabled={task.busy} onChange={load}/>
 <p className="tb-small">{size||'Browser-readable images up to 25 MB and 32 megapixels. Animated images open as a single frame.'} · Edited locally</p>
 <Status error={task.error}>{task.busy?'Processing locally…':task.message}</Status>
 {original&&<>
 <div className="ps-layout">
 <div className="ps-preview">
 <div className="ps-mat"><canvas ref={canvas} className="tb-image-preview" aria-label="Image preview" onClick={sample} style={{cursor:['Skin','Color mix','Transparency'].includes(tab)?'crosshair':'default'}}/></div>
 <Actions>
 <button disabled={!back.length} onClick={()=>undo(false)}>Undo</button>
 <button disabled={!next.length} onClick={()=>undo(true)}>Redo</button>
 <button aria-pressed={compare} onClick={()=>show(!compare)}>{compare?'Show edits':'Compare original'}</button>
 <button onClick={()=>{edit(defaults);C(100);F('image/png');Q(.9)}}>Restore original</button>
 </Actions>
 <small>{compare?'Viewing original · Download keeps your edits':fx.filter+' · '+pixels(original,fx,scale)+' px'}</small>
 </div>
 <div className="ps-panel">
 <div className="ps-tabs">{groups.map(g=><button key={g} aria-pressed={tab===g} onClick={()=>{session.current=null;setTab(g);show(false)}}>{g}</button>)}</div>
 {tab==='Looks'&&<>
 <p><strong>Suggested · {tip[0]}</strong><br/>{tip[1]}</p>
 <div className="ps-looks">{[...new Set([tip[0],...Object.keys(looks)])].map(k=><button key={k} aria-pressed={fx.filter===k} onClick={()=>edit({filter:k})}><Thumb source={original} name={k}/>{k}</button>)}</div>
 {slider('Strength',0,100,'Filter strength')}</>}
 {tab==='Light'&&['Exposure','Brightness','Contrast','Highlights','Shadows','Whites','Blacks'].map(k=>slider(k))}
 {tab==='Color'&&<>
 {['Warmth','Tint','Vibrance','Saturation'].map(k=>slider(k))}{slider('Hue',-180,180)}
 {swatch('wash','Color wash')}{slider('Wash',0,100)}
 {swatch('shadowColor','Shadows')}{slider('Shadow tint',0,100)}
 {swatch('highlightColor','Highlights')}{slider('Highlight tint',0,100)}</>}
 {tab==='Skin'&&<>
 <p>Tap a midtone on the cheek, then adjust warmth or move from green toward rose. Similar colors anywhere in the photo will change.</p>
 {swatch('skin','Skin sample')}{slider('Skin warmth')}{slider('Skin tint')}{slider('Skin lightness')}{slider('Range',1,100,'Skin color range')}</>}
 {tab==='Color mix'&&<>
 <p>Tap the preview to isolate a color family. Narrow the range to protect nearby colors.</p>
 {swatch('target','Sample color')}{slider('Shift',-180,180,'Hue shift')}{slider('Chroma',-100,100,'Color saturation')}{slider('Lightness')}{slider('Spread',1,100,'Color range')}</>}
 {tab==='Effects'&&<>{slider('Clarity')}{['Sharpness','Fade','Grain','Vignette','Blur'].map(k=>slider(k,0,100))}</>}
 {tab==='Crop'&&<>
 <Actions><button onClick={()=>edit({angle:(fx.angle+90)%360})}>Rotate 90°</button>
 <button aria-pressed={fx.flipX} onClick={()=>edit({flipX:!fx.flipX})}>Flip horizontal</button>
 <button aria-pressed={fx.flipY} onClick={()=>edit({flipY:!fx.flipY})}>Flip vertical</button></Actions>
 <div className="ps-tabs">{['Original','Custom','1:1','4:5','3:2','2:3','4:3','3:4','16:9','9:16'].map(k=><button key={k} aria-pressed={fx.ratio===k} onClick={()=>edit({ratio:k,Zoom:100})}>{k}</button>)}</div>
 {fx.ratio==='Custom'&&<>{slider('Width',1,100,'Crop width %')}{slider('Height',1,100,'Crop height %')}</>}
 {slider('Straighten',-45,45)}{slider('Zoom',100,500)}{slider('Horizontal',0,100,'Crop left to right')}{slider('Vertical',0,100,'Crop top to bottom')}</>}
 {tab==='Text & frame'&&<>
 <label className="tb-field">Caption<input maxLength={160} value={fx.caption} onChange={e=>edit({caption:e.target.value},'caption')}/></label>
 <label className="tb-field">Typeface<select value={fx.font} onChange={e=>edit({font:e.target.value})}>{['Georgia','sans-serif','monospace','cursive'].map(k=><option key={k}>{k}</option>)}</select></label>
 {swatch('ink','Text color')}<label><input type="checkbox" checked={fx.shadow} onChange={()=>edit({shadow:!fx.shadow})}/> Soft shadow</label>
 {slider('Size',1,35)}{slider('X',0,100,'Text horizontal')}{slider('Y',0,100,'Text vertical')}{swatch('border','Frame color')}{slider('Border',0,20,'Frame width')}</>}
 {tab==='Transparency'&&<>
 {slider('Opacity',0,100)}<strong>Transparent background maker</strong>
 <p>Tap a solid area to sample it. This removes matching colors throughout the photo.</p>
 <label className="ps-color">Background color<input type="color" value={color} onChange={e=>setColor(e.target.value)}/></label>
 <label>Color tolerance · {tolerance}<input type="range" min="0" max="180" value={tolerance} onChange={e=>T(+e.target.value)}/></label>
 <button onClick={()=>{edit({holes:[...fx.holes,[...rgb(color),tolerance]]});F('image/png')}}>Remove sampled color</button>
 <p>{removed.toLocaleString()} preview pixels made transparent.</p></>}
 {tab==='Export'&&<>
 <label className="tb-field">Output format<select value={format} onChange={e=>F(e.target.value)}><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option></select></label>
 <label>Resize {scale}%<input type="range" min="10" max="100" value={scale} onChange={e=>C(+e.target.value)}/></label>
 {format!=='image/png'&&<label>Compression quality {Math.round(quality*100)}%<input type="range" min=".1" max="1" step=".05" value={quality} onChange={e=>Q(+e.target.value)}/></label>}
 {format==='image/jpeg'&&<p>JPEG flattens transparency onto white.</p>}</>}
 <div className="ps-save"><button onClick={()=>setTab('Export')}>{format.slice(6).toUpperCase()} · {scale}%</button><button disabled={task.busy} onClick={save}>Download image</button></div>
 <Status>{result}</Status>
 </div></div></>}</div>
}