import {CHORDS,mod,SHARP,NATURAL} from './pianoTheory.js'
export function parsePractice(text){
 const tokens=text.trim().split(/[\s,]+/).filter(Boolean)
 if(tokens.length>64)throw Error('Enter up to 64 notes.')
 return tokens.map(token=>{
  const m=token.match(/^([a-g])([#♯b♭]?)([0-8])?$/i)
  if(!m)throw Error('Use note names such as C4, F#4, or Bb3.')
  const n=12*(Number(m[3]??4)+1)+NATURAL[m[1].toUpperCase()]+(m[2]?['#','♯'].includes(m[2])?1:-1:0)
  if(n<21||n>108)throw Error('Use notes between A0 and C8.')
  return n
 })
}
export function chordMatches(notes){
 const set=new Set(notes.map(mod)),out=[]
 for(const root of set)for(const [name,steps] of Object.entries(CHORDS)){
  if(set.size===steps.length&&steps.every(x=>set.has(mod(x+root))))out.push(SHARP[root]+' '+name)
 }
 return out
}
