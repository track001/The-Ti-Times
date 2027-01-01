import React from 'react'
import { MessageCircle, ShoppingCart, ListChecks, Calendar, Heart, Users, Wallet, Gift, Briefcase, Clock, RefreshCw, Search } from 'lucide-react'
const symbols = { MessageCircle, ShoppingCart, ListChecks, Calendar, Heart, Users, Wallet, Gift, Briefcase, Clock, RefreshCw, Search }

function ParkPortrait({white}){
 return <svg aria-hidden="true" x="-44" y="-35" width="88" height="64" viewBox="0 0 88 64" overflow="visible" fill="var(--fur)" stroke="var(--ink)" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
 <ellipse cx="44" cy="32" rx="32" ry="26" stroke="none"/>
 {white?<g>
   <path d="M24 58 Q9 51 13 35 Q14 29 17 24 L10 23 Q5 22 6 16 L8 6 Q10 1 15 3 L25 11 Q33 6 39 9 Q45 6 55 10 L62 3 Q66 0 70 4 L79 14 Q83 22 72 24 Q74 28 75 35 Q79 50 65 58" stroke="none"/>
   <path fill="none" d="M21 55 Q13 50 13 42 M13 37 Q13 32 17 26 M14 23 Q5 25 6 16 Q4 10 9 8 Q10 1 16 5 L23 10 M19 15 Q24 9 31 9 M37 9 Q44 6 53 10 M57 10 Q60 1 67 4 Q72 2 74 9 Q85 21 70 23 M72 28 Q76 33 75 38 M75 44 Q75 51 67 55"/>
  </g>:<>
   <path d="M21 56 Q10 46 15 30 L17 26 L24 16 Q41 4 63 16 L71 29 Q80 47 67 56" stroke="none"/>
   <path d="M21 55 Q9 45 17 26 M23 16 Q42 2 64 16 M71 29 Q80 45 67 55" fill="none"/>
   {[false,true].map(right=><g key={String(right)} transform={right?'translate(88 0) scale(-1 1)':undefined}>
    <path  d={right?'M24 16 C15 13 12 0 3 6 C-6 16 7 30 18 29':'M24 16 C16 12 17 0 7 3 C-5 8 2 26 17 26'}/>
   </g>)}
  </>}
 <path d="M22 54Q43 66 67 54" strokeWidth="3" fill="var(--fur)"/>
 <g fill="var(--ink)" stroke="none"><circle cx="32" cy="31" r="2.6"/><circle cx="56" cy="31" r="2.6"/><ellipse cx="44" cy="36" rx="3.4" ry="2.4"/></g>
 <path d="M44 37v3q-4 6-8 1m8-1q4 6 8 1" strokeWidth="2.2" fill="none"/>
 <path d="M25 39h4m30 0h4" stroke="#ef9a9b" strokeWidth="4"/>
 </svg>
}


function Puppy({white,close}){
 return <g transform={white?'translate(89 56)':'translate(231 56) scale(-1 1)'} style={{'--fur':white?'#fffaf3':'#e5b176','--ink':'#402d2a'}}>
  <g className={close?'pair-cuddle':''}>
   <g fill="var(--fur)" stroke="var(--ink)" strokeWidth="3">
    <path d="M-22 46Q-42 60-47 42Q-49 30-40 29Q-35 38-22 32Z"/>
    <path d="M-20 9Q-37 38-24 55Q-14 64 5 57Q30 64 25 36L17 10Z"/>
    <ellipse cx="-16" cy="55" rx="12" ry="9"/><ellipse cx="17" cy="55" rx="12" ry="9"/>
    <path d="M-20 17Q0 26 20 17L21 25Q0 34-22 25Z" fill={white?'#ef97a7':'#8ac4cf'}/>
    <path d="M-21 29Q-22 46-9 46Q0 43-8 32"/>
    <g className="pair-paw"><path d="M12 29Q25 31 36 22C48 15 54 29 42 36Q25 48 14 41"/></g>
   </g>
   <g className="pair-head"><ParkPortrait white={white}/></g>
  </g>
 </g>
}

