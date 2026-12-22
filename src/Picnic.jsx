import React from 'react'
function Steam(){return <g fill="none" stroke="#fff9ee" strokeWidth="2.3" strokeLinecap="round">{[61,72,83].map((x,i)=><path key={i} className="warm-wisp" style={{animationDelay:-i*.6+'s'}} d={'M'+x+' 48q-6 -5 0 -11t0 -12'}/>)}</g>}
function Berry(){return <g><path d="M0 -6C-10 -12 -10 2 0 9C10 2 10 -12 0 -6" fill="#ed3647" stroke="#ae2734"/><path d="M-4 -2l1 2M3 -3l1 2M0 3v2" stroke="#ffe9a5" strokeWidth="1.4"/></g>}
function Bowl({rib}){return <>
 <path d="M31 54Q36 88 72 85Q108 87 113 54Z" fill={rib?'#dea546':'#fff2dd'} stroke="#5d3825" strokeWidth="2"/>
 <ellipse cx="72" cy="54" rx="41" ry="13" fill={rib?'#fff3ce':'#c7280c'} stroke={rib?'#995617':'#ff9b43'} strokeWidth="3"/>
 {rib?<>{Array.from({length:32},(_,i)=><ellipse key={i} cx={44+(i*17)%57} cy={41+i%7} rx="4" ry="2" fill="#fff8e6"/>)}{[0,1,2].map(i=><g key={i} transform={'translate('+(40+i*4)+' '+(31+i*10)+') rotate('+(i%2?5:-4)+')'}><path d="M0 2Q17 -6 59 2L56 13Q30 9 1 14Z" fill="#8d4020" stroke="#51240f"/>{[10,26,44].map(x=><g key={x}><ellipse cx={x} cy="6" rx="4" ry="3.6" fill="#ffd9a3"/><circle cx={x} cy="6" r="1.7" fill="#a95d40"/><path d={'M'+(x+7)+' 2l-3 8'} stroke="#421907" strokeWidth="2"/></g>)}</g>)}{Array.from({length:15},(_,i)=><ellipse key={i} cx={46+(17*i)%54} cy={32+7*i%28} rx="2.4" ry="1.6" fill="#98dc50" stroke="#458433"/>)}</>:<><Steam/>{Array.from({length:8},(_,i)=><rect key={i} x={38+i%4*17} y={45+Math.floor(i/4)*10} width="16" height="7" rx="3.5" fill="#ff9251" stroke="#ed4816" transform={'rotate('+(i%2?18:-12)+' '+(46+i%4*17)+' 53)'}/>)}<text x="72" y="77" textAnchor="middle" fill="#b52e17" fontSize="10" fontWeight="bold">Tong Tong</text></>}
 {[0,1].map(i=><g key={i} transform={i?'translate(144 0) scale(-1 1)':''}><g className="chop-lift" style={{animationDelay:i?'.62s':'0s'}}><path d="M16 16L54 46M20 12L57 43" stroke="#663b22" strokeWidth="2.5"/><path d="M55 45q5 6 1 13" stroke={rib?'#713016':'#ff7631'} strokeWidth="7" strokeLinecap="round"/></g></g>)}
 </>}
function Glass({hot,coffee,him}){return <g>
 {hot&&<g transform="translate(-72 -17)"><Steam/></g>}
 <path d="M-18 27L-14 77Q0 81 14 77L18 27Z" fill={hot?'#f9ecdc':'#d9f7ff44'} stroke="#fffcf0" strokeWidth="2"/>
 <g className={!coffee?(him?'big-sip':'tiny-sip'):''}>
 <path d="M-16 32H16L12 76H-12Z" fill={coffee?(hot?'#f4dfbd':'#e9c399'):'#fff2e1'}/>
 {coffee&&!hot&&[-9,1,8].map((x,i)=><rect key={i} x={x-4} y={32+i%2*8} width="9" height="9" rx="2" fill="#fff7dd99" stroke="#e9d3a7"/> )}
 {!coffee&&<>{[-7,6,-4,5].map((x,i)=><g key={i} transform={'translate('+x+' '+(39+i*10)+') scale(.72)'}><Berry/></g>)}{him&&<path d="M-14 34Q2 30 14 35L10 54 7 37 -6 42 -9 58 -12 39M-13 50L13 58 -11 67 9 73" stroke="#5b2c18" strokeWidth="3.6" fill="none" strokeLinejoin="round"/>}</>}
 </g>
 {coffee&&<path d="M-15 34Q-5 41 0 34T15 34V39Q4 46 0 40T-15 39Z" fill="#fff4dc"/>}
 {hot?<path d="M-19 24H19V31H-19ZM-16 43H16L14 63H-14Z" fill="#825232"/>:<path d="M-18 28H18M1 31L-6 9" stroke="#f1fff6" strokeWidth="3"/>}
 <text y="53" fill={hot?'white':'#402322'} textAnchor="middle" fontSize={coffee?4.9:7} fontWeight="bold">{coffee?(hot?'Irish cream':'Iced vanilla'):'COATI'}</text>{coffee&&<text y="59" textAnchor="middle" fontSize="4.8" fill={hot?'white':'#402322'}>{hot?'breve':'breve latte'}</text>}
 </g>}
