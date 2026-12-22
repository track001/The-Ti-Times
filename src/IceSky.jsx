import React,{useEffect,useRef} from 'react'

const flight=5.35
const clamp=n=>Math.max(0,Math.min(1,n))
const noise=i=>{const n=Math.sin(i*78.233+4.1)*43758.5453;return n-Math.floor(n)}
// Sample the same curve at emission time and observation time. Spent sparks
// keep their own velocity and fall away from the trail behind the head.
function position(t,w,h){
 const u=t/flight, x=u*(.79+.21*u)
 return [w*(1.14*x-.07),h*(.38-.46*x+.52*x*x)]
}
function bloom(c,x,y,r,rgb,alpha){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'rgba('+rgb+','+alpha+')')
 g.addColorStop(.36,'rgba('+rgb+','+alpha*.4+')')
 g.addColorStop(1,'rgba('+rgb+',0)')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function draw(c,w,h,t,pond){
 c.clearRect(0,0,w,h)
 if(t<0||t>flight+1.55)return
 const size=Math.min(1.35,Math.max(.85,w/810))
 const [x,y]=position(t,w,h)
 const fade=clamp(t*3)*clamp((flight+.12-t)*3)
 c.globalCompositeOperation='lighter'
 c.lineCap='round'
 // Taper a translucent outer wake and a very fine, brighter inner filament.
 for(const [duration,width,color] of [[1.65,7,'134,201,255'],[1.33,2.6,'148,222,255'],[.91,.95,'255,245,202']]){
   const span=Math.min(t,duration)
   if(!span)continue
   const [tail]=position(t-span,w,h)
   const light=c.createLinearGradient(tail,0,x,0)
   for(const p of [0,.35,.75,1])light.addColorStop(p,'rgba('+color+','+(p*p*(width>4?.15:width>1?.46:.96))+')')
   c.globalAlpha=clamp((flight+1.1-t)*1.1)
   c.beginPath()
   for(const side of [1,-1])for(let k=0;k<=32;k++){
     const f=side===1?k/32:1-k/32
     const [px,py]=position(t-span*f,w,h)
     c.lineTo(px,py+side*size*width*Math.pow(1-f,.74))
   }
   c.fillStyle=light;c.fill()
 }
 const rate=Math.max(38,Math.min(110,w/9))
 for(let i=Math.max(0,Math.floor((t-1.55)*rate));i<=Math.min(t,flight)*rate;i++){
   const born=(i+noise(i)*.7)/rate, age=t-born, life=.38+noise(i+155)*1.16
   if(age<0||age>=life)continue
   const [a,b]=position(born,w,h)
   const v=(noise(i+61)-.5)*43*size
   const sx=a+age*(noise(i+42)*18-7),sy=b+age*v+14*age*age
   const r=size*(.32+noise(i+71)*1.06)
   c.globalAlpha=(1-age/life)**1.35*(.73+.27*Math.sin(age*15+i))
   if(i%5===0)bloom(c,sx,sy,r*5,'255,219,137',.47)
   c.fillStyle=i%3?'#ffedb8':'#b9ecff'
   c.beginPath();c.arc(sx,sy,r,0,Math.PI*2);c.fill()
 }
 c.globalAlpha=fade
 const pulse=size*(1+.07*Math.sin(t*8)+.18*Math.exp(-((t-3.5)**2)/.09))
 bloom(c,x,y,37*pulse,'115,191,255',.43)
 bloom(c,x,y,15*pulse,'255,221,139',.85)
 c.save();c.translate(x,y);c.rotate(Math.atan2(h*(-.46+1.04*(x/w+.07)/1.14),1.14*w))
 for(let i=0;i<4;i++){
   const len=[12,7,19,7][i]*pulse
   c.fillStyle='#fff8d8';c.beginPath();c.moveTo(0,-1.5*pulse);c.lineTo(len,0);c.lineTo(0,1.5*pulse);c.fill();c.rotate(Math.PI/2)
 }
 c.fillStyle='white';c.beginPath();c.arc(0,0,3*pulse,0,Math.PI*2);c.fill();c.restore()
 // Keep the glints on the ice itself, including on narrow screens.
 const [cx,cy,rx,ry]=pond
 c.save();c.beginPath();c.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);c.clip()
 for(let n=0;n<11;n++){
   const dx=x-cx+Math.sin(n*36+t*3)*9
   c.globalAlpha=fade*.5*Math.exp(-((dx/rx)**2)*.55)
   c.fillStyle='#d9f6ff'
   c.fillRect(cx+dx-10,cy+(n-5)*ry*.15,7+12*noise(n),1)
 }
 c.restore();c.globalAlpha=1
}

export default function IceSky(){
 const ref=useRef(null)
 useEffect(()=>{
   const canvas=ref.current,c=canvas.getContext('2d')
   if(!c)return
   const pond=canvas.closest('.ti-puppy-meadow').querySelector('.meadow-pond')
   const start=performance.now(),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
   let frame,w,h,ice
   function paint(now){
     const t=reduce?3.35:(now-start)/1000-2.25
     draw(c,w,h,t,ice)
     if(!reduce&&t<flight+1.6)frame=requestAnimationFrame(paint)
   }
   function resize(){
     cancelAnimationFrame(frame)
     const r=canvas.getBoundingClientRect(),p=pond.getBoundingClientRect()
     if(!r.width||!r.height)return
     w=r.width;h=r.height
     const ratio=Math.min(2,window.devicePixelRatio||1)
     canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
     c.setTransform(ratio,0,0,ratio,0,0)
     ice=[p.left-r.left+p.width/2,p.top-r.top+p.height/2,p.width/2,p.height/2]
     paint(performance.now())
   }
   const observer=new ResizeObserver(resize)
   observer.observe(canvas);observer.observe(pond)
   return()=>{observer.disconnect();cancelAnimationFrame(frame)}
 },[])
 return <div className="ice-sky" aria-hidden="true"><canvas ref={ref}/></div>
}
