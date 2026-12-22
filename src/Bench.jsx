import Piece from './Piece.jsx'
import React,{useEffect,useState} from 'react'
// R,L,U,D,F,B with white up, red right and green front. Rotate the
// entire frame by quarter turns, never permute individual sticker colors.
const colors=['#ff5945','#ff9b39','#f6fbff','#ffe64a','#2ec381','#308af0']
const orientations=[colors]
for(const [r,l,u,d,f,b] of orientations){
 for(const next of [[f,b,u,d,l,r],[r,l,f,b,d,u]]){
   if(!orientations.some(o=>o.every((c,i)=>c===next[i])))orientations.push(next)
 }
}
// Standard triggers, OLL and PLL. Start each cycle at its inverse scramble.
const sequences=[
 "R U R' U' F R U R' U' F' R U R' U R U2 R' R U R' U' R' F R2 U' R' U' R U R' F'",
 "F R U R' U' F' U R U2 R' U' R U' R' U R U' R U R U R U' R' U' R2",
 "U R U' R' F U R U' R' F' U2 R U R' U R U2 R' U' R2 U R U R' U' R' U' R' U R'",
 "R U2 R' U' R U' R' U F R U R' U' F' U2 R U R' F' R U R' U' R' F R2 U' R'"
]
let cycle=0,game=0
const games=[
 ['Bishop’s Opening','White','e2e4 e7e5 f1c4 b8c6 d1h5 g8f6 h5f7','e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#'],
 ['Dutch Defense','White','d2d4 f7f5 e2e4 g7g5 d1h5','d4 f5 e4 g5 Qh5#'],
 ['Bird’s Opening','Black','f2f4 e7e5 g2g4 d8h4','f4 e5 g4 Qh4#']
]
const square=(f,r)=>(8-Number(r))*8+f.charCodeAt(0)-97
function solve(seq){
 const turns=seq.split(' ').flatMap(token=>Array.from({length:token.endsWith('2')?2:1},()=>['RUF'.indexOf(token[0]),token.endsWith("'")?1:-1]))
 return Array.from({length:turns.length+1},(_,step)=>frame(turns.slice(step).reverse().map(([axis,dir])=>[axis,-dir])))
}
function turn(stickers,[axis,dir]){
 const a=(axis+1)%3,b=(axis+2)%3
 for(const {p,n} of stickers)if(p[axis]===1)for(const v of [p,n]) [v[a],v[b]]=[-dir*v[b],dir*v[a]]
}
function frame(moves){
 let stickers=[]
 for(let face=0;face<6;face++)for(let i=0;i<9;i++){
 let j=face>>1,n=[0,0,0];n[j]=face%2?-1:1;let p=n.slice();p[(j+1)%3]=i%3-1;p[(j+2)%3]=Math.floor(i/3)-1;stickers.push({p,n,color:face})}
 for(const move of moves)turn(stickers,move)
 return stickers.filter(s=>s.n.includes(1))
}
const puzzles=sequences.map(solve)
let lastDigit=-1
function nextTime(){
 const digit=(lastDigit+1+Math.floor(Math.random()*9))%10
 lastDigit=digit
 return (910+Math.floor(Math.random()*9)*10+digit)*10
}
export default function Bench({chess,onFinish}){
 const [[opening,side,line,san]]=useState(()=>games[chess?game++%3:0])
 const [round]=useState(()=>chess?0:cycle++)
 const frames=puzzles[round%puzzles.length]
 const palette=orientations[round%orientations.length]
 const [duration]=useState(()=>chess?line.split(" ").length*2000:nextTime())
 const [elapsed,S]=useState(0)
 const step=elapsed/duration*30,done=elapsed===duration
 useEffect(()=>{
  const start=performance.now()+1050
  let id
  function draw(t){
   const ms=Math.min(duration,Math.max(0,t-start))
   S(ms)
   if(ms<duration)id=requestAnimationFrame(draw)
   else onFinish(true)
  }
  id=requestAnimationFrame(draw)
  return()=>{cancelAnimationFrame(id);onFinish(false)}
 },[duration,chess,onFinish])
 if(chess){let b=Array.from('♜♞♝♛♚♝♞♜'+'♟'.repeat(8)+' '.repeat(32)+'♙'.repeat(8)+'♖♘♗♕♔♗♘♖')
 const moves=line.split(' '),n=Math.min(moves.length,Math.floor(elapsed/2000))
 let from,to
 for(const [f,r,t,u] of moves.slice(0,n)){from=square(f,r);to=square(t,u);b[to]=b[from];b[from]=' '}
 const history=san.split(' ').slice(0,n)
 return <><div className="move-card" aria-label="Chess scoresheet">
 <div>{opening} · {n===moves.length?'Retriever wins by mate':n?'Move '+Math.ceil(n/2):'Starting Position'}</div>
 {['White','Black'].map((color,j)=><div key={color} className="score-line" data-side={color}>
 <strong>{color} · {side===color?'Retriever':'Maltese'}</strong>
 {[0,1,2,3].map(r=>{const ply=2*r+j;return <span key={ply} data-new={ply===n-1}>{history[ply]&&<><small>{r+1}.</small>{history[ply]}</>}</span>})}</div>)}
 </div><div className="cafe-chess"><div className="cafe-board">{b.map((_,i)=><i key={i} style={{background:i===to?'#9ac569':i===from?'#ffd672':(i+Math.floor(i/8))%2?'#774632':'#ffdeb1'}}/>)}</div>{b.map((piece,i)=>{
 if(piece===' ')return null
 const rank=Math.floor(i/8),light='♙♖♘♗♕♔'.includes(piece)
 return <b key={i} style={{left:45+(i%8-3.5)*(8.4+rank*.34),top:1+rank*4.05,color:light?'#fff1cd':'#241b21',fontSize:10+rank*.42,zIndex:rank+2}}><Piece light={light} type={'prnbqk'[(light?'♙♖♘♗♕♔':'♟♜♞♝♛♚').indexOf(piece)]}/></b>
 })}</div></>}
 return <><output className="cube-clock" aria-live="off" data-finished={done} aria-label="Cube time in seconds">{(Math.floor(elapsed/10)/100).toFixed(2)} s</output>
 {done&&<span className="solve-heart" aria-hidden="true">♥</span>}<div className="tiny-book">≋<br/>≋</div><svg className="tiny-cube" viewBox="-18 -18 36 36">{frames[done?frames.length-1:Math.floor(elapsed*(frames.length-1)/duration)].map(({p,n,color},i)=>{
 const j=n.indexOf(1),a=(j+1)%3,b=(j+2)%3
 const points=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{let q=p.slice();q[j]=1.5;q[a]+=u*.49;q[b]+=v*.49;return [(q[0]-q[2])*5,(q[0]+q[2])*2.5-q[1]*5].join(',')}).join(' ')
 return <polygon key={i} points={points} fill={palette[color]} stroke="#191826" strokeWidth=".6"/>})}</svg></>
}
