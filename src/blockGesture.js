// A gesture is locked to one intent after the initial movement threshold.
// Distances are in CSS pixels so it behaves consistently on high-DPI phones.
export const HOLD_MS=430;
export function beginGesture(x,y,cell){return {x,y,cell:Math.max(10,cell),mode:'pending',steps:0}}
export function moveGesture(g,x,y){
 if(g.mode==='held'||g.mode==='cancelled')return {gesture:g,actions:[]};
 const dx=x-g.x,dy=y-g.y,threshold=Math.max(8,g.cell*.42);
 let mode=g.mode;
 if(mode==='pending'){
  if(Math.max(Math.abs(dx),Math.abs(dy))<threshold)return {gesture:g,actions:[]};
  mode=Math.abs(dx)>=Math.abs(dy)?'horizontal':dy>0?'down':'cancelled';
 }
 if(mode==='cancelled')return {gesture:{...g,mode},actions:[]};
 // Round to nearest column; vertical drag only soft drops, never rotates or hard drops.
 const target=mode==='horizontal'?Math.round(dx/g.cell):Math.max(g.steps,Math.round(dy/g.cell));
 const delta=Math.max(-20,Math.min(20,target-g.steps));
 const a=mode==='horizontal'?(delta<0?'left':'right'):'soft';
 return {gesture:{...g,mode,steps:g.steps+delta},actions:Array.from({length:Math.abs(delta)},()=>a)};
}
export function holdGesture(g){return g.mode==='pending'?{gesture:{...g,mode:'held'},actions:['hold']}:{gesture:g,actions:[]}}
export function endGesture(g){return g.mode==='pending'?['cw']:[]}
