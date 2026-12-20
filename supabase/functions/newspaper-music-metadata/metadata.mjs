// Fixed provider endpoints; no arbitrary URL fetching, no audio fetching.
export function providerTargets(key){
 if(typeof key!=='string')return null;
 const s=key.match(/^spotify:([A-Za-z0-9]{22})$/),y=key.match(/^youtube:([A-Za-z0-9_-]{11})$/);
 if(s){const page='https://open.spotify.com/track/'+s[1];return {provider:'Spotify',page,oembed:'https://open.spotify.com/oembed?url='+encodeURIComponent(page)};}
 if(y){const page='https://www.youtube.com/watch?v='+y[1];return {provider:'YouTube',oembed:'https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(page)};}
 return null;
}
function plain(s,max=120){
 if(typeof s!=='string')return '';
 const named={amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' ',ndash:'–',mdash:'—',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“'};
 const value=s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(m,n)=>{
  if(n[0]==='#'){const a=n[1].toLowerCase()==='x'?parseInt(n.slice(2),16):parseInt(n.slice(1),10);return a>0&&a<=0x10ffff?String.fromCodePoint(a):m;}
  return named[n.toLowerCase()]??m;
 }).replace(/[\s\u0000-\u001f]+/g,' ').trim();
 if(/^(?:just a moment|access denied|attention required|page not found|request blocked|forbidden|verify you are human|loading)(?:\b|$)/i.test(value))return '';
 return [...value].slice(0,max).join('');
}
export function spotifyMetadata(html,oembed={}){
 const meta={};
 for(const item of html.matchAll(/<meta\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)){
   const attrs={};for(const m of item[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))attrs[m[1].toLowerCase()]=m[2]??m[3]??m[4];
   const key=(attrs.property||attrs.name||'').toLowerCase();if(key&&!meta[key])meta[key]=attrs.content;
 }
 const pageTitle=plain(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1],400);
 const match=pageTitle.match(/^(.*?)\s+-\s+song(?: and lyrics)? by (.*?)\s*\|\s*Spotify$/i);
 const description=plain(meta['og:description']||meta.description,400);
 const artistFromDescription=description.match(/^(.*?)\s*·\s*Song\s*·/i)?.[1]||'';
 return {title:plain(oembed.title||match?.[1]||meta['og:title'],100),artist:plain(oembed.author_name||match?.[2]||artistFromDescription,120)};
}
async function readLimited(response,max){
 if(!response.ok){await response.body?.cancel();return '';}
 const reader=response.body?.getReader();if(!reader)return '';
 let size=0,out='';const decoder=new TextDecoder();
 try{while(true){const {done,value}=await reader.read();if(done)break;const remaining=max-size;size+=value.length;out+=decoder.decode(value.subarray(0,Math.max(0,remaining)),{stream:true});if(size>=max){await reader.cancel();break;}}return out+decoder.decode();}finally{reader.releaseLock();}
}
export async function getPublicMusicMetadata(key,fetcher=fetch){
 const targets=providerTargets(key);if(!targets)return {title:'',artist:''};
 const get=async(url,kind,max)=>{try{const r=await fetcher(url,{redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(5000),headers:{Accept:kind,'Accept-Language':'en-US,en;q=0.9'}});return await readLimited(r,max);}catch{return '';}};
 const [raw,html]=await Promise.all([get(targets.oembed,'application/json',65536),targets.page?get(targets.page,'text/html',524288):Promise.resolve('')]);
 let data={};try{data=JSON.parse(raw)||{};}catch{}
 return targets.provider==='Spotify'?spotifyMetadata(html,data):{title:plain(data.title,100),artist:plain(data.author_name,120)};
}

// YouTube's supported public search API. Match conservatively so a cover,
// live performance, or unrelated upload is not silently substituted.
const videoId=/^[A-Za-z0-9_-]{11}$/;
const words=s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
export function chooseYouTubeMatch(items,title,artist){
 const titleWords=words(title),artistWords=words(String(artist).split(/,|&| feat\.? | ft\.? /i)[0]);
 if(!titleWords.length||!artistWords.length)return null;
 const source=words(title+' '+artist).join(' ');
 const excluded=/\b(cover|karaoke|reaction|tutorial|sped up|slowed|nightcore|live|remix|instrumental|acoustic|piano version|extended mix)\b/i;
 const scored=(Array.isArray(items)?items:[]).flatMap(item=>{
   const id=item?.id?.videoId,t=plain(item?.snippet?.title,180),c=plain(item?.snippet?.channelTitle,120);
   if(!videoId.test(id||'')||!t)return [];
   const label=words(t).join(' '),hay=new Set(words(t+' '+c)),maybe=label.match(excluded);
   if(maybe&&!source.includes(maybe[0].toLowerCase()))return [];
   if(!titleWords.every(w=>words(t).includes(w))||!artistWords.every(w=>hay.has(w)))return [];
   const quality=(/\b(official (?:audio|music video)|topic)\b/i.test(t+' '+c)?3:0)+(label.includes(titleWords.join(' '))?2:0)+(artistWords.every(w=>words(c).includes(w))?2:0);
   return [{youtubeId:id,videoTitle:t,videoChannel:c,quality}];
 }).sort((a,b)=>b.quality-a.quality);
 return scored[0]||null;
}
export async function getYouTubeMatch(title,artist,apiKey,fetcher=fetch){
 if(!apiKey||!title||!artist)return {youtubeId:'',videoStatus:apiKey?'missing_metadata':'manual'};
 try{
  const u=new URL('https://www.googleapis.com/youtube/v3/search');
  for(const [k,v] of Object.entries({part:'snippet',type:'video',videoEmbeddable:'true',videoSyndicated:'true',videoCategoryId:'10',maxResults:'5',q:title+' '+artist+' official audio',key:apiKey}))u.searchParams.set(k,v);
  const r=await fetcher(u.toString(),{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(7000),headers:{Accept:'application/json'}});
  const payload=JSON.parse(await readLimited(r,196608)||'{}');
  const result=chooseYouTubeMatch(payload.items,title,artist);
  return result?{...result,videoStatus:'matched'}:{youtubeId:'',videoStatus:r.ok?'not_found':'unavailable'};
 }catch{return {youtubeId:'',videoStatus:'unavailable'};}
}

// Optional no-key fallback via public MusicBrainz recording relationships.
// Requests are serialized and spaced for the service's one-request/s limit.
// Fail closed on ambiguous matches; do not scrape YouTube.
let mbBusy=false;
function validYouTubeId(url){
 try{const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password||u.port)return '';const id=u.hostname==='youtu.be'?u.pathname.slice(1):['www.youtube.com','youtube.com','music.youtube.com'].includes(u.hostname)&&u.pathname==='/watch'?u.searchParams.get('v'):'';return videoId.test(id||'')?id:'';}catch{return '';}
}
export async function getMusicBrainzMatch(title,artist,fetcher=fetch,sleep=ms=>new Promise(r=>setTimeout(r,ms))){
 if(!title||!artist||mbBusy)return {youtubeId:'',videoStatus:'manual'};
 mbBusy=true;
 try{
  const get=async u=>{const r=await fetcher(u,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(4000),headers:{Accept:'application/json','User-Agent':'PersonalNewspapers/1.0 (https://track001.github.io/The-Ti-Times/)'}});return JSON.parse(await readLimited(r,131072)||'{}');};
  const first=String(artist).split(/,|&| feat\.? /i)[0].trim(),escape=s=>s.replace(/["\\]/g,'\\$&');
  const url=new URL('https://musicbrainz.org/ws/2/recording');
  url.searchParams.set('query','recording:"'+escape(title)+'" AND artistname:"'+escape(first)+'"');url.searchParams.set('limit','5');url.searchParams.set('fmt','json');
  const collection=await get(url.toString());
  const candidates=(collection.recordings||[]).filter(r=>words(r.title).join(' ')===words(title).join(' ')&&r['artist-credit']?.some(a=>words(a.artist?.name||a.name).join(' ')===words(first).join(' '))&&/^[a-f0-9-]{36}$/i.test(r.id)&&Number(r.score)>=90);
  if(candidates.length!==1)return {youtubeId:'',videoStatus:'manual'};
  await sleep(1100);
  const row=await get('https://musicbrainz.org/ws/2/recording/'+candidates[0].id+'?inc=url-rels&fmt=json');
  const ids=[...new Set((row.relations||[]).filter(r=>['free streaming','streaming','video'].includes(r.type)).map(r=>validYouTubeId(r.url?.resource)).filter(Boolean))];
  if(ids.length!==1)return {youtubeId:'',videoStatus:'manual'};
  const video=await getPublicMusicMetadata('youtube:'+ids[0],fetcher);
  if(!video.title||!words(title).every(w=>words(video.title).includes(w)))return {youtubeId:'',videoStatus:'manual'};
  return {youtubeId:ids[0],videoTitle:video.title,videoChannel:video.artist,videoStatus:'matched'};
 }catch{return {youtubeId:'',videoStatus:'manual'};}
 finally{await sleep(1100);mbBusy=false;}
}
