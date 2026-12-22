import React,{useEffect,useState} from 'react'
const colors=['#ff5945','#ff9b39','#f6fbff','#ffe64a','#308af0','#2ec381']
const moves=Array.from('RUFURFFURUFURFRUFRUFRUFURFRUFR').map((x,i)=>['RUF'.indexOf(x),i%4===1?-1:1])
function turn(stickers,[axis,dir]){
 const a=(axis+1)%3,b=(axis+2)%3
 for(const {p,n} of stickers)if(p[axis]===1)for(const v of [p,n]) [v[a],v[b]]=[-dir*v[b],dir*v[a]]
}
function frame(step){
 let stickers=[]
 for(let face=0;face<6;face++)for(let i=0;i<9;i++){
 let j=face>>1,n=[0,0,0];n[j]=face%2?-1:1;let p=n.slice();p[(j+1)%3]=i%3-1;p[(j+2)%3]=Math.floor(i/3)-1;stickers.push({p,n,color:colors[face]})}
 for(const move of moves.slice(0,30-step))turn(stickers,move)
 return stickers.filter(s=>s.n.includes(1))
}
const frames=Array.from({length:31},(_,i)=>frame(i))
export default function Bench({chess}){
 const [step,S]=useState(0)
 useEffect(()=>{const start=performance.now()+1050;let id;function draw(t){let n=Math.max(0,Math.min(30,Math.floor((t-start)/300)));S(n);if(n<30)id=requestAnimationFrame(draw)}id=requestAnimationFrame(draw);return()=>cancelAnimationFrame(id)},[])
 if(chess){let b=Array.from('♜♞♝♛♚♝♞♜'+'♟'.repeat(8)+' '.repeat(32)+'♙'.repeat(8)+'♖♘♗♕♔♗♘♖')
 for(let [when,a,z] of [[4,52,36],[10,12,28],[16,62,45],[22,1,18]])if(step>=when){b[z]=b[a];b[a]=' '}
 return <div className="tiny-board">{b.map((piece,i)=><span key={i} style={{background:(i+Math.floor(i/8))%2?'#966549':'#ffe9bb',color:'♙♖♘♗♕♔'.includes(piece)?'white':'#201625'}}>{piece}</span>)}</div>}
 return <><div className="tiny-book">≋<br/>≋</div><svg className="tiny-cube" viewBox="-18 -18 36 36">{frames[step].map(({p,n,color},i)=>{
 const j=n.indexOf(1),a=(j+1)%3,b=(j+2)%3
 const points=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{let q=p.slice();q[j]=1.5;q[a]+=u*.49;q[b]+=v*.49;return [(q[0]-q[2])*5,(q[0]+q[2])*2.5-q[1]*5].join(',')}).join(' ')
 return <polygon key={i} points={points} fill={color} stroke="#191826" strokeWidth=".6"/>})}</svg></>
}
