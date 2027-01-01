import React from 'react'
import { MessageCircle, ShoppingCart, ListChecks, Calendar, Heart, Users, Wallet, Gift, Briefcase, Clock, RefreshCw, Search } from 'lucide-react'
const symbols = { MessageCircle, ShoppingCart, ListChecks, Calendar, Heart, Users, Wallet, Gift, Briefcase, Clock, RefreshCw, Search }

function ParkPortrait({white}){
 return <svg aria-hidden="true" width="64" height="44" viewBox="0 0 88 60" fill="var(--fur)" stroke="var(--ink)" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
 {white?<g>
   <path d="M24 58 Q9 51 13 35 Q14 29 17 24 L10 23 Q5 22 6 16 L8 6 Q10 1 15 3 L25 11 Q33 6 39 9 Q45 6 55 10 L62 3 Q66 0 70 4 L79 14 Q83 22 72 24 Q74 28 75 35 Q79 50 65 58" stroke="none"/>
   <path fill="none" d="M21 55 Q13 50 13 42 M13 37 Q13 32 17 26 M14 23 Q5 25 6 16 Q4 10 9 8 Q10 1 16 5 L23 10 M19 15 Q24 9 31 9 M37 9 Q44 6 53 10 M57 10 Q60 1 67 4 Q72 2 74 9 Q85 21 70 23 M72 28 Q76 33 75 38 M75 44 Q75 51 67 55"/>
  </g>:<>
   <path d="M21 56 Q10 46 15 30 L17 26 L24 16 Q41 4 63 16 L71 29 Q80 47 67 56" stroke="none"/>
   <path d="M21 55 Q9 45 17 26 M22 17 Q40 3 64 16 M71 29 Q80 45 67 55" fill="none"/>
   {[false,true].map(right=><g key={String(right)} transform={right?'translate(88 0) scale(-1 1)':undefined}>
    <path  d={right?'M24 16 C15 13 12 0 3 6 C-6 16 7 30 18 29':'M24 16 C16 12 17 0 7 3 C-5 8 2 26 17 26'}/>
   </g>)}
  </>}
 <g fill="var(--ink)" stroke="none"><circle cx="32" cy="31" r="2.6"/><circle cx="56" cy="31" r="2.6"/><ellipse cx="44" cy="36" rx="3.4" ry="2.4"/></g>
 <path d="M44 37v3q-4 6-8 1m8-1q4 6 8 1" strokeWidth="2.2" fill="none"/>
 <path d="M25 39h4m30 0h4" stroke="#ef9a9b" strokeWidth="4"/>
 </svg>
}

export default function DialoguePair({cue}){
 if (!Array.isArray(cue) || cue.length!==3) return null
 const Icon=Object.hasOwn(symbols,cue[0])?symbols[cue[0]]:MessageCircle
 return <div className="pd-pair">{['Ti','Cameron'].map((name,i)=>
   <div className="pd-role" key={name}>
     <span className="pd-pup" aria-hidden="true"><ParkPortrait white={!i}/><Icon size={19}/></span>
     <p><strong>{name}</strong>{cue[i+1]}</p>
   </div>)}</div>
}
