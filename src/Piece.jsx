import React from 'react'
// Six original silhouettes on a 48-unit grid.
const outlines={
 p:'M14 36Q14 30 20 25L20 22A8 8 0 1 1 28 22V25Q34 30 34 36Z',
 r:'M12 35L15 30V19L11 16V7H17V12H21V7H27V12H31V7H37V16L33 19V30L36 35Z',
 b:'M13 35Q22 29 16 23Q11 17 24 6Q37 17 32 23Q26 29 35 35Z',
 q:'M14 35L9 13L18 20L17 9L24 18L31 9L30 20L39 13L34 35Z',
 k:'M14 35L15 29Q3 10 20 17L24 20L28 17Q45 10 33 29L34 35Z',
 n:'M10 35Q24 31 25 20L15 26Q10 28 7 21L16 10L15 5L23 9L28 5L29 10Q40 13 37 35Z'
}
export default function Piece({type,light}){
 const ink=light?'#28231e':'#100f13',line=light?ink:'#b9b3a9'
 return <svg aria-hidden="true" viewBox="0 0 48 48" style={{height:'1.16em',width:'1.16em',display:'block',pointerEvents:'none'}} stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" fill={light?'#fffdf1':'#353336'}>
 {type==='k'&&<path d="M24 5V19M19 10H29" strokeWidth="4"/>}
 <path d={outlines[type]}/>
 {type==='q'&&[[9,12],[17,8],[31,8],[39,12]].map(([x,y])=><circle key={x} cx={x} cy={y} r="2.3"/>)}
 {type==='n'&&<><circle cx="19" cy="15" r="1.7" stroke="none" fill={line}/><path d="M29 15Q35 22 31 30" stroke={line} fill="none"/></>}
 {type==='b'&&<path d="M28 13L23 20" stroke={line} strokeWidth="2.5"/>}
 {type==='r'&&<path d="M16 19H32" stroke={line}/>}
 {type!=='n'&&<path d={type==='p'?'M19 25H29':'M16 29H32'} stroke={line} strokeWidth="1.7"/>}
 <path d="M12 35H36L40 41V43H8V41Z"/><path d="M12 40H36" stroke={line} strokeWidth="1.3"/>
 </svg>
}
