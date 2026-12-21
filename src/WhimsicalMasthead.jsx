import React, {useEffect,useRef,useState} from 'react';
import './whimsicalMasthead.css';

const sheepPreference='ti-visual-sheep';
export function initialSheepEnabled(){
 try{return localStorage.getItem(sheepPreference)!=='off'}catch{return true}
}
export function persistSheepEnabled(enabled){
 try{localStorage.setItem(sheepPreference,enabled?'on':'off')}catch{}
}

// A slender, original storybook lantern inspired by the woodland lamppost.
export function StorybookLamp(){
 return <span className="ti-storybook-lamp" aria-hidden="true">
  <span className="ti-lamp-halo"/>
  <span className="ti-lamp-finial"/>
  <span className="ti-lamp-roof"/>
  <span className="ti-lamp-glass"><i/></span>
  <span className="ti-lamp-collar"/>
  <span className="ti-lamp-post"/>
  <span className="ti-lamp-base"/>
 </span>;
}

// Independent, short walks with long pauses. Zones keep the little flock spread out.
const pastures=[{start:.16,min:.015,max:.32,depth:4},{start:.50,min:.34,max:.66,depth:9},{start:.79,min:.68,max:.985,depth:5}];
const between=(min,max)=>min+Math.random()*(max-min);
function Sheep({variant,trackRef,winter}){
 const pasture=pastures[variant];
 const initial={x:pasture.start,depth:pasture.depth,face:variant===1?-1:1,phase:'grazing',duration:0};
 const [pose,setPose]=useState(initial);
 useEffect(()=>{
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer,disposed=false,current={...initial};
  function update(next){current={...current,...next};if(!disposed)setPose(current)}
  function later(fn,ms){clearTimeout(timer);if(!disposed&&!motion.matches)timer=setTimeout(fn,ms)}
  function rest(){
   update({phase:Math.random()<.86?'grazing':'resting'});
   later(wander,between(2400,6900));
  }
  function wander(){
   // Move a few steps, not across the entire newspaper; change depth as well as direction.
   const sign=current.x<pasture.min+.07?1:current.x>pasture.max-.07?-1:Math.random()<.5?-1:1;
   const x=Math.max(pasture.min,Math.min(pasture.max,current.x+sign*between(.045,.13)));
   const depth=between(3,13);
   const width=trackRef.current?.clientWidth||600;
   const distance=Math.hypot((x-current.x)*Math.max(1,width-34),depth-current.depth);
   const duration=Math.max(1100,distance/between(11,18)*1000);
   update({x,depth,face:sign,phase:'walking',duration});
   later(rest,duration);
  }
  function applyMotionPreference(){
   clearTimeout(timer);
   if(motion.matches){update({...initial,phase:'resting'});return}
   update({...initial});later(wander,900+variant*1100+between(0,1400));
  }
  applyMotionPreference();motion.addEventListener('change',applyMotionPreference);
  return()=>{disposed=true;clearTimeout(timer);motion.removeEventListener('change',applyMotionPreference)};
 },[variant,trackRef]);
 return <span className={'ti-sheep-wander ti-sheep-'+variant+' is-'+pose.phase} style={{left:`calc(${pose.x*100}% - ${pose.x*34}px)`,bottom:pose.depth,'--walk-duration':pose.duration+'ms','--face-direction':pose.face}}>
  <span className="ti-sheep-shadow"/>
  <span className="ti-sheep">
   <span className="ti-sheep-leg ti-sheep-leg-a"/>
   <span className="ti-sheep-leg ti-sheep-leg-b"/>
   <span className="ti-sheep-leg ti-sheep-leg-c"/>
   <span className="ti-sheep-leg ti-sheep-leg-d"/>
   <span className="ti-sheep-wool"><i/>{winter&&<span className="ti-sheep-sweater"/>}</span>
   <span className="ti-sheep-tail"/>
   <span className="ti-sheep-head"><span className="ti-sheep-face"><i/></span><span className="ti-sheep-ear"/></span>
  </span>
 </span>;
}

// Small, freestanding colonial hand lanterns sit in the pasture, behind the flock.
function PastureLantern({index}){
 return <span className="ti-pasture-lantern" style={{left:[9,39,71,93][index]+'%',bottom:[12,18,14,17][index],'--lantern-delay':(-index*.8)+'s'}}>
  <span className="ti-pasture-lantern-glow"/>
  <span className="ti-pasture-lantern-handle"/>
  <span className="ti-pasture-lantern-roof"/>
  <span className="ti-pasture-lantern-glass"/>
  <span className="ti-pasture-lantern-base"/>
 </span>;
}

export function pastureDecor(effects=[]){
 if(effects.includes('Snowfall'))return 'winter';
 if(effects.includes('Shooting stars')||effects.includes('Twinkling stars'))return 'lanterns';
 return 'plain';
}

export function SheepProcession({effects=[]}){
 const [phase,setPhase]=useState(0),[treat,setTreat]=useState(false);
 useEffect(()=>{const motion=window.matchMedia('(prefers-reduced-motion: reduce)');if(motion.matches)return;const timer=setInterval(()=>setPhase(p=>(p+1)%4),8500);return()=>clearInterval(timer)},[]);
 useEffect(()=>{if(!treat)return;const timer=setTimeout(()=>setTreat(false),4500);return()=>clearTimeout(timer)},[treat]);
 const poses=['handPuppies.png','parkviewPuppies.png','heartPuppies.png','handPuppies.png'];
 return <div className="ti-puppy-meadow" data-pasture={pastureDecor(effects)}>
  <div className="meadow-stars" aria-hidden="true">{Array.from({length:38},(_,i)=><i key={i} style={{left:((i*29+3)%98)+'%',top:((i*13+7)%62)+'%','--twinkle':(-i*.29)+'s'}}/>)}</div>
  <span className="meadow-moon" aria-hidden="true"/><span className="meadow-hill meadow-hill-back" aria-hidden="true"/><span className="meadow-hill meadow-hill-front" aria-hidden="true"/>
  <div className="meadow-tree" aria-hidden="true"><i/><i/><i/><b/></div>
  <span className="meadow-puppies" data-pose={treat?'treat':phase} aria-label={treat?'Two happy Maltese puppies receiving a treat':phase===2?'Two Maltese puppies cuddling':phase===3?'Two Maltese puppies sharing a quiet moment under the tree':'Two Maltese puppies wandering together'}>
    <img src={import.meta.env.BASE_URL+'meadow/'+(treat?'heartPuppies.png':poses[phase])} alt="Two little Maltese puppies from Bubby’s Wayback Machine"/>
    {treat&&<span className="meadow-treat-apple" aria-hidden="true"/>}
  </span>
  <div className="meadow-tools"><button type="button" onClick={()=>setTreat(true)} disabled={treat}>{treat?'Enjoying a treat':'Give a treat'}</button></div>
 </div>;
}

export function Snowfall(){
 return <div className="ti-snowfall" aria-hidden="true">
  {Array.from({length:36},(_,i)=><i key={i} style={{left:((i*37+11)%99)+'%','--flake-size':(i%9===0?3:i%3===0?2:1.4)+'px','--fall-time':(17+i%9*2.7)+'s','--fall-delay':(-i*2.83)+'s','--drift':(i%2===0?1:-1)*(10+i%5*6)+'px','--flake-opacity':(.18+i%5*.075)}}/>)}
 </div>;
}
