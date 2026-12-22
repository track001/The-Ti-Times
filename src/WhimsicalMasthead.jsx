import Howie from './Howie.jsx';
import Picnic from './Picnic.jsx';
import Bench from './Bench.jsx';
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
function MaltesePuppet({variant,scene,x,walk,frozen,winter,fall,summer,rain}){
 const running=scene==='run'||scene==='meet'||scene==='approach'||scene==='carry';
 const pair=['gift','hug','rest','bench','meet','eat','approach','squish','icecream','catch','balance','rainplay','rainhold','sun','breeze'].includes(scene);const pairCenter=scene==='bench'?33:scene==='rest'?47:scene==='eat'||scene==='approach'?43:40;const spread=scene==='squish'?33:['rainplay','rainhold'].includes(scene)?45:scene==='hug'?30:scene==='gift'?39:scene==='rest'?32:37;
 return <span className={'meadow-dog meadow-dog-'+variant} data-scene={scene} data-running={running} data-rain={rain} data-winter={winter} data-fall={fall} data-summer={summer} data-ice={scene==='ice'&&frozen} style={{'--dog-x':pair?'calc('+pairCenter+'% + '+(variant==='snow'?-spread:spread)+'px)':x*100+'%','--dog-travel':walk+'ms'}} aria-hidden="true">
  <span className="dog-ground-shadow"/>
  <span className="dog-rig">
   <span className="dog-tail"/>
   <span className="dog-back-leg dog-leg-left"/><span className="dog-back-leg dog-leg-right"/>
   <span className="dog-torso"/>
   <span className="dog-front-leg dog-arm-left"/><span className="dog-front-leg dog-arm-right"/>
   <span className="dog-collar"><i/></span>{(winter||fall)&&!rain&&<span className="dog-winter-scarf"/>}{rain&&<span className="raincoat"><i/><b/><em/></span>}
   {variant==='snow'&&['carry','run'].includes(scene)&&<span className="dog-squishy-duck"><span className="squishy-body"/><span className="squishy-head"/><span className="squishy-cap"/><span className="squishy-jacket"/><span className="squishy-feet"/></span>}
   {summer&&!rain&&<span className="dog-summer-visor"/>}{scene==='icecream'&&<span className="dog-icecream"><i/><b/></span>}
   {variant==='honey'&&scene==='gift'&&<span className="dog-flower"><i/><b/></span>}
   <span className="dog-head">
    <svg className="park-portrait" viewBox="0 0 88 60" fill="var(--fur)" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
     {variant==='snow'?<path d="M27 57 Q12 48 17 34 Q19 28 17 24 C-4 24 4 -5 23 9 Q33 0 44 8 Q54 0 66 9 C84 -4 93 23 72 24 Q70 26 72 33 Q77 47 61 57"/>:
      <><path d="M25 57 Q19 54 17 47 C8 55 -6 44 5 33 L20 18 Q30 6 44 7 Q57 6 68 18 L83 33 C94 46 78 54 71 47 Q69 54 63 57"/>
      <path d="M17 47 Q19 45 20 41 M71 47 Q69 45 68 41" fill="none"/></>}
    </svg>
    {winter&&!rain&&<span className="dog-beanie"/>}{rain&&variant==='snow'&&<span className="rain-hood"/>}
    <span className="dog-face">
    {variant==='honey'&&scene==='eat'&&<><i className="cream-dot"/><i className="wipe-tissue"/></>}
    {variant==='snow'&&scene==='gift'&&<i className="kiss-mark">♥</i>}
     <i className="dog-eye dog-eye-left"/><i className="dog-eye dog-eye-right"/>
     <i className="dog-cheek dog-cheek-left"/><i className="dog-cheek dog-cheek-right"/>
     <span className="dog-muzzle"><i className="dog-nose"/><i className="dog-smile"/></span>
    </span>
   </span>
  </span>
 </span>
}
const treatNames=['Tong Tong tteokbokki','LA galbi on rice','Japanese strawberry sandos','COATI strawberries and cream','Iced vanilla breve latte and hot Irish cream breve'];
function PinkDuck({scene}){
 return <span className="meadow-shared-ducky" data-play={scene}><span className="dog-squishy-duck"><span className="squishy-body"/><span className="squishy-head"/><span className="squishy-cap"/><span className="squishy-jacket"/><span className="squishy-feet"/></span></span>;
}
function RainPlay(){return <div className="meadow-rain-props" aria-hidden="true"><span className="rain-leaf"><i/><b/></span><span className="rain-puddle"><i/><i/><i/><i/></span></div>}
export function SheepProcession({effects=[]}){
 const m=useMeadowWeather(),rain=m.condition==='rain';
 const pair=(name, duration=7000,x=[.34,.44])=>({name,x,duration,walk:950});
 const scenes=[pair(rain?'rainplay':'run',rain?21500:9000,[.25,.34]),pair('hug'),pair('squish',8500),pair('catch',7500),pair('balance',8500),pair(m.frozen?'ice':'ducks',8000,m.frozen?[.78,.88]:[.57,.64]),pair(m.frozen?'build':'fish',9000,[.55,.64]),pair('gift'),pair(rain?'rainhold':'sun',rain?14000:8000),pair('breeze',6500),pair('carry'),pair('bench'),pair('rest',14000),pair('chess',43000),pair('rest',13000),pair('readcube',17300),pair('rest',12000)];
 const [solved,finish]=useState(false)
 const [index,setIndex]=useState(0),[treat,setTreat]=useState(null),[kind,setKind]=useState(-1),[reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 useEffect(()=>{const motion=window.matchMedia('(prefers-reduced-motion: reduce)'),onChange=()=>setReduced(motion.matches);motion.addEventListener('change',onChange);return()=>motion.removeEventListener('change',onChange)},[]);
 useEffect(()=>{if(rain){setIndex(0);setTreat(null)}},[rain]);
 useEffect(()=>{if(reduced||treat)return;const timer=setTimeout(()=>setIndex(v=>(v+1)%scenes.length),scenes[index].duration);return()=>clearTimeout(timer)},[index,treat,reduced]);
 useEffect(()=>{if(!treat)return;const timer=setTimeout(()=>setTreat(treat==='approach'?'eat':null),treat==='approach'?1300:[6400,6500,11600,14000,21000][kind]);return()=>clearTimeout(timer)},[treat,kind]);
 const current=treat?{name:treat,x:[.43,.57],walk:850}:reduced?{name:rain?'rainplay':'rest',x:[.39,.49],walk:0}:scenes[index];
 const [snack,serve]=useState(null),nextSnack=React.useRef('Pig Ear')
 useEffect(()=>{
  if(!snack)return
  const end=setTimeout(()=>serve(null),15000)
  return()=>clearTimeout(end)
 },[snack])
 function giveHowie(){
  if(treat||snack)return
  serve(nextSnack.current)
  nextSnack.current=nextSnack.current==='Pig Ear'?'Beef Jerky':'Pig Ear'
 }
 const [feeder,feed]=useState('honey')
 const streak=React.useRef(0)
 useEffect(()=>{if(current.name==='ducks'){
  if(streak.current||Math.random()<.68){feed(v=>v==='honey'?'snow':'honey');streak.current=0}
  else streak.current++
 }},[current.name])
 const status={rainhold:'Howie asks to warm up inside the white puppy’s coat',chess:'Bench chess · open game',readcube:'E-reader and nine-second cube solve',run:'Two puppies running together',carry:'The white puppy carries her pink squishy duck',squish:'The puppies squeeze the pink duck together',catch:'The puppies toss and catch their pink duck',balance:'The puppies balance their pink duck on each other’s heads and laugh',gift:'The apricot puppy picks a flower for the white puppy',hug:'The puppies hug',rest:'The puppies rest together',approach:'The puppies approach their '+treatNames[kind],eat:'The puppies share '+treatNames[kind],bench:'The puppies sit together on the park bench',build:'The puppies build a snowman',ducks:'The puppies feed the ducks from the shore',ice:'The puppies watch ducks from the frozen pond',fish:'The puppies watch the betta fish swim',sun:'The puppies point at the sky',breeze:'The puppies shiver in the breeze',rainplay:'The apricot puppy holds a large green leaf over the white puppy as she splashes in a puddle'}[current.name];
 return <div className="meadow-wrap"><div className="ti-puppy-meadow" data-feeder={feeder} data-solved={solved&&current.name==='readcube'} data-snack={treat==='eat'?kind:-1} data-season={m.season} data-light={m.light} data-weather={m.condition} data-frozen={m.frozen} data-scene={current.name} style={{'--twilight-depth':m.twilightDepth}} role="region" aria-label="Animated Maltese meadow">
  <MeadowBackdrop m={m} scene={current.name}/>
  <Howie snack={snack} frozen={m.frozen} reduced={reduced} weather={m.condition} season={m.season} scene={current.name} spill={treat==='eat'&&(kind===2||kind===3)} sandwich={kind===2}/>
  <div className="meadow-actors" aria-label={status}>{['snow','honey'].map((variant,i)=><MaltesePuppet key={variant} frozen={m.frozen} winter={m.frozen||m.season==='winter'} fall={m.season==='fall'} summer={m.season==='summer'} rain={rain} variant={variant} scene={['chess','readcube'].includes(current.name)?'bench':current.name} x={current.x[i]} walk={current.walk}/>)}</div>
  {['chess','readcube'].includes(current.name)&&<Bench onFinish={finish} key={current.name} chess={current.name==='chess'}/>}
  {['squish','catch','balance'].includes(current.name)&&<PinkDuck scene={current.name}/>}
  {rain&&!m.frozen&&<span className="pool-still"/>}{['rainplay','rainhold'].includes(current.name)&&<RainPlay/>}
  {current.name==='hug'&&<span className="meadow-love" aria-hidden="true">♥</span>}
  {treat==='eat'&&<div className="snack-stage"><Picnic kind={kind} label={treatNames[kind]}/></div>}
  <div className="meadow-tools"><button type="button" onClick={()=>{setKind(v=>(v+1)%treatNames.length);setTreat(reduced?'eat':'approach')}} disabled={!!treat||!!snack}>{treat?'Sharing '+treatNames[kind]:'Give a treat'}</button><button type="button" onClick={()=>{setTreat(null);setIndex(v=>(v+1)%scenes.length)}} disabled={reduced}>Next activity</button><button type="button" aria-label="Give Howie a Treat" disabled={!!snack||!!treat||current.name==='rainhold'} onClick={giveHowie}>{snack||'Give Howie a Treat'}</button></div>
 </div><MeadowControls m={m}/></div>;
}

export function Snowfall(){
 return <div className="ti-snowfall" aria-hidden="true">
  {Array.from({length:36},(_,i)=><i key={i} style={{left:((i*37+11)%99)+'%','--flake-size':(i%9===0?3:i%3===0?2:1.4)+'px','--fall-time':(17+i%9*2.7)+'s','--fall-delay':(-i*2.83)+'s','--drift':(i%2===0?1:-1)*(10+i%5*6)+'px','--flake-opacity':(.18+i%5*.075)}}/>)}
 </div>;
}