import QRCode from 'qrcode';
const HEX=/^#[0-9a-f]{6}$/i;
const lum=color=>{const channels=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722};
export function qrContrast(fg,bg){return HEX.test(fg)&&HEX.test(bg)?(lum(bg)+.05)/(lum(fg)+.05):0}
export function qrDesign(text,{foreground='#17202f',background='#ffffff',logo='',logoPercent=15}={}){
 if(!text.trim())return null;
 if(qrContrast(foreground,background)<7)throw Error('Choose darker code modules and a lighter background (at least 7:1 contrast).');
 const opts={errorCorrectionLevel:'H'};let qr=QRCode.create(text,opts),cut=null;
 if(logo){
  if(!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(logo))throw Error('Choose a supported raster logo.');
  for(let version=qr.version;version<=40;version++){
   const candidate=version===qr.version?qr:QRCode.create(text,{...opts,version});const n=candidate.modules.size;
   let span=Math.max(3,Math.floor(n*Math.min(18,Math.max(10,logoPercent))/100));if((n-span)%2)span--;const start=(n-span)/2;let clear=true;
   for(let y=start;y<start+span&&clear;y++)for(let x=start;x<start+span;x++)if(candidate.modules.isReserved(y,x)){clear=false;break}
   if(clear){qr=candidate;cut={start,span};break}
  }
  if(!cut)throw Error('This content is too dense to safely place a centered image. Shorten the text or remove the logo.');
 }
 const n=qr.modules.size,side=n+8;let path='';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  if(cut&&y>=cut.start&&y<cut.start+cut.span&&x>=cut.start&&x<cut.start+cut.span)continue;
  if(qr.modules.get(y,x))path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
 }
 const inset=cut?Math.max(.55,cut.span*.12):0;
 const mark=cut?'<image x="'+(cut.start+4+inset)+'" y="'+(cut.start+4+inset)+'" width="'+(cut.span-2*inset)+'" height="'+(cut.span-2*inset)+'" preserveAspectRatio="xMidYMid meet" href="'+logo+'"/>':'';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+side+' '+side+'" width="'+(side*16)+'" height="'+(side*16)+'"><rect width="'+side+'" height="'+side+'" fill="'+background+'"/><path fill="'+foreground+'" shape-rendering="crispEdges" d="'+path+'"/>'+mark+'</svg>';
 return {svg,side,version:qr.version,modules:n,cut};
}
