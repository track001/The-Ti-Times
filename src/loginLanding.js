// A successful account startup should land at the masthead, not a restored article offset.
// Only hold the landing briefly; the first deliberate reader gesture releases it.
// Normal navigation and future scrolls are not intercepted.
export function settleAccountLanding(){
  const root=document.documentElement;
  const previousAnchor=root.style.overflowAnchor;
  root.style.overflowAnchor='none';
  let active=true,frame=0,timer=0;
  const gestures=['pointerdown','mousedown','touchstart','wheel','keydown'];
  const top=()=>{if(active&&(window.scrollY!==0||window.scrollX!==0))window.scrollTo({top:0,left:0,behavior:'instant'})};
  const done=()=>{
    if(!active)return;
    active=false;cancelAnimationFrame(frame);clearTimeout(timer);
    window.removeEventListener('scroll',top);
    window.removeEventListener('pageshow',top);
    window.removeEventListener('load',top);
    for(const name of gestures)window.removeEventListener(name,done,true);
    root.style.overflowAnchor=previousAnchor;
  };
  top();
  window.addEventListener('scroll',top,{passive:true});
  window.addEventListener('pageshow',top);
  window.addEventListener('load',top);
  for(const name of gestures)window.addEventListener(name,done,{capture:true,passive:true});
  frame=requestAnimationFrame(()=>{top();frame=requestAnimationFrame(top)});
  timer=setTimeout(()=>{top();done()},1500);
  return done;
}