function Prop({kind}){
 const Icon=symbols[kind]||MessageCircle
 if(kind==='ShoppingCart')return <g className="pair-give" stroke="#523a32" strokeWidth="2.5">
  <path d="M143 85l-6-22q1-11 10-6l10 24" fill="#edb670"/>
  <path d="M160 84q-9-28 8-18q10-25 12 4q15-2-4 16" fill="#a3d68a"/>
  <path fill="#f4d2a4" d="M135 78h50l-4 36h-42Z"/>
  <path fill="none" d="M149 85q11 23 22 0"/>
 </g>
 if(kind==='Calendar'||kind==='Wallet')return <g stroke="#503638" strokeWidth="2.4">
  <rect x="134" y="69" width="52" height="44" rx="7" fill="#fff2db"/>
  <path fill="#ee9a91" d="M134 83v-7q0-7 7-7h38q7 0 7 7v7Z"/>
  <path d="M145 65v9m30-9v9"/>
  {[144,155,166,177].map(x=><path key={x} d={'M'+x+' 91v1m0 10v1'} strokeWidth="4" stroke="#948375"/>)}
  <circle className="pair-check" cx="166" cy="102" r="6" fill="none" stroke="#31866c"/>
  {kind==='Wallet'&&<g className="pair-give"><circle cx="138" cy="109" r="12" fill="#ffcf6c"/><path d="M138 102v14m4-11h-6q-5 4 1 4h2q6 4-5 4" fill="none"/></g>}
 </g>
 if(kind==='MessageCircle'||kind==='Users')return <g fill="#f7ead4">
  <path className="pair-say" d="M134 14h26a10 10 0 0 1 0 20h-17l-10 7 2-7a10 10 0 0 1-1-20"/>
  <path className="pair-reply" fill="#a9dfcf" d="M161 42h23a10 10 0 0 1 0 20l3 7-12-7h-14a10 10 0 0 1 0-20"/>
  <path d="M138 24h18" stroke="#71555c" strokeWidth="3" strokeDasharray="1 7"/>
  <path className="pair-check" d="M165 51l5 5 9-9" fill="none" stroke="#36594f" strokeWidth="3"/>
 </g>
 return <g className="pair-give">
  <rect x="137" y="69" width="46" height="43" rx="10" fill="#fff1da" stroke="#513c38" strokeWidth="2.4"/>
  <Icon x={145} y={75} size={30} color="#714655" strokeWidth={1.8}/>
  {['ListChecks','ShoppingCart','Briefcase','Search','RefreshCw'].includes(kind)&&<g className="pair-check"><circle cx="180" cy="108" r="10" fill="#98e3ba"/><path d="M175 108l4 4 6-8" fill="none" stroke="#314f45" strokeWidth="2.8"/></g>}
 </g>
}

export function PuppyScene({kind,money=false}){
 const close=money||kind==='Heart'
 return <svg className="pair-scene" viewBox="0 0 320 136" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
  <ellipse cx="160" cy="118" rx="118" ry="10" fill="#100e16" opacity=".32"/>
  <Puppy white close={close}/><Puppy close={close}/>
  {close&&<g className="pair-love"><Heart x={149} y={3} size={22} stroke="#ffb5bc" fill="#f89ca9"/>
    <path d="M121 89Q150 113 184 88M199 89Q170 106 138 82" fill="none" stroke="#402d2a" strokeWidth="17"/>
    <path d="M121 89Q150 113 184 88" fill="none" stroke="#fffaf3" strokeWidth="12"/>
    <path d="M199 89Q170 106 138 82" fill="none" stroke="#e5b176" strokeWidth="12"/>
  </g>}
  {money&&<g className="pair-talk"><Prop kind="MessageCircle"/></g>}
  {money?<g className="pair-budget"><Prop kind="Wallet"/></g>:!close&&<Prop kind={kind}/>}
 </svg>
}

export default function DialoguePair({cue}){
 if (!Array.isArray(cue)||cue.length!==3) return null
 const kind=Object.hasOwn(symbols,cue[0])?cue[0]:'MessageCircle'
 return <><PuppyScene kind={kind}/><div className="pd-pair">{['Ti','Cameron'].map((name,i)=>
   <div className="pd-role" key={name}><p><strong>{name}</strong>{cue[i+1]}</p></div>)}</div></>
}
