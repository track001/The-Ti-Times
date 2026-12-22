import React,{useEffect,useState} from 'react'
import './howie.css'

const stops=[['wander',5500],['sniff',4200],['lap',5200],['watch',3900],['play',3900],['watch',2800],['home',6400],['sit',7200]]
export default function Howie({frozen,spill,reduced}){
 const [i,step]=useState(0)
 useEffect(()=>{
  if(reduced||spill)return
  const t=setTimeout(()=>step(n=>(n+1)%stops.length),stops[i][1])
  return()=>clearTimeout(t)
 },[i,spill,reduced])
 const action=reduced?'sit':spill?'berry':frozen?(i%2?'sit':'wander'):stops[i][0]
 return <div className="howie" data-action={action} role="img" aria-label="Howie, a little beige Shorkie">
 <svg viewBox="0 0 100 85" stroke="#533e35" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="#dec19b">
 <ellipse cx="50" cy="79" rx="33" ry="4" stroke="none" fill="#37201933"/>
 <g className="howie-turn">
 <path className="howie-wag" d="M26 53Q15 19 3 42L9 39 4 47Q12 39 20 58" fill="#edcd9c"/>
 <g className="howie-breathe">
 {[23,37,56,68].map((x,n)=><g key={n} transform={'translate('+x+' 60)'}><path className={'howie-step foot'+n} d="M-7 0L-6 12Q-8 19 2 19Q12 19 7 12L6 0" fill="#ffe2b5"/></g>)}
 <path d="M17 62Q12 42 29 39L25 35Q32 34 39 38L36 33Q51 32 66 41L76 60 70 71 66 67Q60 75 52 70L49 74 43 69 36 73 32 68 25 72Z"/>
 <path d="M29 42Q22 44 22 51M44 41L39 44" stroke="#f9e3c4" fill="none"/>
 <g className="howie-sniff">
 <path d="M41 30Q44 -8 51 6L62 16 71 16Q92 -11 89 29"/>
 <path d="M47 23L50 10 59 20M73 20L85 10 84 25" fill="#f5b799" stroke="none"/>
 <path d="M43 22Q34 18 31 27L39 26Q27 28 29 36L36 33 31 42 39 40Q37 52 49 54L48 58 61 56Q69 63 79 55L89 55 87 50Q96 45 91 38L97 41 92 32 98 33Q95 23 86 25L91 21 81 23Q73 15 66 18L61 13 60 19Q51 12 43 22"/>
 <path d="M44 34Q50 29 57 33M76 33Q80 29 86 33" stroke="#fff0cc" fill="none" strokeWidth="4"/>
 <g className="howie-blink" fill="#38281f" stroke="none"><ellipse cx="51" cy="39" rx="3" ry="3.5"/><ellipse cx="80" cy="39" rx="3" ry="3.5"/></g>
 <path d="M41 51Q46 42 61 44Q66 40 72 44Q88 42 90 52L84 50 85 56 76 54Q70 60 61 56L56 59 54 55 45 57 48 52Z" fill="#ffe3b7" strokeWidth="1.8"/>
 <ellipse cx="66" cy="46" rx="5" ry="3.6" stroke="none" fill="#42302a"/>
 <path className="howie-tongue" d="M63 52Q66 65 70 52" strokeWidth="1.5" fill="#ed9391"/>
 </g></g></g></svg>
 </div>
}
