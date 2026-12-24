import React,{useEffect,useRef} from 'react';

// A little procedural volumetric pig, built from independently animated ellipsoids.
// Orthographic 3D projection, occlusion by depth and soft lighting; no image sprite.
export default function PigCoach({cheer=false}){
 const canvas=useRef(null),excited=useRef(cheer);
 useEffect(()=>{excited.current=cheer},[cheer]);
 useEffect(()=>{
  const el=canvas.current;if(!el)return;const ctx=el.getContext('2d');if(!ctx)return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame=0,begin=performance.now(),last=0,heat=0;
  const W=144,H=164;
  function draw(now){
   frame=requestAnimationFrame(draw);if(now-last<32)return;last=now;
   let t=reduced?0:(now-begin)/1000;heat+=(Number(excited.current)-heat)*.13;
   const bounce=reduced?0:heat*Math.abs(Math.sin(t*5))*7,breathe=reduced?0:Math.sin(t*2.2)*1.3;
   const angle=.15+Math.sin(t*.75)*.16,cos=Math.cos(angle),sin=Math.sin(angle);
   const blink=!reduced&&t%5.3>5.08?.17:1;
   const dpr=Math.min(2,window.devicePixelRatio||1);if(el.width!==W*dpr){el.width=W*dpr;el.height=H*dpr}
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);ctx.translate(W/2,H/2);ctx.scale(1.34,1.34);ctx.translate(-W/2,-H/2);
   const shadow=ctx.createRadialGradient(72,146,4,72,146,36);shadow.addColorStop(0,'#10101e88');shadow.addColorStop(1,'#10101e00');ctx.save();ctx.translate(0,110);ctx.scale(1,.25);ctx.fillStyle=shadow;ctx.fillRect(0,0,W,200);ctx.restore();
   const parts=[];
   function ball(x,y,z,rx,ry,rz,colors,rot=0){const px=x*cos+z*sin,pz=z*cos-x*sin;parts.push({x:72+px,y:81+y-bounce,z:pz,rx:Math.sqrt(rx*rx*cos*cos+rz*rz*sin*sin),ry,colors,rot})}
   const pink=['#ffd3df','#f4a5bb','#d77fa0'],ear=['#ffc8d9','#eca0b9','#cd7898'],patch=['#ef9db8','#e685a8','#bd698c'],nose=['#ffb2cf','#e9689d','#ab426b'],dark=['#5d3c52','#442636','#281b28'];
   // Tail curls behind the rump; feet and body have separate anchors.
   for(let i=0;i<9;i++){let a=i*.64;ball(-32-Math.sin(a)*6,24+Math.cos(a)*6,-17,3,3,3,ear)}
   ball(-18,42,-8,12,12,10,ear);ball(18,42,-8,12,12,10,ear);
   ball(0,18,-3,38,43+breathe,34,pink);
   ball(-18,24,25,13,16,6,patch,.28);
   ball(-27,20,21,8,12,9,pink,-.35-heat*Math.sin(t*5)*.35);
   ball(27,21,21,8,12,9,pink,.30+heat*Math.sin(t*5)*.35);
   ball(-15,48,14,12,9,12,pink);ball(15,48,14,12,9,12,pink);
   const earW=reduced?0:Math.sin(t*2+.5)*.13;
   ball(-27,-31,0,11,16,9,ear,-.70+earW);ball(25,-37,1,12,16,9,ear,.55-earW);
   ball(0,-15,9,33,31,26,pink);
   ball(-27,-21,24,7,13,6,ear,-.28+earW);ball(28,-25,24,8,12,7,ear,.52-earW);
   ball(-18,-6,32,8,6,3,patch);ball(18,-6,32,8,6,3,patch);
   ball(-13,-19,33,3.2,4.1*blink,3,dark);ball(13,-19,33,3.2,4.1*blink,3,dark);
   if(blink>.5){ball(-14,-20,36,1,1,1,['#fff','#fff','#e5c2d4']);ball(12,-20,36,1,1,1,['#fff','#fff','#e5c2d4'])}
   ball(0,-6,38,15,10,8,nose);
   ball(-5,-6,45,2.7,4,2,dark,-.2);ball(5,-6,45,2.7,4,2,dark,.2);
   // Mouth changes shape when celebrating; animated snout and ears stay attached.
   ball(0,7,34,heat>.3?6:4,heat>.3?4:1.8,2,dark);
   if(heat>.3)ball(0,8,36,3.0,1.5,1,['#ffbad0','#f489b0','#bc6085']);
   parts.sort((a,b)=>a.z-b.z);
   for(const p of parts){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.scale(p.rx,p.ry);const g=ctx.createRadialGradient(-.33,-.42,.05,.08,.09,1.18);g.addColorStop(0,p.colors[0]);g.addColorStop(.58,p.colors[1]);g.addColorStop(1,p.colors[2]);ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,1,1,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#5d3a5944';ctx.lineWidth=.035;ctx.stroke();ctx.restore()}
   if(heat>.2&&!reduced){ctx.fillStyle='#f9db85';for(let i=0;i<3;i++){const x=18+i*52,y=25+Math.sin(t*4+i)*5;ctx.globalAlpha=heat*.9;ctx.beginPath();ctx.moveTo(x,y-4);ctx.lineTo(x+2,y);ctx.lineTo(x+5,y);ctx.lineTo(x+2,y+2);ctx.lineTo(x,y+5);ctx.lineTo(x-2,y+2);ctx.lineTo(x-5,y);ctx.lineTo(x-2,y);ctx.closePath();ctx.fill()}ctx.globalAlpha=1}
  }
  frame=requestAnimationFrame(draw);return()=>cancelAnimationFrame(frame);
 },[]);
 return <div className="bg-pig" aria-label="Waddles-inspired cheering pig"><canvas ref={canvas} width="144" height="164" aria-hidden="true"/><span>Waddles</span></div>
}
