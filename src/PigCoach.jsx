import React,{useEffect,useRef} from 'react';

// An original, softly shaded pear-shaped cartoon pig. One continuous body
// silhouette, with attached ears, hooves and a little curling tail.
export default function PigCoach({cheer=false}){
 const canvas=useRef(null),excited=useRef(cheer);
 useEffect(()=>{excited.current=cheer},[cheer]);
 useEffect(()=>{
  const el=canvas.current,ctx=el?.getContext('2d');if(!ctx)return;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const W=144,H=164;let frame=0,begin=performance.now(),last=0,heat=0;
  const ink='#4b2938';
  function shape(d,fill,stroke=ink,width=2.3){const path=new Path2D(d);if(fill){ctx.fillStyle=fill;ctx.fill(path)}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke(path)}}
  function dot(x,y,rx,ry,fill,angle=0){ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()}
  function draw(now){
   frame=requestAnimationFrame(draw);if(now-last<32)return;last=now;
   const reduced=motion.matches,t=reduced?0:(now-begin)/1000;
   heat+=(Number(excited.current)-heat)*.12;
   const hop=reduced?0:heat*Math.pow(Math.max(0,Math.sin(t*5.4)),1.8)*8;
   const breath=reduced?0:Math.sin(t*1.9)*.014;
   const blink=!reduced&&t%5.7>5.48?.15:1;
   const dpr=Math.min(2,window.devicePixelRatio||1);if(el.width!==Math.round(W*dpr)||el.height!==Math.round(H*dpr)){el.width=Math.round(W*dpr);el.height=Math.round(H*dpr)}
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
   dot(73,151,42-hop*.7,4,'#090b1b38');
   // Grounded sitting posture, gently squash-and-stretch as a single mass.
   ctx.save();ctx.translate(73,148-hop);ctx.scale(1+breath+(heat*.009),1-breath);ctx.translate(-73,-148);
   ctx.save();ctx.translate(112,122);ctx.rotate(reduced?0:Math.sin(t*3)*(.05+heat*.16));ctx.translate(-112,-122);
   shape('M112 123 C125 124 132 119 130 113 C128 108 122 109 121 114 C121 119 131 121 135 115',null,ink,2.1);ctx.restore();
   // Hooves are behind the body, not spheres attached on top.
   shape('M35 135 Q26 139 29 147 Q38 151 50 147 L51 136Z','#63424a',ink,2.1);
   shape('M98 137 Q111 136 117 145 Q111 152 97 148Z','#63424a',ink,2.1);
   const skin=ctx.createLinearGradient(30,32,118,145);
   skin.addColorStop(0,'#ffc3d3');skin.addColorStop(.58,'#f5acc0');skin.addColorStop(1,'#e79ab1');
   // Head flows directly into the fat belly; cheek and hindquarters share the outer contour.
   shape('M38 28 C46 16 67 14 84 23 C98 30 100 45 106 57 C117 73 126 95 124 116 C123 138 106 149 83 149 C63 150 41 148 30 136 C21 126 22 109 31 94 C15 88 13 72 19 55 C23 43 30 34 38 28Z',skin);
   shape('M28 104 C30 92 41 82 55 77',null,ink,2);
   // Irregular darker patch on the belly, with no beveled edges.
   shape('M68 102 C61 91 69 82 78 86 C86 89 85 96 93 100 C106 106 108 119 101 128 C93 137 77 133 74 121 C70 116 75 110 68 102Z','#d97f9e75',null);
   // Folded ears, animated independently around their actual anchors.
   ctx.save();ctx.translate(35,39);ctx.rotate(reduced?0:Math.sin(t*1.8+.9)*.035-heat*.07);ctx.translate(-35,-39);
   shape('M38 25 C33 21 27 24 24 31 C20 33 17 36 18 42 C19 48 25 51 31 49 C34 43 35 35 38 25Z','#fbb3c8');
   shape('M25 33 Q24 39 24 43',null,'#b96985',1.5);ctx.restore();
   ctx.save();ctx.translate(85,29);ctx.rotate(reduced?0:Math.sin(t*2.4+2)*.055+heat*.055);ctx.translate(-85,-29);
   shape('M76 23 C80 15 86 12 94 19 C101 19 107 27 104 34 C102 41 96 42 91 36 Q87 28 76 23Z','#fbb6cb');
   shape('M88 21 Q94 25 97 31',null,'#b96985',1.6);ctx.restore();
   // Small black eyes and soft matte patches instead of glossy toy eyes.
   dot(45,53,7,6,'#de86a24f');dot(75,47,7,6,'#de86a24f');
   dot(45,53,2.6,3.0*blink,'#40232d');dot(75,47,2.6,3.0*blink,'#40232d');
   // Round triangular snout, not a sphere. The smile follows its base.
   shape('M48 66 Q49 57 58 55 Q65 53 72 57 Q81 63 79 70 Q69 76 55 75 Q47 72 48 66Z','#e8779f',ink,2);
   dot(57,65,2.4,3.8,'#773149',.35);dot(71,63,2.4,3.7,'#773149',-.45);
   shape('M45 62 Q48 68 49 73 Q47 79 50 83 M79 68 Q82 73 86 74',null,ink,1.6);
   if(heat>.32){shape('M58 79 Q67 84 76 76 Q75 90 65 88 Q59 86 58 79Z','#793347',ink,1.8);shape('M63 86 Q68 81 73 85 Q68 90 63 86Z','#f8a7be',null)}
   else shape('M57 80 Q66 81 74 76',null,ink,1.8);
   shape('M45 113 Q55 120 52 131 Q49 136 46 137',null,ink,2);
   shape('M38 139 Q40 134 49 135 Q54 139 52 145 L39 146 Q35 143 38 139Z','#68424e',ink,1.7);
   ctx.restore();
   if(heat>.2&&!reduced){ctx.globalAlpha=heat;for(let i=0;i<3;i++){const x=14+i*56,y=16+Math.sin(t*4+i)*4;shape('M '+x+' '+(y-4)+' l 1.5 3 3.5 1 -3.5 1 -1.5 4 -1.5 -4 -3.5 -1 3.5 -1Z','#f9db85',null)}ctx.globalAlpha=1}
  }
  frame=requestAnimationFrame(draw);return()=>cancelAnimationFrame(frame);
 },[]);
 return <div className="bg-pig" data-coach-design="cartoon-pear-v2" aria-label="Waddles-inspired cheering pig"><canvas ref={canvas} width="144" height="164" aria-hidden="true"/><span>Waddles</span></div>
}
