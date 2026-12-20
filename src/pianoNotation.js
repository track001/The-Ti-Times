import {NATURAL,mod,noteName,scale} from './pianoTheory.js';

export const LETTERS=['C','D','E','F','G','A','B'];
export const SIGNATURES=[
 ['C♭',-7],['G♭',-6],['D♭',-5],['A♭',-4],['E♭',-3],['B♭',-2],['F',-1],
 ['C',0],['G',1],['D',2],['A',3],['E',4],['B',5],['F♯',6],['C♯',7],
];
const SHARP_ORDER=['F','C','G','D','A','E','B'], FLAT_ORDER=['B','E','A','D','G','C','F'];
const SHARP_POS={treble:['F5','C5','G5','D5','A4','E5','B4'],bass:['F3','C3','G3','D3','A2','E3','B2']};
const FLAT_POS={treble:['B4','E5','A4','D5','G4','C5','F4'],bass:['B2','E3','A2','D3','G2','C3','F2']};
export function writtenPitch(value){
 const m=String(value).match(/^([A-G])([#b♯♭♮]{0,2})(-?\d+)$/);
 if(!m)throw Error('Invalid written pitch: '+value);
 const [,letter,marks,oct]=m,octave=Number(oct);
 const alter=[...marks].reduce((sum,c)=>sum+(['#','♯'].includes(c)?1:['b','♭'].includes(c)?-1:0),0);
 return {letter,alter,octave,midi:12*(octave+1)+NATURAL[letter]+alter,step:octave*7+LETTERS.indexOf(letter),name:letter+(alter>0?'♯'.repeat(alter):'♭'.repeat(-alter))+octave};
}
export const spellMidi=midi=>writtenPitch(noteName(midi));
export function staffStep(pitch,clef){
 const p=typeof pitch==='string'?writtenPitch(pitch):pitch;
 return p.step-writtenPitch(clef==='bass'?'G2':'E4').step;
}
export function ledgerSteps(step){
 const result=[];
 if(step<0)for(let i=-2;i>=step;i-=2)result.push(i);
 if(step>8)for(let i=10;i<=step;i+=2)result.push(i);
 return result;
}
export function signatureFor(key,clef='treble'){
 const count=SIGNATURES.find(([k])=>k===key)?.[1]||0;
 const order=count>0?SHARP_ORDER:FLAT_ORDER, positions=count>0?SHARP_POS[clef]:FLAT_POS[clef];
 return order.slice(0,Math.abs(count)).map((letter,i)=>({letter,alter:count>0?1:-1,pitch:writtenPitch(positions[i]),symbol:count>0?'♯':'♭'}));
}
export function writtenScale(key,mode='major',octave=4){
 return scale(key,mode,octave).map(n=>{
  // Choose the written octave, which may differ from the sounding MIDI octave for C-flat or B-sharp.
  const sounding=Math.floor(n.midi/12)-1;
  for(const o of [sounding,sounding-1,sounding+1]){
   const p=writtenPitch(n.name+o);if(p.midi===n.midi)return p;
  }
  return spellMidi(n.midi);
 });
}
export function scoreStep(pitches,beats=1){
 const spellings=(Array.isArray(pitches)?pitches:[pitches]).filter(Boolean);
 return {notes:spellings.map(p=>writtenPitch(p).midi),spellings,beats};
}
export function notesForStep(step){
 return (step.notes||[]).map((midi,i)=>{
  if(step.spellings?.[i]){const p=writtenPitch(step.spellings[i]);if(p.midi===midi)return p;}
  return spellMidi(midi);
 });
}
export function durationGlyph(beats){
 return ({.25:{kind:'sixteenth',flags:2},.5:{kind:'eighth',flags:1},.75:{kind:'eighth',flags:1,dot:true},1:{kind:'quarter',flags:0},1.5:{kind:'quarter',flags:0,dot:true},2:{kind:'half',flags:0,open:true},3:{kind:'half',flags:0,open:true,dot:true},4:{kind:'whole',flags:0,open:true,noStem:true},6:{kind:'whole',flags:0,open:true,noStem:true,dot:true}})[beats]||{kind:'quarter',flags:0};
}
export const meterBeats=meter=>meter?meter[0]*4/meter[1]:null;
// Accidental state is per written pitch and per measure, including repeated notes.
export function scoreEntries(steps,{key='C',meter=null,clef='treble'}={}){
 const keyAlter=Object.fromEntries(signatureFor(key).map(p=>[p.letter,p.alter]));
 const perBar=meterBeats(meter);let position=0,measure=0,accidentals=new Map();
 return steps.map((step,index)=>{
  if(perBar&&position>=perBar-1e-6){position=0;measure++;accidentals=new Map();}
  const notes=notesForStep(step).map(p=>{
   const staff=clef==='grand'?(p.midi<60?'bass':'treble'):clef;
   const id=staff+':'+p.letter+p.octave,previous=accidentals.get(id)??keyAlter[p.letter]??0;
   const accidental=p.alter===previous?'':p.alter===0?'♮':p.alter>0?'♯'.repeat(p.alter):'♭'.repeat(-p.alter);
   accidentals.set(id,p.alter);
   return {...p,staff,accidental,staffStep:staffStep(p,staff)};
  });
  const entry={...step,notes,index,measure,position,barEnd:!!perBar&&position+step.beats>=perBar-1e-6};
  position+=step.beats;return entry;
 });
}
export function scorePages(entries,max=6){
 const pages=[];let page=[];
 for(const e of entries){
  if(page.length>=max){pages.push(page);page=[];}
  page.push(e);
  if(e.barEnd&&page.length>=3){pages.push(page);page=[];}
 }
 if(page.length)pages.push(page);
 return pages.length?pages:[[]];
}
