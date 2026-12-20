const melody=(notes,holds={})=>notes.map((note,i)=>({notes:[note],beats:holds[i]||1}));
const chords=(groups,beats=2)=>groups.map(notes=>({notes,beats}));
export const LESSONS=[
 {id:'keys',type:'Foundations',title:'Find your way around the keys',length:'1 min',skill:'Pitch and keyboard geography',key:'C major',root:'C',octave:4,span:1,
  learn:'Find the group of two black keys. The white key immediately to their left is C. Play C, D, E, F, and G in order.',why:'The repeating pattern lets you find any note without memorizing every key.',fact:'Middle C is C4, the C near the center of a full-size piano.',source:'https://www.musictheory.net/lessons/10',steps:melody([60,62,64,65,67,65,64,62,60])},
 {id:'steps',type:'Foundations',title:'Whole and half steps',length:'2 min',skill:'Intervals',key:'Chromatic',root:'C',octave:4,span:1,
  learn:'Play C, C♯, D, then E. A half step moves to the very next key; a whole step skips one.',why:'Intervals are the building blocks of scales, chords, and melodies.',fact:'E to F and B to C are also half steps, even though there is no black key between them.',source:'https://www.musictheory.net/lessons/20',steps:melody([60,61,62,64,65,66,67])},
 {id:'scale',type:'Foundations',title:'The C major scale',length:'3 min',skill:'Scales and tonal center',key:'C major',root:'C',octave:4,span:1,
  learn:'Play upward from C to the next C. Listen for the feeling of arriving home on the final C.',why:'Knowing a scale helps you predict nearby notes when working out a melody by ear.',fact:'Every major scale follows whole, whole, half, whole, whole, whole, half.',source:'https://www.musictheory.net/lessons/21',steps:melody([60,62,64,65,67,69,71,72],{7:2})},
 {id:'triads',type:'Foundations',title:'Major and minor chords',length:'3 min',skill:'Triads and chord quality',key:'C major / C minor',root:'C',octave:4,span:1,
  learn:'Play C, E, G together, then lower E to E♭. On a phone, tap the three highlighted notes one at a time to complete each group.',why:'Moving one note changes the sound of the entire chord. This helps you recognize major and minor harmonies.',fact:'A major third spans four semitones; a minor third spans three. Neither chord has to express only one emotion.',source:'https://www.musictheory.net/lessons/40',steps:chords([[60,64,67],[60,63,67],[60,64,67]])},
 {id:'progression',type:'Foundations',title:'Make chords move',length:'3 min',skill:'I–V–vi–IV progression',key:'C major',root:'C',octave:4,span:1,
  learn:'Try C, G, Am, and F. These are voiced close together so your hand does not need to jump far. Tap all the highlighted keys in each group.',why:'A progression gives a melody a harmonic foundation. Recognizing it can help you accompany songs and write your own.',fact:'Inversions rearrange the same chord tones. The G chord here has D as its lowest note, while the A minor chord has C at the bottom.',source:'https://www.musictheory.net/lessons/43',steps:chords([[60,64,67],[62,67,71],[60,64,69],[60,65,69],[60,64,67]])},
 {id:'rhythm',type:'Foundations',title:'Count the beat',length:'2 min',skill:'Note lengths',key:'C major',root:'C',octave:4,span:1,
  learn:'Listen to four short notes followed by two longer ones. Count a steady pulse; longer notes last twice as long.',why:'Rhythm turns pitches into musical phrases. In guided practice, focus on the notes first; the demo shows the timing.',fact:'In common 4/4 time, a quarter note represents one beat and a half note represents two.',source:'https://www.musictheory.net/lessons/11',steps:melody([60,62,64,65,67,60],{4:2,5:2})},
 {id:'ode',type:'Song Lab',title:'Ode to Joy',composer:'Ludwig van Beethoven',period:'Classical / early Romantic · 1824',length:'4 min',skill:'Stepwise melody and phrasing',key:'C major (transposed)',root:'C',octave:4,span:1,
  learn:'Learn the first two phrases of the famous theme. Notice the repeated notes, then small steps upward and downward.',why:'Small intervals and repeated patterns help you recognize and remember melodies.',fact:'The theme comes from the finale of Beethoven’s Ninth Symphony, which premiered in 1824. This is a simplified right-hand version, not the full orchestral score.',source:'https://imslp.org/wiki/Symphony_No.9,_Op.125_(Beethoven,_Ludwig_van)',steps:melody([64,64,65,67,67,65,64,62,60,60,62,64,64,62,62,64,64,65,67,67,65,64,62,60,60,62,64,62,60,60],{14:2,29:2})},
 {id:'twinkle',type:'Song Lab',title:'Ah, vous dirai-je, maman',composer:'Traditional French melody / Mozart variations',period:'Classical · c. 1780–82',length:'3 min',skill:'Perfect fifths, repeated motifs',key:'C major',root:'C',octave:4,span:1,
  learn:'Play the familiar opening phrase sometimes called Twinkle, Twinkle, Little Star. Listen to the jump from C to G.',why:'The opening leap is a perfect fifth. Learning to hear it helps with interval recognition and playing by ear.',fact:'Mozart wrote twelve variations on this older French melody, K. 265. He did not compose the original tune.',source:'https://imslp.org/wiki/12_Variations_on_%22Ah_vous_dirais-je%2C_Maman%22%2C_K.265_%28Mozart%2C_Wolfgang_Amadeus%29',steps:melody([60,60,67,67,69,69,67,65,65,64,64,62,62,60],{6:2,13:2})},
 {id:'minuet',type:'Song Lab',title:'Minuet in G major',composer:'Christian Pezold',period:'Baroque · 18th century',length:'4 min',skill:'Three-beat phrasing and G major',key:'G major',root:'G',octave:4,span:2,
  learn:'Try the opening right-hand phrase in groups of three beats. Start on D5, then G4, A4, B4, and C5. The paired short notes are eighth notes.',why:'This introduces a dance pulse and a melody spanning more than five fingers.',fact:'The minuet appears in Anna Magdalena Bach’s notebook. It was once attributed to J. S. Bach, but is now attributed to Christian Pezold.',source:'https://imslp.org/wiki/Minuet_in_G_major_%28Pezold%2C_Christian%29',steps:[{notes:[74],beats:1},{notes:[67],beats:.5},{notes:[69],beats:.5},{notes:[71],beats:.5},{notes:[72],beats:.5},{notes:[74],beats:1},{notes:[67],beats:1},{notes:[67],beats:1}]}
];
const semitones={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
export function parsePracticeNotes(value){
 const clean=String(value||'').trim(); if(!clean)throw Error('Enter at least one note, such as C4 D4 E4.');
 const matches=clean.match(/\[[^\]]+\](?::[\d.]+)?|[^\s]+/g)||[];
 if(matches.length>64)throw Error('Use up to 64 note or chord groups.');
 return matches.map(token=>{
  const m=token.match(/^(\[[^\]]+\]|[A-Ga-g][#b♯♭]?[345])(?::([\d.]+))?$/);
  if(!m)throw Error('Use C4, F#4, or [C4,E4,G4], with optional beats like C4:2.');
  const beats=m[2]?Number(m[2]):1;if(![.5,1,2,3,4].includes(beats))throw Error('Use 0.5, 1, 2, 3, or 4 beats.');
  const notes=m[1].startsWith('[')?m[1].slice(1,-1).split(',').map(s=>s.trim()):[m[1]];
  const midi=notes.map(n=>{const a=n.match(/^([A-Ga-g])([#b♯♭]?)([345])$/);if(!a)throw Error('Use note names with an octave from 3 to 5.');return 12*(Number(a[3])+1)+semitones[a[1].toUpperCase()]+(['#','♯'].includes(a[2])?1:['b','♭'].includes(a[2])?-1:0);});
  if(new Set(midi).size!==midi.length||midi.length>5)throw Error('Use up to five distinct notes per chord.');
  return {notes:midi,beats};
 });
}
export function lessonRange(steps){const pitches=steps.flatMap(s=>s.notes),lo=Math.min(...pitches),hi=Math.max(...pitches),octave=Math.floor(lo/12)-1,span=Math.ceil((hi-12*(octave+1))/12)||1;if(span>2||octave<2||octave>5)throw Error('Keep a practice phrase within two octaves.');return {octave,span};}
export function checkPracticeNote(target,matched,midi){
 if(!target.includes(midi))return {matched,correct:false,complete:false};
 const next=[...new Set([...matched,midi])];return {matched:next,correct:true,complete:target.every(n=>next.includes(n))};
}
export function stepMilliseconds(beats,bpm){return Math.round(beats*60000/bpm);}
