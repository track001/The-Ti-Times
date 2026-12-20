export const SHARP=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
export const NATURAL={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
export const ROOTS=['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
export const MODES={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],dorian:[0,2,3,5,7,9,10],phrygian:[0,1,3,5,7,8,10],lydian:[0,2,4,6,7,9,11],mixolydian:[0,2,4,5,7,9,10],locrian:[0,1,3,5,6,8,10],'harmonic minor':[0,2,3,5,7,8,11],'melodic minor':[0,2,3,5,7,9,11]};
export const MODE_LABELS={major:'Major (Ionian)',minor:'Natural minor (Aeolian)',dorian:'Dorian',phrygian:'Phrygian',lydian:'Lydian',mixolydian:'Mixolydian',locrian:'Locrian','harmonic minor':'Harmonic minor','melodic minor':'Melodic minor (ascending)'};
export function scalePattern(mode){const steps=MODES[mode];return [...steps.slice(1),12].map((v,i)=>({1:'half',2:'whole',3:'augmented second'}[v-steps[i]]||String(v-steps[i])+' semitones')).join(', ');}
export const CHORDS={Major:[0,4,7],Minor:[0,3,7],Diminished:[0,3,6],Augmented:[0,4,8],Sus2:[0,2,7],Sus4:[0,5,7],'Dominant 7':[0,4,7,10],'Major 7':[0,4,7,11],'Minor 7':[0,3,7,10],'Half-diminished 7':[0,3,6,10],'Diminished 7':[0,3,6,9],'Minor-major 7':[0,3,7,11],'Major 9':[0,4,7,11,14],'Dominant 9':[0,4,7,10,14],'Minor 9':[0,3,7,10,14]};
export const PROGRESSIONS={major:[{name:'I · IV · V · I',degrees:[0,3,4,0],detail:'A classic departure and return.'},{name:'I · V · vi · IV',degrees:[0,4,5,3],detail:'A familiar pop progression.'},{name:'ii · V · I',degrees:[1,4,0],detail:'A common jazz resolution.'}],minor:[{name:'i · iv · v · i',degrees:[0,3,4,0],detail:'A natural-minor departure and return.'},{name:'i · VI · III · VII',degrees:[0,5,2,6],detail:'A circular minor progression.'}]};
export const mod=n=>((n%12)+12)%12;
export function pitchClass(note){const v=NATURAL[note[0]];return mod(v+([...note.slice(1)].reduce((a,c)=>a+(c==='♯'?1:c==='♭'?-1:0),0)));}
export function noteName(midi){return SHARP[mod(midi)]+(Math.floor(midi/12)-1);}
export function frequency(midi){return 440*2**((midi-69)/12);}
export function scale(root,mode,octave=4){
  const first=pitchClass(root),letters=Object.keys(NATURAL),start=letters.indexOf(root[0]);
  return MODES[mode].map((offset,i)=>{
    const pitch=mod(first+offset),letter=letters[(start+i)%7],alter=mod(pitch-NATURAL[letter]+6)-6;
    return {name:letter+(alter>0?'♯'.repeat(alter):'♭'.repeat(-alter)),midi:12*(octave+1)+first+offset};
  });
}
export function triad(root,mode,degree,octave=4){
  const notes=scale(root,mode,octave);
  const tones=[degree,degree+2,degree+4].map(i=>({...notes[i%7],midi:notes[i%7].midi+12*Math.floor(i/7)}));
  const third=tones[1].midi-tones[0].midi,fifth=tones[2].midi-tones[0].midi;
  const kind=third===4&&fifth===7?'major':third===3&&fifth===6?'diminished':third===4&&fifth===8?'augmented':'minor';
  return {name:tones[0].name+({major:'',minor:'m',diminished:'dim',augmented:'aug'}[kind]),tones:tones.map(x=>x.midi),kind};
}

export function chordTones(root,type,octave=4){
  const letters=Object.keys(NATURAL),start=letters.indexOf(root[0]),base=12*(octave+1)+pitchClass(root);
  const degrees=[0,type==='Sus2'?1:type==='Sus4'?3:2,4,6,8];
  return CHORDS[type].map((interval,i)=>{
    const midi=base+interval,letter=letters[(start+degrees[i])%7],alter=mod(midi-NATURAL[letter]+6)-6;
    return {midi,name:letter+(alter>0?'♯'.repeat(alter):'♭'.repeat(-alter))};
  });
}

// Raise the lowest chord tones by octaves; preserve the theoretical spelling.
export function invertVoicing(tones,inversion=0){
 const result=tones.map(n=>({...n}));const count=Math.max(0,Math.min(tones.length-1,Math.trunc(inversion)||0));
 for(let i=0;i<count;i++){const low=result.shift();while(low.midi<=result[result.length-1].midi)low.midi+=12;result.push(low);}
 return result;
}
