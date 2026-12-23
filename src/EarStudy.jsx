import React,{useState,useRef} from 'react'
import {getAccountSnapshot,lookupMusicMetadata} from './accountStorage.js'
const pitch='C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
function estimate(data,rate,from,to){
 const weights=Array(12).fill(0)
 let count=0,last=-1;const line=[]
 for(let t=from;t<to-.12;t+=Math.max(.13,(to-from)/65)){
 let peak=0,key=0,midi=0
 for(let m=36;m<85;m++){
 let w=2*Math.cos(2*Math.PI*440*2**((m-69)/12)/rate),a=0,b=0
 for(let i=Math.floor(t*rate);i<Math.floor((t+.12)*rate);i++){let z=data[i]+w*a-b;b=a;a=z}
 let v=a*a+b*b-w*a*b
 if(v>peak){peak=v;key=m%12;midi=m}
 }
 if(peak>1){weights[key]++;count++;if(last!==midi&&line.length<64)line.push(midi);last=midi}
 }
 if(!count)return 'No clear pitches. Try a louder or longer passage.'
 const fits=[]
 for(let [mode,profile] of [['major',[6,2,3,2,4,4,2,5,2,4,2,3]],['minor',[6,2,3,5,2,4,2,5,4,2,3,3]]])
 pitch.forEach((n,k)=>fits.push([weights.reduce((s,x,i)=>s+x*profile[(i-k+12)%12],0),n+' '+mode]))
 fits.sort((a,b)=>b[0]-a[0])
 return {line,description:'Try '+pitch.filter((n,i)=>weights[i]).sort((a,b)=>weights[pitch.indexOf(b)]-weights[pitch.indexOf(a)]).slice(0,4).join(', ')+'. Possible keys: '+fits[0][1]+' or '+fits[1][1]+'. Check by ear, especially with vocals and chords.'}
}
import {parseLink} from './listeningLogic.js'
import {noteName} from './pianoTheory.js'
import {parsePractice,chordMatches} from './practiceNotes.js'
import SavedInputs from './SavedInputs.jsx'
import PianoScore from './PianoScore.jsx'
export default function EarStudy({play,stop,played,captured,fit}){
 const [link,L]=useState(''),[start,A]=useState(0),[end,B]=useState(15),[info,I]=useState(''),file=useRef(),audio=useRef()
 const [name,N]=useState(''),[text,T]=useState(''),[player,P]=useState(false),[step,G]=useState(-1),[hint,H]=useState(''),[score,Q]=useState(''),[analysis,Z]=useState(''),job=useRef(0)
 const track=parseLink(link),spotify=track?.provider==='Spotify',id=track?.key.split(':')[1]
 const valid=start!==''&&end!==''&&+start>=0&&+end>+start&&+end<=86400
 let notes=[],error='',sheet=''
 try{notes=parsePractice(text)}catch(e){error=e.message}
 try{const url=new URL(score);if(url.protocol==='https:'&&!url.username&&!url.password)sheet=url.href}catch{}
 const matches=chordMatches(notes)
 const data=(!link.trim()||track)&&valid&&!error&&(!score||sheet)&&(track||notes.length||sheet)?{link:track?.href||'',start,end,name,text,score:sheet,analysis}:null
 function reset(){job.current++;P(false);G(-1);H('');I('');Z('');audio.current?.stop();stop()}
 function edit(v){T(v);G(-1);H('');Z('')}
 function restore(v){if(v.link&&!parseLink(v.link))throw Error();parsePractice(v.text);reset();L(v.link);A(v.start);B(v.end);N(v.name);T(v.text);Q(v.score);Z(v.analysis||'');file.current.value=''}
 async function identify(){
  const token=++job.current;I('Looking up title and artist…')
  try{const x=await lookupMusicMetadata(track.key);if(token!==job.current)return;if(!x?.title)throw Error();N([x.title,x.artist].filter(Boolean).join(' · ').slice(0,140));I('Check the title and artist against the player.')}catch{if(token===job.current)I('Title unavailable. Enter the song and artist manually.')}
 }
 async function study(){
  const f=file.current.files[0];if(!f||f.size>32000000)return I('Choose an audio file under 32 MB.')
  const token=++job.current;let ctx
  try{ctx=new AudioContext();const buffer=await ctx.decodeAudioData(await f.arrayBuffer());if(token!==job.current)return
   if(+end>buffer.duration||end-start<.25)return I('Choose at least a quarter second within this recording.')
   const result=estimate(buffer.getChannelData(0),buffer.sampleRate,+start,+end)
   if(result.line){edit(result.line.map(noteName).join(' '));Z(result.description);I('Estimated dominant pitches, up to 64 changes. Check them against your score.')}else I(result)
   audio.current?.stop();let node=ctx.createBufferSource();node.buffer=buffer;node.connect(ctx.destination);node.onended=()=>ctx.close();audio.current=node;node.start(0,+start,end-start)
  }catch{I('Try a supported MP3 or WAV recording.')}finally{if(ctx&&audio.current?.context!==ctx)ctx.close()}
 }
 React.useEffect(()=>()=>{job.current++;audio.current?.stop()},[])
 React.useEffect(()=>{
  if(!played||step<0||!notes.length)return
  if(played.midi!==notes[step])return H('You played '+noteName(played.midi)+'. Try '+noteName(notes[step])+'.')
  if(step+1===notes.length){G(-1);H('Phrase complete. Try it again slowly.')}
  else{G(step+1);fit([notes[step+1]],true);H('Correct. Next, play '+noteName(notes[step+1])+'.')}
 },[played])
 return <details className="piano-card song-study"><summary>Learn by ear · song practice</summary>
 {getAccountSnapshot().user&&!getAccountSnapshot().diningOnly&&<a href="https://open.spotify.com/playlist/4JYOFpQgscq2PHaHSOJEIb" target="_blank" rel="noreferrer">Choose a song from PIANO</a>}
 <div className="piano-controls"><label>Song link<input value={link} placeholder="YouTube or Spotify" onChange={e=>{reset();L(e.target.value);N('')}}/></label>
 <label>Song and artist<input value={name} maxLength={140} onChange={e=>N(e.target.value)}/></label>
 <label>Start (seconds)<input type="number" min="0" value={start} onChange={e=>{A(e.target.value);P(false)}}/></label><label>End (seconds)<input type="number" min="0" value={end} onChange={e=>{B(e.target.value);P(false)}}/></label></div>
 {link&&!track&&<p role="alert">Use a Spotify track or YouTube video link.</p>}
 {!valid&&<p role="alert">End must be later than start, within 24 hours.</p>}
 <SavedInputs label="practice" kind="practice" value={data} title={(name||(track?track.provider+' '+id:'Practice'))+' · '+start+'–'+end+'s'} restore={restore}/>
 {track&&<><div className="piano-actions"><button onClick={()=>P(!player)} disabled={!valid}>{player?'Close player':'Load '+track.provider+' player'}</button><button onClick={identify}>Find title and artist</button><a target="_blank" rel="noreferrer" href={track.href}>Open in {track.provider}</a></div>
 {spotify&&<p>Spotify controls playback and preview length. Cue {start} to {end} seconds manually.</p>}
 {player&&valid&&<iframe title="Song practice player" height={spotify?155:220} src={spotify?'https://open.spotify.com/embed/track/'+id:track.embed+'?start='+Math.floor(+start)+'&end='+Math.ceil(+end)} allow="encrypted-media; fullscreen; picture-in-picture" referrerPolicy="no-referrer"/>}</>}
 <details><summary>100 Summers · Rainbow Kitten Surprise</summary>
 <p>Working key: G♭ major (same keys as F♯ major). Beatport and the capo-adjusted guitar chart suggest G♭. Confirm against the recording. These are practice chords, not a verified piano arrangement.</p>
 <p><a target="_blank" rel="noreferrer" href="https://www.beatport.com/track/100-summers/26705848">Key reference</a> · <a target="_blank" rel="noreferrer" href="https://www.guitartabsexplorer.com/rainbow-kitten-surprise/100-summers-chords">Guitar chart</a></p>
 <button type="button" onClick={()=>{reset();L('https://www.youtube.com/watch?v=TeTfEypRjcg');N('100 Summers · Rainbow Kitten Surprise');A(0);B(15);P(true)}}>Load official recording</button>
 <p>Choose a chord, listen together, then practice one note at a time. The staff may use equivalent sharp names.</p>
 <div className="piano-actions">{[['G♭ major','Gb3 Bb3 Db4'],['D♭ major','Db3 F3 Ab3'],['E♭ minor','Eb3 Gb3 Bb3'],['C♭ major','B2 Eb3 Gb3']].map(([label,pitches])=><button type="button" key={label} onClick={()=>{N('100 Summers · Rainbow Kitten Surprise');edit(pitches);play([parsePractice(pitches)],1400)}}>{label}</button>)}</div></details>
 <p>Streaming links cannot supply sheet music. Enter a phrase from your score, use captured keys, or estimate a melody from an audio file.</p>
 <label>Sheet music link (optional)<input type="url" value={score} placeholder="https://…" onChange={e=>Q(e.target.value)}/></label>
 {sheet?<a href={sheet} target="_blank" rel="noreferrer">Open score</a>:score?<p>Enter an HTTPS score link.</p>:null}
 {name.trim()&&<p><a href={'https://www.musicnotes.com/search/go?w='+encodeURIComponent(name)} target="_blank" rel="noreferrer">Search Musicnotes for this title</a></p>}
 <label>Practice notes<input aria-label="Practice notes" value={text} maxLength={400} placeholder="C4 E4 G4" onChange={e=>edit(e.target.value)}/></label>
 <button disabled={!captured.length} onClick={()=>edit(captured.map(noteName).join(' '))}>Use captured notes</button>
 {error&&<p role="alert">{error}</p>}
 {notes.length>0&&<><PianoScore steps={notes.map(n=>({notes:[n],beats:1}))} clef="grand" label="Practice pitches on the grand staff"/>
 <p>Equal beats, rhythm omitted. {matches.length?'If played together: '+matches.join(' or ')+'.':'No exact chord match for this set of pitches.'}</p>
 <div className="piano-actions"><button onClick={()=>play(notes.map(n=>[n]),850)}>Play slowly</button>{notes.length<=10&&<button onClick={()=>play([notes],1300)}>Hear together</button>}
 <button onClick={()=>{stop();fit([notes[0]],true);G(0);H('Play '+noteName(notes[0])+' on the keyboard above.')}}>Teach me</button>
 {step>=0&&<button onClick={()=>play([[notes[step]]],850)}>Hear next note</button>}
 <button onClick={()=>{stop();G(-1);H('')}}>Stop practice</button></div><p role="status">{hint}</p></>}
 <details><summary>Estimate notes and key from audio</summary><p>Use a recording you have permission to analyze. The file stays on this device. Saving practice keeps only the link, times, entered details, and estimates. Mixed recordings may give inaccurate results.</p>
 <input aria-label="Audio for ear training" type="file" accept="audio/*" ref={file}/><button disabled={!valid} onClick={study}>Play &amp; estimate</button> <button onClick={()=>{job.current++;audio.current?.stop()}}>Stop clip</button></details>
 <p role="status">{info}</p>{analysis&&<p>{analysis}</p>}</details>
}
