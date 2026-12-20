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
