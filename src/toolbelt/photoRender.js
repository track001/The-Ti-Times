// All dimensions and effects are relative to the original or the cropped frame.
export const defaults={
  Exposure:0,Brightness:0,Contrast:0,Highlights:0,Shadows:0,Whites:0,Blacks:0,
  Warmth:0,Tint:0,Saturation:0,Vibrance:0,Hue:0,Sharpness:0,Clarity:0,
  Fade:0,Grain:0,Vignette:0,Blur:0,Opacity:100,
  filter:'Original',Strength:80,Wash:0,wash:'#cf8ba0',skin:'#cf967d',
  'Skin tint':0,'Skin warmth':0,'Skin lightness':0,Range:36,
  target:'#4899ac',Shift:0,Chroma:0,Lightness:0,Spread:32,
  shadowColor:'#253658',highlightColor:'#efb875','Shadow tint':0,'Highlight tint':0,
  angle:0,flipX:false,flipY:false,Straighten:0,ratio:'Original',Zoom:100,Width:100,Height:100,
  Horizontal:50,Vertical:50,holes:[],Border:0,border:'#f9f3ea',
  caption:'',font:'Georgia',ink:'#ffffff',Size:7,X:50,Y:82,shadow:true
}
export const looks={
  Original:{},Daylight:{Shadows:22,Highlights:-18,Vibrance:17,Contrast:7},
  'Soft rose':{Warmth:8,Tint:14,Fade:10,Highlights:-15,Shadows:10},
  'Fuji hills':{Warmth:-10,Tint:-11,Vibrance:27,Contrast:13,Grain:8},
  'Honey film':{Warmth:26,Fade:18,Saturation:-10,Grain:21,Shadows:14},
  'Blue hour':{Warmth:-24,Tint:6,Highlights:-29,Contrast:14,Vignette:19},
  'Window light':{Exposure:30,Shadows:36,Highlights:-24,Warmth:6},
  'Ink':{Saturation:-100,Contrast:24,Fade:8,Grain:12},
  'Quiet matte':{Contrast:-14,Fade:21,Saturation:-23,Highlights:-26},
  'Deep color':{Saturation:20,Vibrance:24,Contrast:13,Blacks:-8},
  'Night print':{Exposure:-13,Shadows:25,Warmth:-8,Vignette:36,Grain:18}
}
const clamp=x=>Math.max(0,Math.min(1,x))
export const rgb=hex=>hex.slice(1).match(/../g).map(n=>parseInt(n,16))
export const hex=p=>'#'+Array.from(p).slice(0,3).map(n=>n.toString(16).padStart(2,'0')).join('')
export function recommend(source){
  const c=document.createElement('canvas');c.width=c.height=48
  const g=c.getContext('2d');g.drawImage(source,0,0,48,48)
  const a=g.getImageData(0,0,48,48).data
  let sum=0,color=0,bright=0,count=0
  for(let i=0;i<a.length;i+=4){
    if(a[i+3]<32)continue
    const r=a[i],v=a[i+1],b=a[i+2],l=.2126*r+.7152*v+.0722*b
    sum+=l;color+=Math.max(r,v,b)-Math.min(r,v,b);bright+=l>220?1:0;count++
  }
  if(!count)return ['Original','Transparent canvas']
  if(sum/count<92)return ['Window light','Lift the darker areas while keeping the highlights soft.']
  if(bright/count>.25)return ['Quiet matte','Soften bright areas and ease the contrast.']
  if(color/count<42)return ['Deep color','Bring out subtle color differences.']
  if(color/count>98)return ['Honey film','Soften strong colors with a warm film finish.']
  return ['Daylight','Balance highlights and shadows with a gentle color lift.']
}
export function layout(source,f){
  const turn=f.angle%180!==0
  const sw=turn?source.height:source.width,sh=turn?source.width:source.height
  const aspect=f.ratio==='Custom'?sw*f.Width/(sh*f.Height):f.ratio==='Original'?sw/sh:f.ratio.split(':').map(Number).reduce((a,b)=>a/b)
  const rad=f.Straighten*Math.PI/180,cos=Math.abs(Math.cos(rad)),sin=Math.abs(Math.sin(rad))
  const h=Math.min(f.ratio==='Custom'?sh*f.Height/100:Infinity,sw/(aspect*cos+sin),sh/(cos+aspect*sin))*100/f.Zoom,w=h*aspect
  return {w,h,rad,sw,sh,dx:(sw-w*cos-h*sin)*(.5-f.Horizontal/100),dy:(sh-h*cos-w*sin)*(.5-f.Vertical/100)}
}
function hueShift(deg){
  const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  return [c+(1-c)/3,(1-c)/3-s/Math.sqrt(3),(1-c)/3+s/Math.sqrt(3)]
}
export function render(source,out,f,limit=950,scale=1){
  const {w,h,rad,dx,dy}=layout(source,f)
  const z=Math.min(scale,limit/Math.max(w,h))
  const W=out.width=Math.max(1,Math.round(w*z)),H=out.height=Math.max(1,Math.round(h*z))
  const ctx=out.getContext('2d',{willReadFrequently:true})
  ctx.save();ctx.translate(W/2,H/2);ctx.scale(W/w,H/h);ctx.rotate(rad);ctx.translate(dx,dy)
  ctx.scale(f.flipX?-1:1,f.flipY?-1:1);ctx.rotate(f.angle*Math.PI/180)
  ctx.imageSmoothingQuality='high'
  if(f.Blur)ctx.filter='blur('+f.Blur*Math.min(W,H)/4500+'px)'
  ctx.drawImage(source,-source.width/2,-source.height/2);ctx.restore()
  const image=ctx.getImageData(0,0,W,H),p=image.data
  const preset=looks[f.filter],v=k=>f[k]+(preset[k]||0)*f.Strength/100
  const exposure=2**(v('Exposure')/50),bright=v('Brightness')*1.7,contrast=1+v('Contrast')/100
  const sat=1+v('Saturation')/100,vib=v('Vibrance')/100,fade=v('Fade')/100,grain=v('Grain')*.42
  const warm=v('Warmth')*.55,tint=v('Tint')*.45,vg=v('Vignette')/100
  const low=v('Shadows')*.85,high=v('Highlights')*.85
  const tintRGB=rgb(f.wash),shadow=rgb(f.shadowColor),hi=rgb(f.highlightColor)
  const skin=rgb(f.skin),target=rgb(f.target),globalHue=hueShift(f.Hue),localHue=hueShift(f.Shift)
  const selective=f.Shift||f.Chroma||f.Lightness,portrait=f['Skin tint']||f['Skin warmth']||f['Skin lightness']
  const edge=f.Sharpness||f.Clarity,src=edge?p.slice():p
  let removed=0,seed=17
  for(let i=0;i<p.length;i+=4){
    if(!p[i+3])continue
    const r=src[i],g=src[i+1],b=src[i+2],l=.2126*r+.7152*g+.0722*b,t=l/255
    const x=i/4%W,y=Math.floor(i/4/W)
    for(const [red,green,blue,tol] of f.holes){
      if((r-red)**2+(g-green)**2+(b-blue)**2<=tol*tol){p[i+3]=0;removed++;break}
    }
    if(!p[i+3])continue
    // Match chroma separately from brightness so highlights and shadows keep their shape.
    const sk=portrait?clamp(1-Math.hypot(r-g-skin[0]+skin[1],g-b-skin[1]+skin[2],(r-skin[0])*.22)/(f.Range*1.55+1))*clamp((Math.max(r,g,b)-Math.min(r,g,b))/16):0
    const m=selective?clamp(1-Math.hypot(r-g-target[0]+target[1],g-b-target[1]+target[2],(r-target[0])*.3)/(f.Spread*2+1)):0
    const saturation=Math.max(0,sat+vib*(1-(Math.max(r,g,b)-Math.min(r,g,b))/255)+m*f.Chroma/100)
    const lift=low*(1-t)**2+high*t*t+f.Blacks*(1-t)**5+f.Whites*t**5+bright+sk*f['Skin lightness']+m*f.Lightness
    const warmth=warm+sk*f['Skin warmth']*.65,cast=tint+sk*f['Skin tint']*.5
    const light=1-vg*clamp(((2*(x+.5)/W-1)**2+(2*(y+.5)/H-1)**2)*.55)**1.6
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const noise=grain*(seed/4294967296-.5)
    const a=r*globalHue[0]+g*globalHue[1]+b*globalHue[2],d=g*globalHue[0]+b*globalHue[1]+r*globalHue[2],e=b*globalHue[0]+r*globalHue[1]+g*globalHue[2]
    for(let j=0;j<3;j++){
      const k=i+j,base=j===0?a:j===1?d:e
      const rot=j===0?a*localHue[0]+d*localHue[1]+e*localHue[2]:j===1?d*localHue[0]+e*localHue[1]+a*localHue[2]:e*localHue[0]+a*localHue[1]+d*localHue[2]
      const sharp=edge&&x>0&&y>0&&x<W-1&&y<H-1?(4*src[k]-src[k-4]-src[k+4]-src[k-4*W]-src[k+4*W])*f.Sharpness/240:0
      const radius=Math.max(1,Math.round(Math.min(W,H)/100)),q=4*radius
      const clarity=f.Clarity&&x>=radius&&x<W-radius&&y>=radius&&y<H-radius?(4*src[k]-src[k-q]-src[k+q]-src[k-q*W]-src[k+q*W])*f.Clarity/650:0
      let u=((l+(base+m*(rot-base)-l)*saturation+sharp+clarity)*exposure-128)*contrast+128+lift+warmth*(1-j)+(j===1?-cast:cast*.5)
      u+=(shadow[j]-u)*f['Shadow tint']/100*(1-t)**2+(hi[j]-u)*f['Highlight tint']/100*t*t
      u+=(tintRGB[j]-u)*f.Wash/100
      p[k]=(u*(1-.5*fade)+80*fade)*light+noise
    }
    p[i+3]*=f.Opacity/100
  }
  ctx.putImageData(image,0,0)
  const unit=Math.min(W,H)/100
  if(f.Border){ctx.lineWidth=2*f.Border*unit;ctx.strokeStyle=f.border;ctx.strokeRect(0,0,W,H)}
  if(f.caption.trim()){
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=f.ink
    ctx.font='600 '+f.Size*unit+'px '+f.font
    if(f.shadow){ctx.shadowBlur=unit;ctx.shadowColor='#000a'}
    ctx.fillText(f.caption,W*f.X/100,H*f.Y/100,W*.94)
  }
  return removed
}