function MedicineBall(){
 return <g className="medicine-ball">
  <g transform="translate(-72 -17)"><Steam/></g>
  <path d="M-17 29H17L13 77Q0 81 -13 77Z" fill="#fffcf3" stroke="#463429" strokeWidth="1.5"/>
  <path d="M-19 30V26H-16V22H15L17 26H19V30Z" fill="#fdfcf8" stroke="#45392e"/>
  <path d="M-17 39H17L15 66H-15Z" fill="#cc9b60" stroke="#976638"/>
  <circle cy="49" r="9.4" fill="#006241" stroke="white"/>
  <g stroke="white" strokeWidth="1.1" fill="none" strokeLinecap="round">
   <circle cy="48" r="2.1" fill="white"/>
   <path d="M-4 44L-2 46 0 42 2 46 4 44M-1 50Q-4 52 -2 56M1 50Q4 52 2 56"/>
   {[-1,1].map(k=><path key={k} transform={'scale('+k+' 1)'} d="M3 46Q4 51 7 47M4 49Q5 52 7 50M4 52L6 53"/>)}
  </g>
  <g fontSize="4.5" fontWeight="bold" textAnchor="middle" fill="#123d2d"><text y="64">STARBUCKS</text><text y="71" fontSize="4">Medicine Ball</text></g>
  <g className="tea-tag"><path d="M14 28Q26 25 24 52" fill="none" stroke="#fff9e2" strokeWidth="1.6"/>
   <path d="M18 54L22 50H26L30 54V65H18Z" fill="#e1ed8c" stroke="#38563d"/><text x="24" y="61" fontSize="5" fontWeight="bold" textAnchor="middle" fill="#214a35">TEA</text>
  </g>
 </g>
}
export default function Picnic({kind,label,tea}){
 return <svg className="picnic" viewBox="0 0 144 94" role="img" aria-label={label}>
 {kind<2?<Bowl rib={kind===1}/>: (tea?[1]:[0,1]).map(i=><g key={i} transform={'translate('+(i?108:36)+' 0)'}><g className={'sip-motion '+(i?'his-cup':'her-cup')}>
 {tea?<MedicineBall/>:kind===2?<g transform="translate(0 5) scale(.9) rotate(-4 0 55)">
 <path d="M-26 48Q-29 34 -18 32Q-10 28 3 31Q22 28 25 37Q30 42 25 63Q23 75 11 74L-17 74Q-29 72 -26 48" fill="#fff8e8" stroke="#ce9865" strokeWidth="1.6"/>
 <path d="M-25 45Q-18 40 -9 44Q-2 39 7 43Q18 40 25 44L24 61Q18 66 9 62Q0 69 -11 63Q-21 68 -25 62Z" fill="#ffe8d7"/>
 {[-15,0,15].map((x,j)=><g key={x} transform={'translate('+x+' 53) scale(.98 1.17)'}>{!(i&&j===2)&&<Berry/>}</g>)}
 <path d="M-23 42Q-18 39 -14 42M-21 67Q-5 71 18 67" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round"/>
 </g>:<g className={kind===3&&i?'coati-tip':''}><Glass hot={kind===4&&!!i} coffee={kind===4} him={!!i}/></g>}</g></g>)}
 {kind===2&&<><g transform="translate(121.5 51)"><g className="berry-drop"><Berry/></g></g>
 <g transform="translate(132 98)"><g className="landed-fruit"><Berry/></g><g className="berry-splat"><path d="M-23 1L-10 -3 -17 -15 -4 -7 3 -21 7 -7 23 -15 15 -3 26 2Z" fill="#ffd78b" stroke="#663125" strokeWidth="1.4"/><ellipse rx="16" ry="4" fill="#ef4851"/><circle cx="-21" cy="-9" r="2" fill="#f04c61"/><circle cx="19" cy="-12" r="3" fill="#f04c61"/><text y="-8" textAnchor="middle" fontSize="13" fontWeight="900" fontStyle="italic" fill="#fff4c8" stroke="#572819" strokeWidth="3" paintOrder="stroke">SPLAT!</text></g></g></>}
 {kind===3&&<g transform="translate(123 61)"><g className="loose-berry"><Berry/></g></g>}
 {kind===3&&<text className="sip-wow" x="-20" y="19" fill="#fff6c5" stroke="#552e1b" strokeWidth="3" paintOrder="stroke" fontWeight="bold" fontSize="19">?!</text>}
 </svg>
}
