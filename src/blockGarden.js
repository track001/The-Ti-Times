// An original 8-by-12 falling-shape garden, with mixed-size pieces.
export const COLS=8,ROWS=12;
export const PIECES=[
 {cells:[[0,0],[1,0]],color:'gold'},
 {cells:[[0,0],[0,1],[1,1]],color:'rose'},
 {cells:[[0,0],[1,0],[2,0]],color:'blue'},
 {cells:[[0,0],[1,0],[0,1],[1,1]],color:'sage'},
 {cells:[[1,0],[0,1],[1,1],[2,1],[1,2]],color:'lilac'},
 {cells:[[0,0],[0,1],[0,2],[1,2],[2,2]],color:'peach'},
 {cells:[[0,0],[1,0],[1,1],[2,1]],color:'teal'}
];
const normalize=cells=>{const x=Math.min(...cells.map(c=>c[0])),y=Math.min(...cells.map(c=>c[1]));return cells.map(([a,b])=>[a-x,b-y])};
const blank=()=>Array(COLS).fill(null);
function piece(index){const shape=PIECES[index];return {...shape,cells:shape.cells.map(c=>[...c]),x:Math.floor((COLS-Math.max(...shape.cells.map(c=>c[0]))-1)/2),y:0}}
function bag(random){const b=PIECES.map((_,i)=>i);for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.max(0,Math.min(.999999999,random()))*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
export function newGarden(random=Math.random){
 const queue=bag(random),active=piece(queue.shift());
 return {board:Array.from({length:ROWS},blank),active,queue,score:0,lines:0,mode:'idle'};
}
export function fits(board,p){
 return p.cells.every(([dx,dy])=>{const x=p.x+dx,y=p.y+dy;return x>=0&&x<COLS&&y>=0&&y<ROWS&&!board[y][x]});
}
export function ghostPiece(state){if(!state.active)return null;let p={...state.active};while(fits(state.board,{...p,y:p.y+1}))p.y++;return p}
export function clearRows(board){
 const remaining=board.filter(row=>row.some(cell=>!cell)),lines=ROWS-remaining.length;
 return {board:[...Array.from({length:lines},blank),...remaining],lines};
}
function lock(s,random){
 if(!fits(s.board,s.active))return {...s,mode:'over',active:null};
 const board=s.board.map(row=>[...row]);
 s.active.cells.forEach(([dx,dy])=>{board[s.active.y+dy][s.active.x+dx]=s.active.color});
 const cleared=clearRows(board),queue=[...s.queue];
 if(!queue.length)queue.push(...bag(random));
 const active=piece(queue.shift());
 if(!queue.length)queue.push(...bag(random));
 const score=s.score+5+cleared.lines*cleared.lines*100,lines=s.lines+cleared.lines;
 const playable=fits(cleared.board,active);
 return {...s,board:cleared.board,queue,score,lines,active:playable?active:null,mode:playable?'playing':'over'};
}
export function gardenAction(s,action,random=Math.random){
 if(action==='new')return {...newGarden(random),mode:'playing'};
 if(action==='toggle'){
  if(s.mode==='over')return {...newGarden(random),mode:'playing'};
  return {...s,mode:s.mode==='playing'?'paused':'playing'};
 }
 if(s.mode!=='playing'||!s.active)return s;
 const p=s.active;
 if(action==='left'||action==='right'){
  const moved={...p,x:p.x+(action==='right'?1:-1)};
  return fits(s.board,moved)?{...s,active:moved}:s;
 }
 if(action==='rotate'){
  const cells=normalize(p.cells.map(([x,y])=>[-y,x]));
  for(const shift of [0,-1,1,-2,2]){
   const moved={...p,x:p.x+shift,cells};if(fits(s.board,moved))return {...s,active:moved}
  }
  return s;
 }
 if(action==='drop')return lock({...s,active:ghostPiece(s)},random);
 if(action==='down'){
  const moved={...p,y:p.y+1};
  return fits(s.board,moved)?{...s,active:moved}:lock(s,random);
 }
 return s;
}
export function levelFor(lines){return Math.floor(lines/5)+1}
