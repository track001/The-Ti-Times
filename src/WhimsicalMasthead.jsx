import {useMeadowWeather,MeadowBackdrop,MeadowControls} from './MeadowWeather.jsx';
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

const meadowScenes=[
 {name:'run',x:[.22,.30],duration:15500,walk:13000},
 {name:'gift',x:[.34,.44],duration:18000,walk:15000},
 {name:'hug',x:[.34,.44],duration:10000,walk:1200},
 {name:'run',x:[.69,.79],duration:18000,walk:15000},
 {name:'rest',x:[.39,.49],duration:24000,walk:2500}
];
function MaltesePuppet({variant,scene,x,walk,frozen,winter,fall,summer}){
 const running=scene==='run'||scene==='meet'||scene==='approach'||scene==='carry';
 const pair=scene==='gift'||scene==='hug'||scene==='rest'||scene==='bench'||scene==='meet'||scene==='eat'||scene==='approach'||scene==='squish'||scene==='icecream';const pairCenter=scene==='bench'?33:scene==='rest'?47:scene==='eat'||scene==='approach'?43:40;const spread=scene==='squish'?28:scene==='hug'?30:scene==='gift'?39:scene==='rest'?32:37;
 return <span className={'meadow-dog meadow-dog-'+variant} data-scene={scene} data-running={running} data-winter={winter} data-fall={fall} data-summer={summer} data-ice={scene==='ice'&&frozen} style={{'--dog-x':pair?'calc('+pairCenter+'% + '+(variant==='snow'?-spread:spread)+'px)':x*100+'%','--dog-travel':walk+'ms'}} aria-hidden="true">
  <span className="dog-ground-shadow"/>
  <span className="dog-rig">
   <span className="dog-tail"/>
   <span className="dog-back-leg dog-leg-left"/><span className="dog-back-leg dog-leg-right"/>
   <span className="dog-torso"/>
   <span className="dog-front-leg dog-arm-left"/><span className="dog-front-leg dog-arm-right"/>
   <span className="dog-collar"><i/></span>{(winter||fall)&&<span className="dog-winter-scarf"/>}
   {variant==='snow'&&['carry','squish','run','bench'].includes(scene)&&<span className="dog-squishy-duck"><span className="squishy-body"/><span className="squishy-head"/><span className="squishy-cap"/><span className="squishy-jacket"/><span className="squishy-feet"/></span>}
   {summer&&<span className="dog-summer-visor"/>}{scene==='icecream'&&<span className="dog-icecream"><i/><b/></span>}{scene==='eat'&&<span className="dog-holding-apple"/>}
   {variant==='honey'&&scene==='gift'&&<span className="dog-flower"><i/><b/></span>}
   <span className="dog-head">
    <span className="dog-ear dog-ear-left"/><span className="dog-ear dog-ear-right"/>
    <span className="dog-fluff dog-fluff-left"/><span className="dog-fluff dog-fluff-right"/>
    {winter&&<span className="dog-beanie"/>}
    <span className="dog-face">
     <i className="dog-eye dog-eye-left"/><i className="dog-eye dog-eye-right"/>
     <i className="dog-cheek dog-cheek-left"/><i className="dog-cheek dog-cheek-right"/>
     <span className="dog-muzzle"><i className="dog-nose"/><i className="dog-smile"/></span>
    </span>
   </span>
  </span>
 </span>
}
export function SheepProcession({effects=[]}){
 const m=useMeadowWeather();const scenes=[{name:'run',x:[.25,.34],duration:30000,walk:18000},{name:'hug',x:[.34,.44],duration:30000,walk:4000},{name:m.frozen?'ice':'ducks',x:m.frozen?[.78,.88]:[.57,.64],duration:30000,walk:9000},{name:m.season==='winter'?'build':m.season==='spring'?'gift':m.season==='summer'?'icecream':'carry',x:[.25,.35],duration:30000,walk:9000},{name:'carry',x:[.30,.40],duration:30000,walk:9000},{name:'squish',x:[.34,.44],duration:30000,walk:5000},{name:'bench',x:[.28,.38],duration:30000,walk:7000},{name:'rest',x:[.39,.49],duration:30000,walk:7000}];
 const [index,setIndex]=useState(0),[treat,setTreat]=useState(null),[reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 useEffect(()=>{const m=window.matchMedia('(prefers-reduced-motion: reduce)'),onChange=()=>setReduced(m.matches);m.addEventListener('change',onChange);return()=>m.removeEventListener('change',onChange)},[]);
 useEffect(()=>{if(reduced||treat)return;const timer=setTimeout(()=>setIndex(v=>(v+1)%scenes.length),scenes[index].duration);return()=>clearTimeout(timer)},[index,treat,reduced]);
 useEffect(()=>{if(!treat)return;const timer=setTimeout(()=>setTreat(treat==='approach'?'eat':null),treat==='approach'?1300:3000);return()=>clearTimeout(timer)},[treat]);
 const current=treat?{name:treat,x:[.43,.57],walk:1000}:reduced?{name:'rest',x:[.39,.49],walk:0}:scenes[index];
 const status={run:'Two little Maltese dogs running and wagging their tails',carry:'The white puppy carries her little pink squishy duck',squish:'Both puppies gently squeeze the little duck together',meet:'The two puppies turn to meet one another',gift:'The apricot puppy offers a flower to the white puppy',hug:'The puppies hug',rest:'The puppies rest together beneath the tree',approach:'The puppies run to the apple treat',eat:'The puppies each enjoy an apple',bench:'The puppies sit together on the park bench',build:'The puppies build a snowman',ducks:'The puppies feed the ducks from the shore',ice:'The puppies stand on the cartoon ice; ducks watch from the shore',icecream:'The puppies eat summer ice cream'}[current.name];
 return <div className="meadow-wrap"><div className="ti-puppy-meadow" data-season={m.season} data-light={m.light} data-weather={m.condition} data-frozen={m.frozen} data-scene={current.name} role="region" aria-label="Animated Maltese meadow">
  <MeadowBackdrop m={m} scene={current.name}/>
  <div className="meadow-actors" aria-label={status}><MaltesePuppet key={'snow-'+m.frozen} frozen={m.frozen} winter={m.frozen||m.season==='winter'} fall={m.season==='fall'} summer={m.season==='summer'} variant="snow" scene={current.name} x={current.x[0]} walk={current.walk}/><MaltesePuppet key={'honey-'+m.frozen} frozen={m.frozen} winter={m.frozen||m.season==='winter'} fall={m.season==='fall'} summer={m.season==='summer'} variant="honey" scene={current.name} x={current.x[1]} walk={current.walk}/></div>
  {current.name==='hug'&&<span className="meadow-love" aria-hidden="true">♥</span>}
  {treat==='approach'&&<><span className="meadow-treat-apple apple-one" aria-hidden="true"/><span className="meadow-treat-apple apple-two" aria-hidden="true"/></>}
  <div className="meadow-tools"><button type="button" onClick={()=>setTreat(reduced?'eat':'approach')} disabled={!!treat}>{treat?'Enjoying a treat':'Give a treat'}</button></div>
 </div><MeadowControls m={m}/></div>;
}

export function Snowfall(){
 return <div className="ti-snowfall" aria-hidden="true">
  {Array.from({length:36},(_,i)=><i key={i} style={{left:((i*37+11)%99)+'%','--flake-size':(i%9===0?3:i%3===0?2:1.4)+'px','--fall-time':(17+i%9*2.7)+'s','--fall-delay':(-i*2.83)+'s','--drift':(i%2===0?1:-1)*(10+i%5*6)+'px','--flake-opacity':(.18+i%5*.075)}}/>)}
 </div>;
}