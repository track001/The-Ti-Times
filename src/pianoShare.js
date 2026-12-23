export const NOTE_STEP=.35, MAX_NOTES=64;
const validNotes=notes=>Array.isArray(notes)&&notes.length>0&&notes.length<=MAX_NOTES&&notes.every(n=>Number.isInteger(n)&&n>=21&&n<=108);
export const noteLength=notes=>Math.round(notes.length*NOTE_STEP*100)/100;
export function noteRange(notes,start=0,end=noteLength(notes)){
 if(!validNotes(notes))throw Error('Capture 1 to 64 piano notes first.');
 const a=Number(start),b=Number(end);
 if(start===''||end===''||!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<=a||b>noteLength(notes)+.00001)throw Error('Choose a start and end within the captured sequence.');
 return {notes,start:a,end:b};
}
export function pianoHash(notes,start,end){
 const data=noteRange(notes,start,end);return '#piano='+encodeURIComponent(JSON.stringify({v:1,n:data.notes,s:data.start,e:data.end}));
}
export function readPianoHash(hash){
 if(!hash.startsWith('#piano='))return null;
 if(hash.length>2500)throw Error('This piano link is too long.');
 try{const data=JSON.parse(decodeURIComponent(hash.slice(7)));if(data.v!==1||typeof data.s!=='number'||typeof data.e!=='number')throw Error();return noteRange(data.n,data.s,data.e)}catch{throw Error('This piano link is invalid. Capture a new sequence or ask for a fresh link.')}
}
export function clipPianoNotes(notes,start,end){
 const range=noteRange(notes,start,end);
 return range.notes.map((midi,i)=>{
  const a=Math.max(i*NOTE_STEP,range.start),b=Math.min((i+1)*NOTE_STEP,range.end);
  return {midi,at:Math.max(0,a-range.start),duration:Math.max(0,b-a)};
 }).filter(n=>n.duration>1e-6);
}
export function parseSeconds(value){
 if(value==null||value==='')return null;
 const s=String(value).trim();let result;
 if(/^\d+(?:\.\d+)?$/.test(s))result=Number(s);
 else if(/^\d+:\d{2}(?::\d{2})?$/.test(s))result=s.split(':').reduce((a,b)=>a*60+Number(b),0);
 else if(/^(?:\d+h)?(?:\d+m)?(?:\d+s)?$/.test(s)&&s)result=[...s.matchAll(/(\d+)([hms])/g)].reduce((a,m)=>a+Number(m[1])*({h:3600,m:60,s:1}[m[2]]),0);
 else throw Error('Use seconds, mm:ss, or hh:mm:ss.');
 if(!Number.isFinite(result)||result<0||result>86400)throw Error('Time must be between 0 and 24 hours.');
 return result;
}
export function externalMusic(value){
 let u;try{u=new URL(value.trim())}catch{throw Error('Enter a public HTTPS music link.')}
 if(u.protocol!=='https:'||u.username||u.password||u.port)throw Error('Use a public HTTPS music link without credentials.');
 let id=null;
 if(u.hostname==='youtu.be')id=u.pathname.split('/')[1];
 if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(u.hostname)){
  id=u.pathname==='/watch'?u.searchParams.get('v'):/^\/(?:embed|shorts)\//.test(u.pathname)?u.pathname.split('/')[2]:null;
 }
 if(id&&/^[\w-]{11}$/.test(id))return {kind:'youtube',id,url:'https://www.youtube.com/watch?v='+id,start:parseSeconds(u.searchParams.get('start')||u.searchParams.get('t'))??0,end:parseSeconds(u.searchParams.get('end'))};
 if(/\.(?:mp3|m4a|wav|ogg|opus|flac|aac)$/i.test(u.pathname)&&!u.search){const [a,b]=(u.hash.startsWith('#t=')?u.hash.slice(3):'').split(',');u.hash='';return {kind:'audio',url:u.href,start:parseSeconds(a)??0,end:parseSeconds(b)}}
 throw Error('Use a YouTube video or a public direct audio-file URL. This tool does not transcribe audio into notes.');
}
export function musicPlayback(source,start,end){
 const a=parseSeconds(start)??0,b=parseSeconds(end);if(b!==null&&b<=a)throw Error('End time must be after start time.');
 if(source.kind==='youtube'){
  const from=Math.floor(a),to=b===null?null:Math.ceil(b);
  const q=new URLSearchParams({start:String(from),rel:'0'});if(to!==null)q.set('end',String(to));
  return {embed:'https://www.youtube-nocookie.com/embed/'+source.id+'?'+q,link:source.url+'&t='+from+'s'};
 }
 return {embed:null,link:source.url+'#t='+a+(b!==null?','+b:'')};
}
