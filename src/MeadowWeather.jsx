import React,{useEffect,useRef,useState} from 'react';
import './meadowWeather.css';
import {createPortal} from 'react-dom';
const DEFAULT={name:'Colorado Springs, CO 80905',lat:38.81,lon:-104.84,zone:'America/Denver'};
const labels={0:'Clear',1:'Mostly clear',2:'Partly cloudy',3:'Overcast',45:'Fog',48:'Freezing fog',51:'Drizzle',53:'Drizzle',55:'Drizzle',61:'Rain',63:'Rain',65:'Heavy rain',66:'Freezing rain',67:'Freezing rain',71:'Snow',73:'Snow',75:'Heavy snow',77:'Snow grains',80:'Showers',81:'Showers',82:'Heavy showers',85:'Snow showers',86:'Snow showers',95:'Thunderstorm',96:'Thunderstorm with hail',99:'Thunderstorm with hail'};
const wx=code=>[71,73,75,77,85,86].includes(code)?'snow':[96,99].includes(code)?'hail':code>=51?'rain':[2,3,45,48].includes(code)?'cloud':'clear';
import {getAccountSnapshot,subscribeAccount,accountStorage} from './accountStorage.js'
import {localSun} from './meadowSun.js'
const cityKey='ti-meadow-city'
function savedCity(){
 try{
  const v=JSON.parse(accountStorage.getItem(cityKey))
  if(Number.isFinite(v?.lat)&&Math.abs(v.lat)<=90&&Number.isFinite(v.lon)&&Math.abs(v.lon)<=180&&typeof v.name==='string'&&typeof v.zone==='string'){
   new Intl.DateTimeFormat('en',{timeZone:v.zone})
   return v
  }
 }catch{}
 return DEFAULT
}
const clock=(date,zone,military=true)=>new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:military?'2-digit':'numeric',minute:'2-digit',...(military?{hourCycle:'h23'}:{hour12:true})}).format(date);
export function useMeadowWeather(){
 const auth=React.useSyncExternalStore(subscribeAccount,getAccountSnapshot)
 const owner=auth.state==='signed-in'&&!auth.diningOnly?auth.user?.id:null
 const [chosen,L]=useState(null),[weather,W]=useState(null),[now,N]=useState(new Date()),[season,S]=useState('auto'),[condition,C]=useState('auto'),[light,T]=useState('auto'),[status,E]=useState(''),[input,I]=useState('');
 const saved=React.useMemo(()=>owner?savedCity():DEFAULT,[owner])
 const loc=chosen?.owner===owner?chosen.city:saved
 const requestId=useRef(0)
 useEffect(()=>{requestId.current++;L(null);E('');I('')},[owner])
 useEffect(()=>{let active=true,controller=new AbortController();W(null);const refresh=async()=>{try{const url=new URL('https://api.open-meteo.com/v1/forecast');Object.entries({latitude:loc.lat,longitude:loc.lon,current:'temperature_2m,weather_code,wind_speed_10m,is_day',daily:'sunrise,sunset',temperature_unit:'fahrenheit',wind_speed_unit:'mph',timezone:loc.zone,forecast_days:2}).forEach(([k,v])=>url.searchParams.set(k,v));const res=await fetch(url,{signal:controller.signal});if(!res.ok)throw Error();const data=await res.json();if(active)W(data)}catch{if(active)W(null)}};refresh();const t=setInterval(refresh,600000);return()=>{active=false;controller.abort();clearInterval(t)}},[loc]);
 useEffect(()=>{const id=setInterval(()=>N(new Date()),30000);return()=>clearInterval(id)},[]);
 async function find(){
  const term=input.trim()
  if(!term||!owner)return
  const id=++requestId.current
  E('Finding location…')
  try{
   let city=DEFAULT
   if(term!=='80905'){
    const url=new URL('https://geocoding-api.open-meteo.com/v1/search')
    url.search=new URLSearchParams({name:term,count:'5',language:'en'})
    const res=await fetch(url)
    const v=(await res.json()).results?.[0]
    if(!v?.timezone)throw Error()
    city={name:[v.name,v.admin1,v.country_code].filter(Boolean).join(', '),lat:v.latitude,lon:v.longitude,zone:v.timezone}
   }
   if(id!==requestId.current||owner!==getAccountSnapshot().user?.id)return
   L({owner,city});I('');E('Saving city…')
   const ok=await accountStorage.setItem(cityKey,JSON.stringify(city)).catch(()=>false)
   if(id===requestId.current)E(ok?'Saved to this newspaper.':'Could not save this city. Please retry.')
  }catch{if(id===requestId.current)E('Location not found. Try a city name or ZIP.')}
 }
 const zone=loc.zone,sun=localSun(now,loc,weather),{minute,month,rise,set}=sun
 const realSeason=month===12||month<=2?'winter':month<=5?'spring':month<=8?'summer':'fall';
 const actualLight=light==='auto'?sun.light:light,progress=sun.progress
 const solarProgress=light==='auto'?Math.min(1,Math.max(0,progress)):actualLight==='sunrise'?.05:actualLight==='sunset'?.95:.5;
 const dayOfYear=Math.floor((Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate())-Date.UTC(now.getUTCFullYear(),0,0))/86400000);
 const rad=Math.PI/180,dec=23.44*rad*Math.sin(2*Math.PI*(dayOfYear-80)/365.25),lat=loc.lat*rad,ha=(minute-(rise+set)/2)*rad/4;
 const azimuth=(Math.atan2(Math.sin(ha),Math.cos(ha)*Math.sin(lat)-Math.tan(dec)*Math.cos(lat))/rad+180)%360;
 const conditionNow=condition==='auto'?wx(weather?.current?.weather_code??0):condition;const seasonNow=season==='auto'?realSeason:season;const frozen=conditionNow!=='rain'&&((conditionNow==='snow'&&(condition!=='auto'||!(weather?.current?.temperature_2m>32)))||(seasonNow==='winter'&&conditionNow==='hail')||(seasonNow==='winter'&&Number.isFinite(weather?.current?.temperature_2m)&&weather.current.temperature_2m<=32));
 const twilightDepth=light!=='auto'?.65:sun.depth
 const flowers=['spring','summer'].includes(seasonNow)&&!frozen&&!['snow','hail'].includes(conditionNow)
 return {owner,sun,hideSun:light==='auto'&&!sun.up&&actualLight!=='night',twilightDepth,flowers,frozen,loc,weather,now,zone,season:season==='auto'?realSeason:season,condition:condition==='auto'?wx(weather?.current?.weather_code??0):condition,light:actualLight,seasonSetting:season,conditionSetting:condition,lightSetting:light,S,C,T,input,I,find,status,clock:clock(now,zone),clock12:clock(now,zone,false),azimuth:Math.round(azimuth),bodyX:8+84*solarProgress,bodyY:10+48*Math.abs(2*solarProgress-1),preview:[season,condition,light].some(x=>x!=='auto')};
}
function utcOffset(date,zone){try{const z=new Intl.DateTimeFormat('en-US',{timeZone:zone,timeZoneName:'longOffset'}).formatToParts(date).find(x=>x.type==='timeZoneName')?.value;if(z==='GMT'||z==='UTC')return 0;const m=/GMT([+-])(\d{1,2}):?(\d{2})?$/.exec(z||'');return m?(m[1]==='-'?-1:1)*(Number(m[2])*60+Number(m[3]||0)):0}catch{return 0}}
function timeDifference(m,zone){const diff=utcOffset(m.now,zone)-utcOffset(m.now,m.zone||m.loc.zone);return (diff===0?'Same time':(diff>0?'+':'−')+Math.floor(Math.abs(diff)/60)+(Math.abs(diff)%60?':'+String(Math.abs(diff)%60).padStart(2,'0'):'')+' hours')+' relative to '+m.loc.name}
function upcomingChange(m){const z=m.zone||m.loc.zone,base=utcOffset(m.now,z);for(let day=1;day<=7;day++){const d=new Date(+m.now+day*86400000),off=utcOffset(d,z);if(off!==base)return (off>base?'Spring forward':'Fall back')+' · within '+day+' day'+(day===1?'':'s')}return ''}
const duckColors=['#a65f68','#587c96','#80926d','#bd8764'];
function Duck({i,frozen,fall,shore=false}){const baby=i>=2;return <span className="meadow-duck" data-baby={baby} data-frozen={frozen} data-shore={shore} style={{'--duck-color':duckColors[i],'--duck-offset':i+'s',left:(shore?[0,4,70,52]:[19,66,40,82])[i]+'%',top:shore?'auto':(i%2?18:9)+'px'}}><span className="duck-feet"/><span className="duck-body"/><span className="duck-neck"><span className="duck-head"/>{(fall||frozen)&&<span className="duck-scarf"/>}{frozen&&<span className="duck-hat"/>}</span></span>}
function fracture(){
 const rays=2+Math.floor(Math.random()*2),phase=Math.random()*Math.PI*2
 return Array.from({length:rays},(_,i)=>{
   const a=phase+(i+Math.random()*.48)*Math.PI*2/rays
   const point=(r,b)=>[(25+Math.cos(b)*r).toFixed(1),(16+Math.sin(b)*r*.65).toFixed(1)].join(' ')
   const kink=point(6+Math.random()*4,a+Math.random()*.6-.3)
   return 'M25 16L'+kink+'L'+point(13+Math.random()*9,a)+(Math.random()<.28?'M'+kink+'L'+point(15,a+.55):'')
 }).join('')
}
function Betta(){return <><span className="betta-body"/><span className="betta-tail"/><span className="betta-fin"/></>}
function HailField({enabled,frozen,pondRef}){
 const field=useRef(null),seq=useRef(0),[drops,D]=useState([]),[splats,S]=useState([]),[cracks,C]=useState([]);
 useEffect(()=>{if(!frozen)C([])},[frozen]);
 useEffect(()=>{if(!enabled){D([]);S([]);C([]);return;}if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const spawn=()=>{const id=++seq.current;D(v=>[...v.slice(-15),{id,x:4+Math.random()*92,bottom:5+Math.random()*40,size:3+Math.random()*4,duration:.55+Math.random()*.55}])};
  const timer=setInterval(spawn,230);return()=>clearInterval(timer);
 },[enabled]);
 function impact(d){D(v=>v.filter(x=>x.id!==d.id));const rect=field.current?.getBoundingClientRect(),pond=field.current?.parentElement?.querySelector('.meadow-pond')?.getBoundingClientRect();if(!rect||!pond)return;
 const x=rect.left+rect.width*d.x/100,y=rect.bottom-d.bottom;
 const onPond=((x-(pond.left+pond.width/2))/(pond.width/2))**2+((y-(pond.top+pond.height/2))/(pond.height/2))**2<=1;
 S(v=>[...v.slice(-20),{...d,onPond}]);if(frozen&&onPond){
   const hit={...d,x:(x-pond.left)/pond.width*100,y:(y-pond.top)/pond.height*100,path:fracture(),size:12+Math.random()*8}
   C(v=>[...v.filter(c=>Math.hypot(c.x-hit.x,c.y-hit.y)>14).slice(-2),hit])
 }
 }
 return <div ref={field} className="meadow-hail-field" aria-hidden="true">{pondRef.current&&frozen&&createPortal(<div className="hail-cracks-layer" aria-hidden="true">{cracks.map(d=><span key={d.id} className="hail-crack" style={{left:d.x+'%',top:d.y+'%',width:d.size+'px',height:(d.size*.65)+'px'}}><svg viewBox="0 0 50 32"><path d={d.path} strokeWidth={1.35} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"/></svg></span>)}</div>,pondRef.current)}{drops.map(d=><span key={d.id} className="hail-pellet" style={{left:d.x+'%',bottom:d.bottom,'--size':d.size+'px','--drop-duration':d.duration+'s'}} onAnimationEnd={()=>impact(d)}/>)}{splats.map(d=><span key={d.id} className="hail-splat" data-pond={d.onPond} style={{left:d.x+'%',bottom:d.bottom}} onAnimationEnd={()=>S(v=>v.filter(x=>x.id!==d.id))}/>)}</div>
}
function MountainRange({loc}){return <div className="meadow-mountains" aria-hidden="true"><svg viewBox="0 0 580 155" preserveAspectRatio="none"><path d="M0 155V103L52 61 88 94 147 30 183 69 213 50 266 100 319 44 354 73 415 8 467 81 506 41 580 112V155Z" fill="var(--mountain-back)"/><path d="M0 155V123L67 99 98 125 150 78 198 101 234 85 286 129 335 97 387 120 428 53 472 97 516 76 580 127V155Z" fill="var(--mountain-front)"/><path d="M139 40l8-10 18 19-13-4-6 8-6-8-10 5zM395 31l20-23 24 35-15-9-9 8-8-13-15 8zM495 55l11-14 12 12-8-2-5 7z" fill="var(--mountain-snow)"/></svg></div>}
// Both ends share one coordinate system even when the rig bends or the viewport scales.
function ScoopArm(){
 const ref=useRef(null)
 React.useLayoutEffect(()=>{
   const arm=ref.current, stage=arm.parentElement
   const shoulder=stage.closest('.ti-puppy-meadow').querySelector('.meadow-dog-honey .dog-arm-left')
   const paw=stage.querySelector('.water-scoop')
   if(!shoulder)return
   let frame
   function follow(){
     const box=stage.getBoundingClientRect(), a=shoulder.getBoundingClientRect(), b=paw.getBoundingClientRect()
     const sx=80/box.width, sy=80/box.height
     const x=(a.left+a.width*.65-box.left)*sx, y=(a.top+a.height*.20-box.top)*sy
     const u=(b.left+b.width*.72-box.left)*sx, v=(b.bottom-box.top)*sy
     const d='M'+x+' '+y+' Q'+((x+u)/2+5)+' '+((y+v)/2+5)+' '+u+' '+v
     for(const path of arm.children)path.setAttribute('d',d)
     frame=requestAnimationFrame(follow)
   }
   follow()
   return()=>cancelAnimationFrame(frame)
 },[])
 return <svg ref={ref} className="scoop-arm" viewBox="0 0 80 80" fill="none"><path stroke="#191418" strokeWidth="18"/><path stroke="#e7cda1" strokeWidth="12"/></svg>
}
export function MeadowBackdrop({m,scene,transfer}){
 const scooping=transfer==='lift'||transfer==='tip'
 const inBowl=m.frozen?(!transfer||['fill','home','place','stroll','look','return'].includes(transfer)):['meet','pick','carry','dip'].includes(transfer)
 const iced=m.frozen&&(!transfer||['home','place','stroll','look','return'].includes(transfer))
 const fishPair=['red','blue'].map(color=><span key={color} className="meadow-betta" data-color={color}><Betta/></span>)
 const pondRef=useRef(null);
 useEffect(()=>{if(m.frozen||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;let lastQuack=performance.now()-27000,hide;
 const tick=()=>{
 const pond=pondRef.current;if(!pond)return;
 const fish=[...pond.querySelectorAll('.meadow-betta')].map(f=>f.getBoundingClientRect());
 for(const duck of pond.querySelectorAll('.meadow-duck')){
 const d=duck.getBoundingClientRect();
 const curious=fish.some(a=>Math.abs(a.x+a.width/2-d.x-d.width/2)<18);
 duck.dataset.curious=curious?'yes':'no';
 if(curious&&performance.now()-lastQuack>51000){lastQuack=performance.now();duck.dataset.quack='yes';hide=setTimeout(()=>delete duck.dataset.quack,1700)}
 }}
 const id=setInterval(tick,400);return()=>{clearInterval(id);clearTimeout(hide)}},[m.frozen]);
 const {season,condition,light,bodyX,bodyY}=m;const precipitation=['rain','snow'].includes(condition);const fall=season==='fall';
 return <>
 <div className="meadow-stars" aria-hidden="true">{Array.from({length:32},(_,i)=><i key={i} style={{left:((i*29+3)%98)+'%',top:((i*13+7)%62)+'%','--twinkle':(-i*.29)+'s'}}/>)}</div>
 <span className="meadow-moon" style={{visibility:m.hideSun?'hidden':undefined,left:bodyX+'%',top:bodyY+'%'}} aria-hidden="true"/>{m.hideSun&&<span aria-hidden="true" style={{position:'absolute',inset:0,background:'#232948',opacity:.36,pointerEvents:'none'}}/>}<MountainRange loc={m.loc}/><span className="meadow-hill meadow-hill-back"/><span className="meadow-hill meadow-hill-front"/>{m.flowers&&<div className="sunflower-slope" aria-hidden="true">{Array.from({length:44},(_,i)=>{
 const depth=((i*17)%43)/43,x=(i+.28*Math.sin(i*8))/44
 const crest=8+22*Math.sin(.1+x*2.62)
 return <i key={i} style={{left:100*x+'%',bottom:(crest-depth*30+Math.sin(i*7)*2)+'px',scale:.32+.42*depth,rotate:Math.sin(i*3)*9+'deg'}}/>
 })}</div>}
 <div className="meadow-compass" title="Illustrative south-facing scene: east is left and west is right. Solar bearing is estimated from city latitude and local solar noon."><span>E <b>S</b> W</span><small>{light==='night'?'Sun below horizon':m.lightSetting!=='auto'?'Sky preview':'Sun ≈ '+m.azimuth+'°'}</small></div>
 {['cloud','rain','snow','hail'].includes(condition)&&<div className="meadow-clouds" aria-hidden="true"><i/><i/><i/></div>}
 {[12,47,85].map((x,i)=><div key={x} className="meadow-tree" style={{left:x+'%',right:'auto',bottom:i===2?25:29+i%2*16,transform:'scale('+[.78,.55,1][i]+')'}} aria-hidden="true"><i/><i/><i/><b/></div>)}
 <div className="meadow-bench" aria-hidden="true"><i/><b/><span/></div>{(m.frozen||transfer&&!['stroll','look','return'].includes(transfer))&&<><div className="betta-table" aria-hidden="true"/><div className="winter-bowl" aria-hidden="true">{inBowl&&fishPair}</div></>}
 {scooping&&<div className="cupped-fish" aria-hidden="true">
 {transfer==='lift'&&<ScoopArm/>}
 <div className="water-scoop">{fishPair}</div></div>}
 <div ref={pondRef} className="meadow-pond" data-frozen={iced} aria-hidden="true">{!inBowl&&!scooping&&<div className="meadow-fish-school"><div className="fish-water">{[0,1].map(i=><span className="meadow-betta" data-color={i?'blue':'red'} key={i} style={{'--fish-delay':(-i*8)+'s','--fish-y':(8+i*8)+'px'}}><Betta/></span>)}</div><span className="meadow-betta-jump"><Betta/></span><span className="meadow-betta-splash"><i/><i/><i/></span></div>}{(!m.frozen?[0,2]:[]).map(i=><Duck key={i} i={i} frozen={m.frozen} fall={fall||season==='winter'}/>)}</div>
 {!m.frozen&&season!=='winter'&&condition!=='snow'&&<div className="meadow-grass" aria-hidden="true">{[0,1,2,3,4].map(i=><i key={i} style={{left:(i*12)+"px",bottom:(i%2*4)+"px"}}/>)}</div>}<div className="meadow-duck-shore" data-frozen={m.frozen} aria-hidden="true">{(m.frozen?[0,1,2,3]:[1,3]).map(i=><Duck key={i} i={i} frozen={m.frozen} fall={fall||season==='winter'} shore/>)}</div>
 <div className="meadow-clock-board">{[['Seattle','America/Los_Angeles'],['Nashville','America/Chicago'],['Zulu (UTC)','UTC']].map(([name,zone])=><span key={zone} tabIndex={0} title={clock(m.now,zone,false)+' · '+timeDifference(m,zone)+(zone==='UTC'?' · Coordinated Universal Time: worldwide reference used in aviation, military operations, science, and computing.':'')}><span>{name}</span><b>{zone==='UTC'?clock(m.now,zone).replace(':','')+'Z':clock(m.now,zone)}</b></span>)}{upcomingChange(m)&&<small className="meadow-dst-warning">{upcomingChange(m)}</small>}</div>
 {fall&&<><div className="meadow-piles"><i/><i/><i/></div>{Array.from({length:7},(_,i)=><span className="meadow-leaf" key={i} style={{left:(10+i*13)+'%','--delay':-i*2.3+'s','--leaf-color':['#cf754d','#e0b35b','#a54e48'][i%3]}}/>)}</>}
 {(season==='winter'||scene==='build')&&<div className="meadow-snowman" data-build={scene==='build'} aria-hidden="true"><i/><b/><span/><em className="snowman-hat"/><em className="snowman-scarf"/><em className="snowman-nose"/></div>}
 {precipitation&&<div className="meadow-precip" data-type={condition} aria-hidden="true">{Array.from({length:condition==='rain'?16:15},(_,i)=><i key={i} style={{left:((i*37+11)%100)+'%','--delay':-i*3.17+'s','--fall':(condition==='rain'?2.8+i%4*.4:6+i%4)+'s','--flake-size':(5+i%4*2)+'px'}}>{condition==='snow'&&<svg viewBox="0 0 16 16"><path d="M8 1v14M2 4.5l12 7M2 11.5l12-7M5.5 3.5L8 6l2.5-2.5M5.5 12.5L8 10l2.5 2.5" stroke="currentColor" strokeWidth="1.25" fill="none" strokeLinecap="round"/></svg>}</i>)}</div>}
 <HailField enabled={condition==='hail'} frozen={iced} pondRef={pondRef}/>
 {scene==='ducks'&&!m.frozen&&<div className="meadow-crumbs" aria-hidden="true"><i/><i/><i/></div>}
 </>}
export function MeadowControls({m}){return <details className="meadow-settings"><summary>{m.loc.name} · <span title={m.clock12}>{m.clock}</span> · {m.weather?.current?Math.round(m.weather.current.temperature_2m)+'°F · '+(labels[m.weather.current.weather_code]||'Weather')+' · '+Math.round(m.weather.current.wind_speed_10m)+' mph wind':'Weather unavailable'} {m.preview?' · Preview':''}</summary><p className="meadow-sun-times">{m.sun.times} · {m.zone}</p>{m.owner?<form onSubmit={e=>{e.preventDefault();m.find()}}><label>City or ZIP<input value={m.input} onChange={e=>m.I(e.target.value)} placeholder="Colorado Springs or 80905"/></label><button>Set location</button></form>:<small>Sign in with Google to save a different city.</small>}<div className="meadow-config"><label>Season<select value={m.seasonSetting} onChange={e=>m.S(e.target.value)}>{['auto','spring','summer','fall','winter'].map(v=><option key={v} value={v}>{v}</option>)}</select></label><label>Weather<select value={m.conditionSetting} onChange={e=>m.C(e.target.value)}>{['auto','clear','cloud','rain','snow','hail'].map(v=><option key={v} value={v}>{v}</option>)}</select></label><label>Sky<select value={m.lightSetting} onChange={e=>m.T(e.target.value)}>{['auto','day','sunrise','sunset','night'].map(v=><option key={v} value={v}>{v}</option>)}</select></label><button onClick={()=>{m.S('auto');m.C('auto');m.T('auto')}}>Live weather</button></div>{m.status&&<p role="status">{m.status}</p>}<small>Weather: Open-Meteo. City-level location only. Illustrative south-facing landscape; solar direction uses approximate local sunrise and sunset. Preview does not change reported weather.</small></details>}
