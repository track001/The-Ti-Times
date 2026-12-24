import GoogleMark from './GoogleMark.jsx';
import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import {COLS,ROWS,cells,landing,newGame,action,tick} from './blockEngine.js';
import {subscribeAccount,getAccountSnapshot,signIn,helpUser,loadBlockScores,saveBlockScore,removeBlockScore} from './accountStorage.js';
import {beginGesture,moveGesture,holdGesture,endGesture,HOLD_MS} from './blockGesture.js';
import './entertainmentDigest.css';
import './blockArcade.css';
const KEY='ti-block-pending-v1';
const validAlias=s=>/^[A-Za-z0-9 _.-]{2,20}$/.test(s.trim());
const profileName=()=>{let m=helpUser()?.user_metadata||{},name=m.full_name||m.name||'Player';return typeof name==='string'&&!name.includes('@')?name:'Player'};
function pendingScore(){try{let p=JSON.parse(sessionStorage.getItem(KEY));return Number.isInteger(p?.score)&&p.score>0&&Number.isInteger(p.lines)?p:null}catch{return null}}
function Preview({type}){let occupied=type?cells({type,x:0,y:0,rot:0}):[];return <div className="bg-preview" aria-label={type?type+' piece':'Empty'}>{Array.from({length:16},(_,i)=><i key={i} data-block={occupied.some(([x,y])=>x===i%4&&y===Math.floor(i/4))?type:undefined}/>)}</div>}
function Scoreboard({pending,onSaved}){
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot),[rows,setRows]=useState([]),[mode,setMode]=useState('alias'),[alias,setAlias]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const owner=auth.user?.id,ready=auth.state==='signed-in'&&!auth.diningOnly;
 useEffect(()=>{let live=true;setRows([]);setMode('alias');setAlias('');setMessage('');if(ready){loadBlockScores().then(r=>{if(!live)return;let data=Array.isArray(r)?r:[];setRows(data);let own=data.find(r=>r.is_you);if(own){setMode(own.display_mode);setAlias(own.display_mode==='alias'?own.alias:'')}}).catch(()=>live&&setMessage('Could not load rankings.'))}return()=>{live=false}},[owner,ready]);
 async function save(e){e.preventDefault();if(!ready||!pending||busy||(mode==='alias'&&!validAlias(alias)))return;setBusy(true);setMessage('');try{const value=await saveBlockScore(mode,alias.trim(),pending);if(getAccountSnapshot().user?.id!==owner)return;onSaved();setMessage(Number(value)>pending.score?'Your higher score was retained.':'Score saved.');const r=await loadBlockScores();if(getAccountSnapshot().user?.id===owner)setRows(r)}catch{setMessage('Score could not be saved. Try again.')}finally{setBusy(false)}}
 async function remove(){if(!confirm('Remove your leaderboard entry?'))return;setBusy(true);try{await removeBlockScore();if(getAccountSnapshot().user?.id===owner)setRows(await loadBlockScores())}catch{setMessage('Could not remove entry.')}finally{setBusy(false)}}
 return <section className="bg-leader" aria-label="Falling blocks leaderboard"><h3>High scores</h3><p>Best run per player. Sign in to view and save scores. Your email stays private.</p>{pending&&<p><strong>Unsaved: {pending.score.toLocaleString()} pts</strong> · {pending.lines} lines</p>}{!ready?<button onClick={()=>signIn(false,{returnToTab:true})}><GoogleMark/>Sign in with Google</button>:<>{pending&&<form onSubmit={save}><fieldset><legend>Leaderboard name</legend><label><input type="radio" checked={mode==='alias'} onChange={()=>setMode('alias')}/> Alias</label><label><input type="radio" checked={mode==='google'} onChange={()=>setMode('google')}/> Google profile</label></fieldset>{mode==='alias'?<label>Gamer tag<input value={alias} onChange={e=>setAlias(e.target.value)} placeholder="Your gamer tag" maxLength={20} autoComplete="off" required/></label>:<p>Publish your Google name ({profileName()}) and profile picture, if available, to signed-in readers.</p>}<button disabled={busy||(mode==='alias'&&!validAlias(alias))}>Save score</button></form>}{rows.length?<div className="bg-table"><table><thead><tr><th>Rank</th><th>Player</th><th>Score</th><th>Lines</th></tr></thead><tbody>{rows.map(r=><tr key={r.rank}><td>{r.rank}</td><td>{r.avatar_url&&<img src={r.avatar_url} alt="" referrerPolicy="no-referrer" onError={e=>e.currentTarget.hidden=true}/>} {r.alias}{r.is_you?' (you)':''}</td><td>{Number(r.score).toLocaleString()}</td><td>{r.lines}</td></tr>)}</tbody></table></div>:<p>No scores yet.</p>}{rows.some(r=>r.is_you)&&<button disabled={busy} onClick={remove}>Remove my entry</button>}</>}{message&&<p role="status">{message}</p>}<small>Friendly arcade; browser-reported scores are not independently verified.</small></section>
}
export default function BlockGarden(){
 const [s,S]=useState(newGame),[open,O]=useState(()=>!!pendingScore()),[leader,L]=useState(()=>!!pendingScore()),[pending,P]=useState(pendingScore);
 const board=useRef(null),dialog=useRef(null),keys=useRef(new Map()),prev=useRef(0),frame=useRef(0),launch=useRef(null),gesture=useRef(null),holdTimer=useRef(null);
 const run=a=>S(v=>action(v,a));
 function cancelGesture(){window.clearTimeout(holdTimer.current);holdTimer.current=null;gesture.current=null}
 function clear(){keys.current.clear();cancelGesture()}
 function pause(){clear();S(v=>!v.paused&&!v.over?action(v,'pause'):v)}
 function start(){S(v=>v.over?action(newGame(),'pause'):v.paused?action(v,'pause'):v);board.current?.focus({preventScroll:true})}
 function remember(v){if(!v.score)return;let result={score:v.score,lines:v.lines};if(!pending||pending.score<result.score){P(result);try{sessionStorage.setItem(KEY,JSON.stringify(result))}catch{}}}
 useEffect(()=>{if(s.over)remember(s)},[s.over]);
 useEffect(()=>{if(open){dialog.current?.showModal();}return()=>{if(dialog.current?.open)dialog.current.close()}},[open]);
 useEffect(()=>{if(!open||leader){pause();return}function step(t){const dt=prev.current?Math.min(t-prev.current,100):0;prev.current=t;S(v=>{let next=v;for(const [a,k] of keys.current){if(t>=k.next){next=action(next,a);k.next=t+(a==='soft'?35:35)}}return tick(next,dt)});frame.current=requestAnimationFrame(step)}
 frame.current=requestAnimationFrame(step);const hidden=()=>{if(document.hidden)pause()},blur=()=>pause();document.addEventListener('visibilitychange',hidden);window.addEventListener('blur',blur);return()=>{cancelAnimationFrame(frame.current);prev.current=0;clear();document.removeEventListener('visibilitychange',hidden);window.removeEventListener('blur',blur)}},[open,leader]);
 const mapping={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'soft',ArrowUp:'cw',x:'cw',X:'cw',z:'ccw',Z:'ccw',' ':'hard',c:'hold',C:'hold',Shift:'hold',p:'pause',P:'pause',Escape:'pause'};
 const repeated=new Set(['left','right','soft']);
 function down(a){if(keys.current.has(a))return;run(a);if(repeated.has(a))keys.current.set(a,{next:performance.now()+(a==='soft'?35:145)})}
 function up(a){keys.current.delete(a)}
 function keydown(e){if(e.target!==board.current||e.ctrlKey||e.metaKey||e.altKey)return;const a=mapping[e.key];if(!a||a==='hold')return;e.preventDefault();if(e.repeat)return;down(a)}
 function keyup(e){if(e.target!==board.current)return;const a=mapping[e.key];if(a){e.preventDefault();up(a)}}
 function close(){pause();O(false);L(false);launch.current?.focus()}
 function showRanks(){pause();if(s.over)remember(s);L(true)}
 function applyGesture(actions){if(actions.length)S(v=>actions.reduce((q,a)=>action(q,a),v))}
 function touchStart(e){
  if(s.paused||s.over||gesture.current||e.button!==0||e.target.closest('button'))return;
  e.preventDefault();board.current?.focus({preventScroll:true});
  e.currentTarget.setPointerCapture(e.pointerId);
  gesture.current={id:e.pointerId,g:beginGesture(e.clientX,e.clientY,e.currentTarget.clientWidth/COLS)};
  holdTimer.current=window.setTimeout(()=>{const current=gesture.current;if(!current)return;const n=holdGesture(current.g);current.g=n.gesture;applyGesture(n.actions)},HOLD_MS);
 }
 function touchMove(e){const current=gesture.current;if(!current||current.id!==e.pointerId)return;e.preventDefault();const n=moveGesture(current.g,e.clientX,e.clientY);current.g=n.gesture;if(current.g.mode!=='pending'){window.clearTimeout(holdTimer.current);holdTimer.current=null}applyGesture(n.actions)}
 function touchEnd(e){const current=gesture.current;if(!current||current.id!==e.pointerId)return;e.preventDefault();const n=moveGesture(current.g,e.clientX,e.clientY);applyGesture([...n.actions,...endGesture(n.gesture)]);cancelGesture()}
 function touchCancel(e){if(gesture.current?.id===e.pointerId)cancelGesture()}
 const ghost=landing(s),cellSet=p=>new Set(cells(p).map(([x,y])=>y*COLS+x)),activeCells=cellSet(s.active),ghostCells=cellSet(ghost);
 return <aside className="panel block-garden bg-launch" aria-label="Falling blocks mini game"><div className="block-garden-head"><h3>Falling blocks</h3></div><div className="bg-launch-art" aria-hidden="true">{['T','I','O','S'].map(t=><Preview type={t} key={t}/>)}</div><button ref={launch} onClick={()=>{L(false);O(true)}}>Open arcade</button><button onClick={()=>{L(true);O(true)}}>High scores</button>{open&&createPortal(<dialog ref={dialog} className="bg-dialog" aria-label="Falling blocks arcade" onKeyDown={e=>{
 if(leader||e.ctrlKey||e.altKey||e.metaKey||mapping[e.key]!=='hold')return
 e.preventDefault();e.stopPropagation()
 if(!e.repeat&&!s.paused&&!s.over&&!s.held){run('hold');board.current?.focus({preventScroll:true})}
}} onCancel={e=>{e.preventDefault();close()}}><header><div><small>Block Garden</small><h2>Falling blocks</h2></div><button onClick={close} aria-label="Close arcade">Close</button></header>{leader?<><button onClick={()=>L(false)}>Back to game</button><Scoreboard pending={pending} onSaved={()=>{P(null);try{sessionStorage.removeItem(KEY)}catch{}}}/></>:<><div className="bg-stats"><span>Score <strong>{s.score.toLocaleString()}</strong></span><span>Lines <strong>{s.lines}</strong></span><span>Level <strong>{s.level}</strong></span></div><div className="bg-play"><div className="bg-side"><small>Hold</small><Preview type={s.hold}/><small>{s.held?'Used':'Ready'}</small></div><div className="bg-board" role="group" aria-label="Falling blocks board" tabIndex={0} ref={board} onKeyDown={keydown} onKeyUp={keyup} onBlur={clear} onPointerDown={touchStart} onPointerMove={touchMove} onPointerUp={touchEnd} onPointerCancel={touchCancel} onLostPointerCapture={touchCancel} onContextMenu={e=>e.preventDefault()} data-active-type={s.active.type} data-active-x={s.active.x} data-active-rot={s.active.rot} data-held={s.held}>
 {s.board.slice(ROWS-20).flatMap((r,i)=>r.map((v,x)=>{let y=i+ROWS-20,a=activeCells.has(y*COLS+x),g=!a&&!v&&ghostCells.has(y*COLS+x);return <i key={i*COLS+x} data-block={a?s.active.type:v||undefined} data-ghost={g||undefined} aria-hidden="true"/>}))}
 {s.event&&<div className="bg-flash" key={s.event.serial} aria-hidden="true"/>}{(s.paused||s.over)&&<div className="bg-cover"><strong>{s.over?'Garden full':s.started?'Paused':'Ready to play?'}</strong><button onClick={start}>{s.over?'Play again':s.started?'Resume':'Play'}</button>{s.over&&<button onClick={showRanks}>Save high score</button>}</div>}</div><div className="bg-side"><small>Next</small>{s.queue.slice(0,3).map((t,i)=><Preview type={t} key={i}/>)}</div></div>
 <div className="bg-bonus" role="status">{s.event?<><strong>{s.event.label}</strong> +{s.event.points.toLocaleString()}</>:null}</div>
 <div className="bg-controls">{[['left','Left','Move left'],['hold','Hold','Hold piece'],['right','Right','Move right'],['ccw','Rotate L','Rotate counterclockwise'],['soft','Down','Soft drop'],['cw','Rotate R','Rotate clockwise'],['hard','Drop','Hard drop']].map(([a,label,name])=><button key={a} data-action={a} disabled={s.paused||s.over||(a==='hold'&&s.held)} aria-label={name} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);board.current?.focus({preventScroll:true});down(a)}} onPointerUp={()=>up(a)} onPointerCancel={()=>up(a)} onLostPointerCapture={()=>up(a)} onClick={e=>{if(e.detail===0)run(a)}}>{label}</button>)}</div>
 <div className="bg-actions"><button disabled={s.over} onClick={()=>{clear();run('pause');board.current?.focus({preventScroll:true})}}>{s.paused?'Resume':'Pause'}</button><button onClick={()=>{if(s.started&&!s.over&&!confirm('Restart this run?'))return;clear();S(newGame())}}>Restart</button><button onClick={showRanks}>High scores</button></div><p className="bg-touch-hint">Drag left or right · Tap to rotate · Long press to hold · Drag down to soft drop.</p><details className="bg-key-guide"><summary>Keyboard controls</summary><p>Arrow keys move/rotate · Z or X rotate · Space drops · C or Shift holds once per piece · P pauses. Hold left/right/down to repeat.</p></details><details><summary>Scoring and bonuses</summary><p>Clear one to four rows, rotate a T-piece into tight corners for T-spins, chain clears for combos, and clear the entire board for a perfect-clear bonus. Difficult clears back-to-back earn extra points. Soft and hard drops also score. Gravity gradually speeds up every ten lines.</p></details></>}</dialog>,document.body)}</aside>
}
