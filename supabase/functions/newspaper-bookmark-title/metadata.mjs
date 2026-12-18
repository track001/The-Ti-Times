// Only public article paths at trusted publishers; never an unrestricted URL proxy.
const HOSTS=new Set([
 'www.reuters.com','reuters.com','apnews.com','www.apnews.com','www.bbc.com','www.bbc.co.uk','bbc.com',
 'www.nytimes.com','www.washingtonpost.com','www.theguardian.com','www.npr.org','www.forbes.com',
 'www.hollywoodreporter.com','www.variety.com','variety.com','deadline.com','www.ign.com','www.gamespot.com',
 'arxiv.org','www.arxiv.org','dl.acm.org','ieeexplore.ieee.org','www.nature.com','www.science.org','www.pnas.org',
 'www.sciencedirect.com','www.frontiersin.org','journals.plos.org','pubmed.ncbi.nlm.nih.gov','pmc.ncbi.nlm.nih.gov',
 'www.bleepingcomputer.com','bleepingcomputer.com','thehackernews.com','www.securityweek.com','krebsonsecurity.com',
 'www.cisa.gov','www.nasa.gov','spacenews.com','www.faa.gov','climbingbusinessjournal.com','www.climbingbusinessjournal.com',
 'www.climbing.com','www.8a.nu','www.planetmountain.com','www.chess.com','www.pcgamer.com','www.polygon.com',
 'www.eurogamer.net','www.rockpapershotgun.com','store.steampowered.com','track001.github.io'
]);
const isSubstack=h=>h==='substack.com'||/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.substack\.com$/.test(h);
export function titleRequest(raw){
 if(typeof raw!=='string'||raw.length>4096)return null;
 let u;try{u=new URL(raw)}catch{return null}
 if(u.protocol!=='https:'||u.port||u.username||u.password)return null;
 const host=u.hostname.toLowerCase(), path=u.pathname;
 if(/%(?:00|0[ad]|2f|5c)|[\\\u0000-\u001f]/i.test(path)||path.length>1200)return null;
 if((host==='doi.org'||host==='dx.doi.org'||host==='dl.acm.org'||host==='ieeexplore.ieee.org')){
  const doi=path.match(/(?:^|\/)10\.\d{4,9}\/[A-Za-z0-9._;()/:+-]+$/)?.[0]?.replace(/^\//,'');
  if(doi&&doi.length<=250)return {url:'https://api.crossref.org/works/'+encodeURIComponent(doi),kind:'crossref'};
 }
 if(isSubstack(host)){
  if(!/^\/(?:p\/[a-z0-9_-]+|home\/post\/p-\d+)\/?$/i.test(path))return null;
 }else if(!HOSTS.has(host)||path==='/'||/\/(?:api|auth|oauth|login|logout|account|admin|user|profile|search|subscribe|checkout|redirect|proxy)(?:\/|$)/i.test(path)){
  // Only explicitly allowed publisher article pages. Reject endpoints likely
  // to use credentials, perform actions, or redirect outside the allowlist.
  return null;
 }
 if(host==='arxiv.org'||host==='www.arxiv.org'){
  const abs=path.match(/^\/(?:abs|pdf|html)\/([a-z0-9.\/-]+?)(?:\.pdf)?$/i);
  if(!abs)return null;
  return {url:'https://arxiv.org/abs/'+abs[1],kind:'html'};
 }
 u.search='';u.hash='';
 return {url:u.toString(),kind:'html'};
}

export function plainTitle(value){
 if(typeof value!=='string')return null;
 const named={amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' ',ndash:'–',mdash:'—',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“',hellip:'…'};
 const title=value.replace(/<[^>]*>/g,'').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(m,n)=>{
  if(n[0]==='#'){const c=n[1].toLowerCase()==='x'?parseInt(n.slice(2),16):parseInt(n.slice(1),10);return c>0&&c<=0x10ffff?String.fromCodePoint(c):m}return named[n.toLowerCase()]??m;
 }).replace(/[\s\u0000-\u001f]+/g,' ').trim();
 if(!title||title.length>1000||/^(?:just a moment|access denied|attention required|sign in|subscribe|robot check|page not found|error|security check|request blocked|forbidden|verify you are human|too many requests|loading)(?:\b|$)/i.test(title))return null;
 return title;
}
export function htmlTitle(html){
 const meta={};
 for(const item of html.matchAll(/<meta\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)){
  const attrs={};
  for(const m of item[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))attrs[m[1].toLowerCase()]=m[2]??m[3]??m[4];
  const k=(attrs.name||attrs.property||'').toLowerCase();if(k&&!meta[k])meta[k]=attrs.content;
 }
 // Scholarly citation titles are authoritative; structured article headlines
 // and Open Graph titles are less likely to omit the title than URL slugs.
 if(plainTitle(meta.citation_title))return plainTitle(meta.citation_title);
 for(const match of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  try{const data=JSON.parse(match[1]);const rows=Array.isArray(data)?data:Array.isArray(data?.['@graph'])?data['@graph']:[data];for(const row of rows){
   const type=Array.isArray(row?.['@type'])?row['@type']:[row?.['@type']];if(type.some(t=>['Article','NewsArticle','BlogPosting','ScholarlyArticle','TechArticle'].includes(t))&&plainTitle(row.headline))return plainTitle(row.headline);
  }}catch{}
 }
 return plainTitle(meta['og:title'])||plainTitle(meta['twitter:title'])||plainTitle(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
}
export function crossrefTitle(data){return plainTitle(data?.message?.title?.[0])}
export async function readLimited(response,max=524288){
 const reader=response.body?.getReader();if(!reader)return '';
 let size=0,result='';const decoder=new TextDecoder();
 try{while(true){const {done,value}=await reader.read();if(done)break;const remainder=max-size;size+=value.length;result+=decoder.decode(value.subarray(0,Math.max(0,remainder)),{stream:true});if(size>=max){await reader.cancel();break}}return result+decoder.decode()}finally{reader.releaseLock()}
}
export async function lookupPublicTitle(raw,fetcher=fetch){
 let target=titleRequest(raw);if(!target)return null;
 for(let i=0;i<3;i++){
  const response=await fetcher(target.url,{redirect:'manual',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(4500),headers:{Accept:target.kind==='crossref'?'application/json':'text/html,application/xhtml+xml','User-Agent':'NewspaperBookmarkTitle/1.0'}});
  if(response.status>=300&&response.status<400){
   const redirect=response.headers.get('location');await response.body?.cancel();
   // Never follow a redirect to a non-approved destination.
   if(!redirect||target.kind==='crossref')return null;
   target=titleRequest(new URL(redirect,target.url).href);if(!target)return null;continue;
  }
  if(!response.ok){await response.body?.cancel();return null}
  const type=response.headers.get('content-type')||'';
  if(target.kind==='crossref'){if(!type.includes('json')){await response.body?.cancel();return null}return crossrefTitle(JSON.parse(await readLimited(response)))}
  if(!/text\/html|application\/xhtml\+xml/i.test(type)){await response.body?.cancel();return null}
  return htmlTitle(await readLimited(response));
 }
 return null;
}
