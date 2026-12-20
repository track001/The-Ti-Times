import DirectionIcon from './DirectionIcon.jsx';
import React,{useEffect,useRef,useState} from 'react';
import {COLS,ROWS,newGarden,gardenAction,ghostPiece,levelFor,PIECES} from './blockGarden.js';
import './entertainmentDigest.css';

export default function BlockGarden(){
 const [state,setState]=useState(newGarden);
 const boardRef=useRef(null);
 const action=a=>setState(s=>gardenAction(s,a));
 const level=levelFor(state.lines);
 useEffect(()=>{
  if(state.mode!=='playing')return;
  const timer=setInterval(()=>setState(s=>gardenAction(s,'down')),Math.max(220,700-(level-1)*65));
  const hidden=()=>{if(document.hidden)setState(s=>s.mode==='playing'?gardenAction(s,'toggle'):s)};
  document.addEventListener('visibilitychange',hidden);
  return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',hidden)}
 },[state.mode,level]);
 const ghost=ghostPiece(state),active=state.active;
 const at=(p,x,y)=>p?.cells.some(([a,b])=>p.x+a===x&&p.y+b===y);
 const keyboard=e=>{
  if(e.target!==e.currentTarget)return;
  const key={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'rotate',ArrowDown:'down',' ':'drop',p:'toggle',P:'toggle'}[e.key];
  if(key){e.preventDefault();action(key)}
 };
 return <aside className="panel block-garden" aria-label="Falling blocks mini game">
  <div className="block-garden-head"><h3>Falling blocks</h3><span>Mini arcade</span></div>
  <div className="block-garden-score"><span>Score <strong>{state.score}</strong></span><span>Rows <strong>{state.lines}</strong></span><span>Lv. <strong>{level}</strong></span></div>
  <div className="block-garden-board" ref={boardRef} role="group" aria-label="Falling blocks board. Arrow keys to move, up to rotate, space to drop, P to pause." tabIndex={0} onKeyDown={keyboard}>
   {state.board.flatMap((row,y)=>row.map((cell,x)=>{
    const filled=at(active,x,y)?active.color:cell,shadow=!filled&&at(ghost,x,y);
    return <i key={y*COLS+x} className={filled?'tile-'+filled:shadow?'tile-ghost':''} aria-hidden="true"/>;
   }))}
   {state.mode!=='playing'&&<div className="block-garden-cover"><strong>{state.mode==='over'?'Garden full':state.mode==='paused'?'Paused':'Ready to play?'}</strong><button type="button" onClick={()=>{action('toggle');boardRef.current?.focus({preventScroll:true})}}>{state.mode==='over'?'Play again':state.mode==='paused'?'Resume':'Play'}</button></div>}
  </div>
  <div className="block-garden-next"><span>Next</span><span className="block-next-pieces" aria-hidden="true">{(PIECES[state.queue[0]]?.cells||[]).map(([x,y])=><i key={x+','+y} className={'tile-'+PIECES[state.queue[0]].color} style={{gridColumn:x+1,gridRow:y+1}}/>)}</span></div>
  <div className="block-garden-controls">
   {[['left','left','Move block left'],['rotate','clockwise','Rotate block'],['right','right','Move block right'],['drop','down','Drop block']].map(([a,caption,label])=><button type="button" disabled={state.mode!=='playing'} key={a} aria-label={label} onClick={()=>action(a)}><DirectionIcon direction={caption} size={20}/></button>)}
  </div>
  <div className="block-garden-actions"><button type="button" disabled={state.mode!=='playing'} onClick={()=>action('toggle')}>Pause</button><button type="button" onClick={()=>action('new')}>Restart</button></div>
  <p>Fit the falling shapes into full rows to clear them.</p>
 </aside>
}
