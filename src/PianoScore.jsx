import React,{useEffect,useMemo,useState,useId} from 'react';
import {scoreEntries,scorePages,signatureFor,staffStep,ledgerSteps,durationGlyph} from './pianoNotation.js';

const lineGap=12, stepGap=lineGap/2;
const position=(bottom,step)=>bottom-step*stepGap;
function Clef({clef,bottom}){
 const y=bottom-(clef==='treble'?12:36);
 return clef==='treble'?<g transform={'translate(0 '+y+')'} aria-hidden="true">
  <path d="M24 32C35 42 42 28 37 9L24-33C20-48 37-60 40-45C43-29 29-12 17-3C-1 10 12 30 31 21C48 14 46-9 30-9C15-9 12 9 24 13" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" fill="none"/>
  <path d="M25 32C19 27 14 36 21 40C25 43 31 39 28 34" fill="currentColor"/>
 </g>:<g transform={'translate(0 '+y+')'} aria-hidden="true">
  <path d="M10 0C9-16 40-20 39 0C38 17 24 26 13 31C27 18 30 10 29 1C28-9 16-11 15-3Z" fill="currentColor"/>
  <circle cx="14" cy="-1" r="5" fill="currentColor"/><circle cx="47" cy="-6" r="2.5" fill="currentColor"/><circle cx="47" cy="6" r="2.5" fill="currentColor"/>
 </g>;
}
function Rest({x,y,glyph}){
 if(glyph.kind==='whole'||glyph.kind==='half')return <g><rect x={x-7} y={glyph.kind==='whole'?y:y-6} width="14" height="6" rx=".5" fill="currentColor"/>{glyph.dot&&<circle cx={x+11} cy={y-3} r="1.8" fill="currentColor"/>}</g>;
 if(glyph.flags)return <g><circle cx={x-5} cy={y-5} r="3" fill="currentColor"/><path d={'M'+(x-2)+' '+(y-5)+'q9-3 7-11L'+(x-3)+' '+(y+15)} fill="none" stroke="currentColor" strokeWidth="2"/>{glyph.flags===2&&<path d={'M'+(x-6)+' '+(y+1)+'q8-2 10-11'} fill="none" stroke="currentColor" strokeWidth="2"/>}{glyph.dot&&<circle cx={x+12} cy={y-3} r="1.8" fill="currentColor"/>}</g>;
 return <g><path d={'M'+(x+2)+' '+(y-17)+'l-6 11 9 9-7 7 6 9-12-7 6-10-8-7 6-11Z'} fill="currentColor"/>{glyph.dot&&<circle cx={x+13} cy={y-3} r="1.8" fill="currentColor"/>}</g>;
}
function NotatedGroup({entry,x,clef,bottom,label,active}){
 const notes=entry.notes.filter(n=>n.staff===clef).sort((a,b)=>a.staffStep-b.staffStep);
 const glyph=durationGlyph(entry.beats);
 const color=active?'#9a3c69':'#302638';
 if(!entry.notes.length&&clef!=='bass')return <g color={color}><Rest x={x} y={bottom-24} glyph={glyph}/></g>;
 if(!notes.length){if(!entry.notes.length&&clef==='bass'&&label==='rest')return <g color={color}><Rest x={x} y={bottom-24} glyph={glyph}/></g>;return null;}
 const stemUp=notes.reduce((a,n)=>a+n.staffStep,0)/notes.length<4;
 const positions=notes.map((n,i)=>({n,y:position(bottom,n.staffStep),x:x+(i>0&&n.staffStep-notes[i-1].staffStep===1?(stemUp?-1:1)*10:0)}));
 const top=Math.min(...positions.map(p=>p.y)),low=Math.max(...positions.map(p=>p.y));
 const stemX=stemUp?Math.max(...positions.map(p=>p.x))+6:Math.min(...positions.map(p=>p.x))-6;
 const stemStart=stemUp?low:top,stemEnd=stemUp?top-29:low+29;
 return <g color={color}>
  {positions.map(({n,y,x:nx},i)=><g key={n.name+'-'+i}>
   {ledgerSteps(n.staffStep).map(step=><line key={step} x1={nx-11} x2={nx+11} y1={position(bottom,step)} y2={position(bottom,step)} stroke="currentColor" strokeWidth="1.4"/>)}
   {n.accidental&&<text x={nx-12-(positions.slice(0,i).some(p=>p.n.accidental&&Math.abs(p.y-y)<19)?11:0)} y={y+5} fontSize={n.accidental.length>1?15:19} textAnchor="end" fill="currentColor">{n.accidental}</text>}
   <ellipse cx={nx} cy={y} rx={glyph.noStem?8:7} ry="4.7" transform={'rotate(-16 '+nx+' '+y+')'} fill={glyph.open?'#f7edf0':'currentColor'} stroke="currentColor" strokeWidth={glyph.open?1.8:1}/>
   {glyph.dot&&<circle cx={nx+12} cy={n.staffStep%2===0?y-4:y} r="1.9" fill="currentColor"/>}
  </g>)}
  {!glyph.noStem&&<line x1={stemX} x2={stemX} y1={stemStart} y2={stemEnd} stroke="currentColor" strokeWidth="1.7"/>}
  {Array.from({length:glyph.flags||0},(_,i)=><path key={i} d={stemUp?'M'+stemX+' '+(stemEnd+i*8)+'q12 8 11 20q-3-9-11-11':'M'+stemX+' '+(stemEnd-i*8)+'q12-8 11-20q-3 9-11 11'} fill="currentColor"/>)}
 </g>;
}
export default function PianoScore({steps,clef='treble',keySignature='C',meter=null,showNames=true,activeIndex=null,onHear,label='Musical notation',compact=false,hideAnswer=false}){
 const id=useId();
 const entries=useMemo(()=>scoreEntries(steps,{key:keySignature,meter,clef}),[steps,keySignature,meter,clef]);
 const pages=useMemo(()=>scorePages(entries,5),[entries]);
 const [page,setPage]=useState(0);
 useEffect(()=>setPage(0),[steps,clef,keySignature]);
 useEffect(()=>{if(activeIndex!=null){const next=pages.findIndex(p=>p.some(e=>e.index===activeIndex));if(next>=0)setPage(next);}},[activeIndex,pages]);
 const current=pages[Math.min(page,pages.length-1)]||[];
 const staves=clef==='grand'?['treble','bass']:[clef], bottom={treble:88,bass:clef==='grand'?190:88};
 const signatureWidth=signatureFor(keySignature).length*12, meterWidth=meter?25:0;
 const left=68+signatureWidth+meterWidth;
 const spacing=56, w=Math.max(compact?232:280,left+current.length*spacing+24);
 let minY=0,maxY=clef==='grand'?216:116;
 for(const e of current)for(const p of e.notes){const y=position(bottom[p.staff],p.staffStep);minY=Math.min(minY,y-38);maxY=Math.max(maxY,y+38);}
 // Include the high part of the G clef when the stave extends vertically.
 minY=Math.min(minY,10);const height=maxY-minY;
 const groupLabel=e=>e.notes.map(n=>n.name).join(' + ')||'Rest';
 return <div className={'piano-score'+(compact?' compact':'')} aria-label={label}>
  <div className="piano-score-paper" tabIndex={0} aria-label="Scrollable sheet music">
   <svg viewBox={'0 '+minY+' '+w+' '+height} width={w} height={height} role="img" aria-labelledby={id}>
    <title id={id}>{hideAnswer?(clef==='bass'?'Bass':'Treble')+' clef note-reading exercise':label+': '+current.map(groupLabel).join(', ')}</title>
    {staves.map(staff=><g key={staff} color="#42374a">
     {Array.from({length:5},(_,i)=><line key={i} x1="8" x2={w-12} y1={bottom[staff]-i*lineGap} y2={bottom[staff]-i*lineGap} stroke="#5a4c60" strokeWidth="1.1"/>)}
     <Clef clef={staff} bottom={bottom[staff]}/>
     {signatureFor(keySignature,staff).map((a,i)=><text key={a.letter} x={54+i*12} y={position(bottom[staff],staffStep(a.pitch,staff))+5} fontSize="20" fill="#342839">{a.symbol}</text>)}
     {meter&&<g fill="#342839" fontSize="18" fontWeight="700" textAnchor="middle"><text x={left-17} y={bottom[staff]-26}>{meter[0]}</text><text x={left-17} y={bottom[staff]-7}>{meter[1]}</text></g>}
     {current.map((e,i)=><React.Fragment key={e.index}>{e.barEnd&&<line x1={left+(i+1)*spacing-3} x2={left+(i+1)*spacing-3} y1={bottom[staff]-48} y2={bottom[staff]} stroke="#5a4c60" strokeWidth="1.2"/>}<NotatedGroup entry={e} x={left+i*spacing+23} clef={staff} bottom={bottom[staff]} active={activeIndex===e.index} label={clef==='bass'?'rest':''}/></React.Fragment>)}
    </g>)}
    {clef==='grand'&&<path d={'M8 '+(bottom.treble-48)+'v'+(bottom.bass-bottom.treble+48)} stroke="#5a4c60" strokeWidth="1.2"/>}
   </svg>
  </div>
  {showNames&&current.length>0&&<div className="piano-score-notes">{current.map(e=>onHear?<button type="button" key={e.index} className={e.index===activeIndex?'active':''} onClick={()=>onHear(steps[e.index],e.index)} aria-label={'Hear '+groupLabel(e)}>{groupLabel(e)}<small>{durationGlyph(e.beats).kind}{durationGlyph(e.beats).dot?' · dotted':''}{e.fingering?' · finger '+e.fingering:''}</small></button>:<span key={e.index} className={e.index===activeIndex?'active':''}>{groupLabel(e)}<small>{durationGlyph(e.beats).kind}{durationGlyph(e.beats).dot?' · dotted':''}{e.fingering?' · finger '+e.fingering:''}</small></span>)}</div>}
  {pages.length>1&&<div className="piano-score-pages"><button type="button" onClick={()=>setPage(p=>Math.max(0,p-1))} disabled={page===0}>Previous notes</button><small>Section {Math.min(page+1,pages.length)} of {pages.length}</small><button type="button" onClick={()=>setPage(p=>Math.min(pages.length-1,p+1))} disabled={page>=pages.length-1}>Next notes</button></div>}
 </div>;
}
