import React,{useEffect,useState} from 'react'
import './howie.css'

const stops=[['wander',5500],['sniff',4200],['lap',5200],['watch',3900],['play',3900],['watch',2800],['home',6400],['sit',7200],['ride',10500],['lick',5200],['home',4700]]
export default function Howie({puddle,onCleanup,snack,frozen,spill,reduced,scene,season,weather,sandwich}){
 const [i,step]=useState(0)
 useEffect(()=>{
  if(reduced||spill||snack)return
  const t=setTimeout(()=>step(n=>(n+1)%stops.length),stops[i][1])
  return()=>clearTimeout(t)
 },[i,spill,reduced,snack])
 const sweater=weather==='hail'||(!['rain','snow'].includes(weather)&&['fall','winter'].includes(season))
 const coat=['rain','snow'].includes(weather)
 const [cleanup,setCleanup]=useState(false)
 const last=React.useRef(0)
 useEffect(()=>{
   const now=Date.now()
   const pick=scene==='rest'&&!reduced&&now-last.current>210000&&Math.random()<.22
   setCleanup(pick)
   if(pick){last.current=now;const t=setTimeout(()=>setCleanup(false),8800);return()=>clearTimeout(t)}
 },[scene,reduced])
 const sleeping=scene==='nap',bed=sleeping||scene==='camp'
 const action=bed?'bed':snack?'chew':reduced?'sit':spill?'berry':scene==='rainhold'?'warm':scene==='rainplay'?'splash':cleanup&&scene==='rest'?'cleanup':scene==='ducks'?'sit':frozen?(i%2?'sit':'wander'):stops[i][0]
 useEffect(()=>{onCleanup(action==='cleanup')},[action,onCleanup])
 return <div className="howie"  data-sando={sandwich} data-action={action} role="img" aria-label="Howie, a little beige Shorkie">
 {bed&&<span className="heated-bed"><i/><i/><i/></span>}
 <svg viewBox="0 0 100 85" stroke="#533e35" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="#dec19b">
 <ellipse cx="50" cy="79" rx="33" ry="4" stroke="none" fill="#37201933"/>
 <g className="howie-turn">
 <path className="howie-wag" d="M26 53Q17 21 5 39Q1 46 11 44Q17 45 20 58" fill="#edcd9c"/>
 <g className="howie-breathe">
 {[23,37,56,68].map((x,n)=><g key={n} transform={'translate('+x+' 60)'}><path className={'howie-step foot'+n} d="M-7 0L-6 12Q-8 19 2 19Q12 19 7 12L6 0" fill="#ffe2b5"/></g>)}
 <path d="M17 62Q10 39 31 37Q48 31 66 41L76 60Q78 70 65 69Q56 75 45 70Q24 76 17 62Z"/>
 <path d="M29 42Q22 44 22 51M44 41L39 44" stroke="#f9e3c4" fill="none"/>
 {(sweater||coat)&&<g className="howie-coat" data-rain={coat} data-outfit={sweater?'christmas':'raincoat'}><path d="M19 44Q34 28 65 39L75 63Q65 77 19 68Z" fill={coat?'#ffd15e':'#be2638'}/>
 {coat?<path d="M23 48L23 66M30 65H63" stroke="#fff1b9" fill="none"/>:<><path d="M23 46Q40 35 62 42M23 67Q46 73 69 65" fill="none" stroke="#fff2df" strokeWidth="2"/>{[27,41,55].map(x=><path key={x} transform={'translate('+x+' 56)'} d="M-5 0H5M0 -5V5M-3 -3L3 3M-3 3L3 -3" stroke="#fff" strokeWidth="1.7"/>)}</>}</g>}
 <g className="howie-sniff">
 <path d="M41 30Q44 -8 51 6L62 16 71 16Q92 -11 89 29"/>
 <path d="M47 23L50 10 59 20M73 20L85 10 84 25" fill="#f5b799" stroke="none"/>
 <path d="M43 22Q32 21 34 31Q24 39 36 44Q35 54 50 54Q61 62 72 56Q91 59 91 46Q101 39 93 31Q95 23 85 22Q78 14 67 18Q58 12 53 19Q47 16 43 22"/>
 <path d="M44 34Q50 29 57 33M76 33Q80 29 86 33" stroke="#fff0cc" fill="none" strokeWidth="4"/>
 {sleeping?<path d="M47 38q4 5 8 0M76 38q4 5 8 0" fill="none"/>:<g className="howie-blink" fill="#38281f" stroke="none"><ellipse cx="51" cy="39" rx="3" ry="3.5"/><ellipse cx="80" cy="39" rx="3" ry="3.5"/></g>}
 <path d="M41 51Q44 42 59 44Q66 40 73 44Q88 41 90 51Q90 58 76 55Q68 62 58 56Q41 60 41 51Z" fill="#ffe3b7" strokeWidth="1.8"/>
 <ellipse cx="66" cy="46" rx="5" ry="3.6" stroke="none" fill="#42302a"/>
 <path className="howie-tongue" d="M61 52C60 60 61 69 67 69Q74 69 72 52Z" strokeWidth="1.5" fill="#ff8894"/>
 {snack&&<g transform="translate(66 52)"><g className="howie-chew" role="img" aria-label={snack}>
 {snack==='Pig Ear'?<><path d="M-1 0Q-12 1 -9 11Q-5 17 4 20Q15 25 24 22Q28 20 20 11Q12 -1 2 0Z" fill="#d8954c" stroke="#87441c" strokeWidth="2.2"/><path d="M-4 6Q5 3 17 17Q4 16 -4 6" fill="#ae5a2e" stroke="#f7c77b" strokeWidth="2"/></>:<g transform="rotate(19)"><path d="M0 -3L14 -4 19 -3 36 -5 43 -3 42 4 20 6 14 4 0 5Z" fill="#8a422e" stroke="#58281d" strokeWidth="2"/><path d="M5 0L30 -1M15 2L39 1" stroke="#d48952" strokeWidth="1.6"/></g>}
 </g></g>}
 </g>
 {['berry','warm'].includes(action)&&[51,75].map(x=><g key={x} transform={'translate('+x+' 64)'}><ellipse className="beg-paw" rx="6.5" ry="8" fill="#ffe7ba"/></g>)}
 </g></g></svg>
 {action==='berry'&&sandwich&&<span className="howie-puff">pfft</span>}
 {action==='ride'&&<span className="little-rider"><i/></span>}
 {action==='splash'&&puddle}
 {action==='cleanup'&&<><span className="tidy-pile"/><span className="tidy-bag"/></>}
 
 </div>
}
