import React,{useState,useRef} from 'react'
import {getAccountSnapshot} from './accountStorage.js'
const pitch='C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
function estimate(data,rate,from,to){
 const weights=Array(12).fill(0)
 let count=0
 for(let t=from;t<to-.12;t+=Math.max(.13,(to-from)/65)){
 let peak=0,key=0
 for(let m=36;m<85;m++){
 let w=2*Math.cos(2*Math.PI*440*2**((m-69)/12)/rate),a=0,b=0
 for(let i=Math.floor(t*rate);i<Math.floor((t+.12)*rate);i++){let z=data[i]+w*a-b;b=a;a=z}
 let v=a*a+b*b-w*a*b
 if(v>peak){peak=v;key=m%12}
 }
 if(peak>1){weights[key]++;count++}
 }
 if(!count)return 'No clear pitches. Try a louder or longer passage.'
 const fits=[]
 for(let [mode,profile] of [['major',[6,2,3,2,4,4,2,5,2,4,2,3]],['minor',[6,2,3,5,2,4,2,5,4,2,3,3]]])
 pitch.forEach((n,k)=>fits.push([weights.reduce((s,x,i)=>s+x*profile[(i-k+12)%12],0),n+' '+mode]))
 fits.sort((a,b)=>b[0]-a[0])
 return 'Try '+pitch.filter((n,i)=>weights[i]).sort((a,b)=>weights[pitch.indexOf(b)]-weights[pitch.indexOf(a)]).slice(0,4).join(', ')+'. Possible keys: '+fits[0][1]+' or '+fits[1][1]+'. Check by ear, especially with vocals and chords.'
}
export default function EarStudy(){
 const [link,L]=useState(''),[start,A]=useState(0),[end,B]=useState(15),[info,I]=useState(''),file=useRef(),audio=useRef()
 const match=link.trim().match(/^https:\/\/(?:(?:www\.|music\.)?youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{11})/),song=link.trim().match(/^https:\/\/open\.spotify\.com\/track\/([a-zA-Z0-9]{22})/)
 const valid=start>=0&&end>start
 async function study(){
 const f=file.current.files[0];if(!f||f.size>32000000)return I('Choose an audio file under 32 MB.')
 let ctx
 try{ctx=new AudioContext();const buffer=await ctx.decodeAudioData(await f.arrayBuffer());if(end>buffer.duration||end-start<.25)return I('Choose at least a quarter second within this recording.')
 I(estimate(buffer.getChannelData(0),buffer.sampleRate,start,end));audio.current?.stop();let node=ctx.createBufferSource();node.buffer=buffer;node.connect(ctx.destination);node.onended=()=>ctx.close();audio.current=node;node.start(0,start,end-start);return
 }catch{I('Try a supported MP3 or WAV recording.')}finally{if(ctx&&audio.current?.context!==ctx)ctx.close()}
 }
 React.useEffect(()=>()=>audio.current?.stop(),[])
 return <details className="piano-card"><summary>Learn by ear · song practice</summary>
 {getAccountSnapshot().user&&!getAccountSnapshot().diningOnly&&<a href="https://open.spotify.com/playlist/4JYOFpQgscq2PHaHSOJEIb" target="_blank" rel="noreferrer">Choose a song from PIANO</a>}
 <div className="piano-controls"><label>Song link<input value={link} placeholder="YouTube or Spotify" onChange={e=>L(e.target.value)}/></label><label>Start (seconds)<input type="number" min="0" value={start} onChange={e=>A(+e.target.value)}/></label><label>End (seconds)<input type="number" min="0" value={end} onChange={e=>B(+e.target.value)}/></label></div>
 {match&&valid?<a target="_blank" rel="noreferrer" href={'https://www.youtube.com/embed/'+match[1]+'?start='+Math.floor(start)+'&end='+Math.ceil(end)}>Open selected clip</a>:song?<a target="_blank" rel="noreferrer" href={'https://open.spotify.com/track/'+song[1]}>Open Spotify and cue {start}s</a>:link?'Check the link and time range.':null}
 <p>Listen for the note that feels like home. Find it on the keys. Count strong beats in groups of three (3/4) or four (4/4). For 6/8, try two groups of three. A cadence is the way a phrase ends. Try G7 to C and listen for the landing.</p>
 <p>Links open the player. To estimate notes and key, select a recording you have permission to use. Audio stays on this device.</p><input aria-label="Audio for ear training" type="file" accept="audio/*" ref={file}/><button disabled={!valid} onClick={study}>Play & estimate</button> <button onClick={()=>audio.current?.stop()}>Stop clip</button><p role="status">{info}</p></details>
}
