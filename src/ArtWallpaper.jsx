import React,{useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {ART_BACKGROUNDS,DEFAULT_TI_BACKGROUND,DEFAULT_TI_MONET_ARTWORK,resolveWallpaper,artworkImageCandidates,savedWallpaperValue,wallpaperIndex} from './artBackgrounds.js';

const DEVICE_SELECTION='newspaper:ti:wallpaper';
const DEVICE_PICKS='newspaper:ti:art-picks';
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver'}).format(new Date());
const base=()=>new URL(import.meta.env.BASE_URL,document.baseURI).href;
function read(key,fallback){try{return localStorage.getItem(key)??fallback}catch{return fallback}}
function write(key,value){try{localStorage.setItem(key,value)}catch{}}

export function useWallpaper(saved){
 const [selection,setSelection]=useState(()=>read(DEVICE_SELECTION,read('ti-background',DEFAULT_TI_BACKGROUND)));
 const [picks,setPicks]=useState(()=>{
   try{const value=JSON.parse(read(DEVICE_PICKS,read('ti-art-picks','null')));return value?.day===today()&&value.picks&&typeof value.picks==='object'?value.picks:{}}catch{return {}}
 });
 const day=Math.floor(Date.parse(today()+'T00:00:00Z')/86400000);
 const current=resolveWallpaper(selection,saved,picks,day);
 const urls=current.art?artworkImageCandidates(current.art,base()):[];
 const urlKey=JSON.stringify(urls);
 const [loaded,setLoaded]=useState(null),[failed,setFailed]=useState(null);
 // Keep the previous successfully loaded image during a switch. A superseded request
 // must never replace a newer selection, even when the museum server is slow.
 useEffect(()=>{
   if(current.theme==='Original'){setLoaded(null);setFailed(null);return}
   let canceled=false;
   let image;
   const candidates=JSON.parse(urlKey);
   function attempt(index){
     if(canceled)return;
     if(index>=candidates.length){setFailed(current.key);return}
     image=new Image();
     image.referrerPolicy="no-referrer";
     image.onload=()=>{if(!canceled){setLoaded({key:current.key,url:candidates[index]});setFailed(null)}};
     image.onerror=()=>attempt(index+1);
     image.src=candidates[index];
   }
   setFailed(null);
   attempt(0);
   return()=>{canceled=true;if(image){image.onload=null;image.onerror=null}};
 },[current.key,current.theme,urlKey]);
 const choose=value=>{setSelection(value);write(DEVICE_SELECTION,value)};
 function slide(index){
   if(!ART_BACKGROUNDS[current.theme])return;
   const next={...picks,[current.theme]:wallpaperIndex(index,ART_BACKGROUNDS[current.theme].length)};
   setPicks(next);write(DEVICE_PICKS,JSON.stringify({day:today(),picks:next}));
 }
 function restore(){
   const next={...picks,[DEFAULT_TI_BACKGROUND]:DEFAULT_TI_MONET_ARTWORK};
   setPicks(next);write(DEVICE_PICKS,JSON.stringify({day:today(),picks:next}));choose(DEFAULT_TI_BACKGROUND);
 }
 const unavailable=failed===current.key;
 const fallback=unavailable&&!loaded?{key:'fallback',url:artworkImageCandidates(ART_BACKGROUNDS[DEFAULT_TI_BACKGROUND][DEFAULT_TI_MONET_ARTWORK],base())[0]}:null;
 const status=current.theme==='Original'?'':unavailable?'Artwork unavailable. Keeping the previous or default background.':loaded?.key!==current.key?'Loading artwork…':'';
 return {current,loaded:current.theme==='Original'?null:loaded??fallback,status,choose,slide,restore};
}

const themeOrder=['Original',DEFAULT_TI_BACKGROUND,'The New Yorker · Editorial','Van Gogh · Post-Impressionist'];
const artworkNotes={
 'Monet · Impressionist':['Floating lilies and reflections dissolve the horizon.','Repeated haystacks reveal changing sunlight and atmosphere.','A domestic garden becomes a study in vibrant color.','Wind, sea, and grass are captured in lively broken brushwork.','Mist softens the bridge into a study of atmospheric light.'],
 'Van Gogh · Post-Impressionist':['Golden reflections shimmer across the Rhône beneath a deep blue sky.','Rhythmic foliage and vivid complementary colors.','Short directional strokes animate the river.','Red and green intensify the unsettling atmosphere of an all-night café.','A restrained palette emphasizes the figures.'],
 'The New Yorker · Editorial':['Bold silhouettes and typography characterize early magazine illustration.','Flat colors and cropped figures reflect Japanese print influence.','Expressive gestures convey the social life of Paris.','Dynamic composition captures movement through economical linework.','Advertising becomes visual storytelling through striking silhouettes.']
};
const artistInfo={
 'Monet · Impressionist':'Claude Monet painted changing light and atmosphere, often revisiting the same subject at different times.',
 'Van Gogh · Post-Impressionist':'Vincent van Gogh used directional brushwork and expressive color to convey emotion.',
 'The New Yorker · Editorial':'These public-domain posters by Henri de Toulouse-Lautrec feature striking silhouettes, flat color, and visual storytelling.'
};
export function WallpaperChooser({wallpaper,saved}){
 const {current,choose,slide,status}=wallpaper;
 const count=ART_BACKGROUNDS[current.theme]?.length??0;
 const savedOptions=saved.filter(art=>art?.id&&art.title&&artworkImageCandidates(art,base()).length);
 return <>
   <div className="ti-wallpaper-heading">Background</div>
   {themeOrder.map(name=><label key={name}><input type="radio" name="ti-background" checked={current.theme===name} onChange={()=>choose(name)}/>{name}</label>)}
   <div className="ti-wallpaper-saved">
     <label htmlFor="ti-saved-wallpaper">Saved art</label>
     {savedOptions.length?<select id="ti-saved-wallpaper" value={current.theme==='Saved art'?current.key:''} onChange={event=>{if(event.target.value)choose(event.target.value)}}>
       <option value="" disabled>Choose an artwork</option>
       {savedOptions.map(art=><option key={art.id} value={savedWallpaperValue(art.id)}>{art.title} · {art.artist}</option>)}
     </select>:<small>Save artwork in the Art Gallery to use it as your wallpaper.</small>}
   </div>
   {current.art&&<div className="ti-wallpaper-selected">
     <strong>{current.art.title}</strong>
     {count>0&&<>
       <small>Artwork {current.index+1} of {count}</small>
       <div className="ti-wallpaper-controls"><button aria-label="Previous artwork" onClick={()=>slide(current.index-1)}>Previous</button><button aria-label="Next artwork" onClick={()=>slide(current.index+1)}>Next</button></div>
       <div className="ti-wallpaper-controls ti-wallpaper-pages">{Array.from({length:count},(_,index)=><button key={index} aria-label={'Artwork '+(index+1)} aria-pressed={index===current.index} onClick={()=>slide(index)}>{index+1}</button>)}</div>
     </>}
     {status&&<small role="status">{status}</small>}
     <details className="ti-wallpaper-about"><summary>About the artwork</summary><div>
       {current.art.artist&&<strong>{current.art.artist}</strong>}
       {artistInfo[current.theme]&&<p>{artistInfo[current.theme]}</p>}
       {(current.art.note||artworkNotes[current.theme]?.[current.index])&&<p>{current.art.note||artworkNotes[current.theme][current.index]}</p>}
       {current.art.source&&<a href={current.art.source} target="_blank" rel="noreferrer">View original artwork</a>}
     </div></details>
   </div>}
 </>;
}

export function WallpaperLayer({wallpaper}){
 const layer=wallpaper.loaded;
 if(!layer)return null;
 return createPortal(<div className="ti-art-background" data-artwork={layer.key} aria-hidden="true">
   <img key={layer.url} className="ti-art-layer" src={layer.url} alt="" referrerPolicy="no-referrer"/>
 </div>,document.body);
}
