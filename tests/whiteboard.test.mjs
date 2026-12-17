import test from 'node:test';
import assert from 'node:assert/strict';
import {BOARD_WIDTH,BOARD_HEIGHT,PAPER,canvasPoint,makeStroke,brushWidth,emptyDrawing,normalizeDrawing,commitDrawing,undoDrawing,redoDrawing,visibleStrokes,renderDrawing,drawingFileName} from '../src/whiteboardLogic.js';
function stroke(color='#112233',width=8,points=[[10,10],[20,30]]){return {...makeStroke(color,width),points}}
test('drawing scales correctly for responsive screens and clamps captured pointer motion',()=>{
 const rect={left:10,top:20,width:320,height:200};
 assert.deepEqual(canvasPoint(170,120,rect),[BOARD_WIDTH/2,BOARD_HEIGHT/2]);
 assert.deepEqual(canvasPoint(-10,230,rect),[0,BOARD_HEIGHT]);
 assert.equal(canvasPoint(0,0,{width:0,height:1}),null);
});
test('brush and white eraser preserve selected thickness',()=>{
 assert.equal(makeStroke('#aabbcc',16,true).color,PAPER);
 assert.equal(makeStroke('#aabbcc',16,true).width,16);
 assert.equal(brushWidth(99),48);assert.equal(brushWidth(-5),1);
 assert.equal(makeStroke('invalid',8).color,'#202735');
});
test('undo and redo retain strokes in order; a new stroke invalidates redo',()=>{
 const a=stroke(),b=stroke('#ff0000'),c=stroke('#00ff00');
 const doc=commitDrawing(commitDrawing(emptyDrawing(),a),b);
 const u=undoDrawing(doc);
 assert.deepEqual(visibleStrokes(u),[a]);assert.deepEqual(visibleStrokes(redoDrawing(u)),[a,b]);
 assert.deepEqual(visibleStrokes(commitDrawing(u,c)),[a,c]);
 assert.equal(commitDrawing(u,c).future.length,0);
 assert.equal(doc.past.length,2);
});
test('clear is reversible and does not erase existing drawings from history',()=>{
 const a=stroke(),doc=commitDrawing(emptyDrawing(),a),cleared=commitDrawing(doc,{type:'clear'});
 assert.deepEqual(visibleStrokes(cleared),[]);
 assert.deepEqual(visibleStrokes(undoDrawing(cleared)),[a]);
 assert.deepEqual(visibleStrokes(redoDrawing(undoDrawing(cleared))),[]);
});
test('local draft serialization survives and invalid records are ignored',()=>{
 const doc=undoDrawing(commitDrawing(commitDrawing(emptyDrawing(),stroke()),stroke('#00ff00')));
 assert.deepEqual(normalizeDrawing(JSON.parse(JSON.stringify(doc))),doc);
 assert.deepEqual(normalizeDrawing(null),emptyDrawing());
 assert.equal(normalizeDrawing({version:1,past:[{type:'stroke',color:'bad',points:[[0,0]]}],future:[]}).past.length,0);
 assert.equal(normalizeDrawing({version:1,past:[{type:'stroke',color:'#112233',width:90,points:[[99999,-1]]}],future:[]}).past[0].width,48);
});
test('rendered PNG canvas has a white background, draws single taps, and supports strokes',()=>{
 const calls=[],ctx=new Proxy({},{get:(obj,prop)=>obj[prop]||((...args)=>calls.push([prop,...args])),set:(obj,prop,value)=>{calls.push([prop,value]);obj[prop]=value;return true}});
 const doc=commitDrawing(commitDrawing(emptyDrawing(),stroke('#112233',8,[[10,10]])),stroke());
 renderDrawing(ctx,doc);
 assert.ok(calls.some(c=>c[0]==='fillRect'&&c[3]===BOARD_WIDTH&&c[4]===BOARD_HEIGHT));
 assert.ok(calls.some(c=>c[0]==='arc'&&c[1]===10&&c[3]===4));assert.ok(calls.some(c=>c[0]==='lineTo'));
 assert.match(drawingFileName(new Date('2026-12-17T12:00:00Z')),/^whiteboard-.*\.png$/);
});
