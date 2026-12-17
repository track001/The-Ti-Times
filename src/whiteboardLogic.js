export const BOARD_WIDTH=1280;
export const BOARD_HEIGHT=800;
export const PAPER='#ffffff';
export const DEFAULT_COLOR='#202735';
export const validColor=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
export const emptyDrawing=()=>({version:1,past:[],future:[]});
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function brushWidth(value){const n=Number(value);return Number.isFinite(n)?clamp(Math.round(n),1,48):8}
export function canvasPoint(clientX,clientY,rect){
 if(!rect||rect.width<=0||rect.height<=0||!Number.isFinite(clientX)||!Number.isFinite(clientY))return null;
 return [Math.round(clamp((clientX-rect.left)*BOARD_WIDTH/rect.width,0,BOARD_WIDTH)*10)/10,Math.round(clamp((clientY-rect.top)*BOARD_HEIGHT/rect.height,0,BOARD_HEIGHT)*10)/10];
}
export function makeStroke(color,width,erase=false){
 return {type:'stroke',color:erase?PAPER:(validColor(color)?color:DEFAULT_COLOR),width:brushWidth(width),points:[]};
}
export function validAction(action){
 if(action?.type==='clear')return {type:'clear'};
 if(action?.type!=='stroke'||!validColor(action.color)||!Array.isArray(action.points)||!action.points.length)return null;
 const points=action.points.filter(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)).map(([x,y])=>[clamp(x,0,BOARD_WIDTH),clamp(y,0,BOARD_HEIGHT)]);
 return points.length?{type:'stroke',color:action.color,width:brushWidth(action.width),points}:null;
}
export function normalizeDrawing(value){
 if(value?.version!==1||!Array.isArray(value.past)||!Array.isArray(value.future))return emptyDrawing();
 return {version:1,past:value.past.map(validAction).filter(Boolean),future:value.future.map(validAction).filter(Boolean)};
}
// Undo/redo keeps all vector actions, including a reversible clear.
export function commitDrawing(doc,action){
 if(!validAction(action))return doc;
 return {version:1,past:[...doc.past,action],future:[]};
}
export function undoDrawing(doc){
 return doc.past.length?{version:1,past:doc.past.slice(0,-1),future:[doc.past.at(-1),...doc.future]}:doc;
}
export function redoDrawing(doc){
 return doc.future.length?{version:1,past:[...doc.past,doc.future[0]],future:doc.future.slice(1)}:doc;
}
export function visibleStrokes(doc){
 const last=doc.past.findLastIndex(action=>action.type==='clear');
 return doc.past.slice(last+1).filter(action=>action.type==='stroke');
}
export function drawDot(ctx,stroke,point){
 ctx.fillStyle=stroke.color;ctx.beginPath();ctx.arc(point[0],point[1],stroke.width/2,0,Math.PI*2);ctx.fill();
}
export function drawSegment(ctx,stroke,from,to){
 ctx.strokeStyle=stroke.color;ctx.lineWidth=stroke.width;ctx.lineCap='round';ctx.lineJoin='round';
 ctx.beginPath();ctx.moveTo(from[0],from[1]);ctx.lineTo(to[0],to[1]);ctx.stroke();
}
export function drawStroke(ctx,stroke){
 if(!stroke.points.length)return;
 if(stroke.points.length===1){drawDot(ctx,stroke,stroke.points[0]);return}
 ctx.strokeStyle=stroke.color;ctx.lineWidth=stroke.width;ctx.lineCap='round';ctx.lineJoin='round';
 ctx.beginPath();ctx.moveTo(...stroke.points[0]);for(const point of stroke.points.slice(1))ctx.lineTo(...point);ctx.stroke();
}
export function renderDrawing(ctx,doc){
 ctx.clearRect(0,0,BOARD_WIDTH,BOARD_HEIGHT);
 ctx.fillStyle=PAPER;ctx.fillRect(0,0,BOARD_WIDTH,BOARD_HEIGHT);
 for(const stroke of visibleStrokes(doc))drawStroke(ctx,stroke);
}
export function drawingFileName(now=new Date()){
 const date=now.toISOString().replace(/[:.]/g,'-');
 return 'whiteboard-'+date+'.png';
}
