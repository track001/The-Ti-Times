export const FAA_URL='https://nasstatus.faa.gov/api/airport-status-information';
export const STATE_URL='https://travel.state.gov/en/international-travel/travel-advisories.html/page';
const plain=s=>String(s||'').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]*>/g,' ').replace(/&(?:amp|lt|gt|quot|apos|nbsp|#39|#8217);/g,m=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&nbsp;':' ','&#39;':"'",'&#8217;':"’"}[m])).replace(/\s+/g,' ').trim();
const tags=(s,t)=>[...s.matchAll(new RegExp('<'+t+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+t+'\\s*>','gi'))].map(m=>m[1]);
const field=(s,t)=>plain(tags(s,t)[0]);
export function parseFAA(xml,now=Date.now()){
 if(!/<AIRPORT_STATUS_INFORMATION\b/i.test(xml)||!/<\/AIRPORT_STATUS_INFORMATION>/i.test(xml))throw Error('Unexpected FAA format');
 const timestamp=Date.parse(field(xml,'Update_Time'));
 if(!Number.isFinite(timestamp)||timestamp>now+120000||now-timestamp>20*60000)throw Error('FAA data is stale or undated');
 const sections=tags(xml,'Delay_type'),rows=[];
 if(!sections.length)throw Error('No FAA status sections');
 for(const part of sections){
  const kind=field(part,'Name');
  if(!kind)throw Error('Unrecognized FAA status section');
  const codeFields=tags(part,'ARPT').map(plain);
  // Each airport row starts with ARPT; collect its own reason and timing, never another airport's.
  const matches=[...part.matchAll(/<ARPT(?:\s[^>]*)?>\s*([^<]+?)\s*<\/ARPT>/gi)];
  if(codeFields.length!==matches.length)throw Error('Unrecognized FAA airport rows');
  for(let i=0;i<matches.length;i++){
   const raw=matches[i],airport=plain(raw[1]).toUpperCase();
   if(!/^[A-Z0-9]{3,4}$/.test(airport))throw Error('Unrecognized FAA airport code');
   const segment=part.slice(raw.index+raw[0].length,matches[i+1]?.index||part.length);
   const reason=field(segment,'Reason'),timing=['Start','Reopen','End_Time','Average','Avg','Min','Max','Trend'].map(key=>[key,field(segment,key)]).filter(([,v])=>v).map(([k,v])=>k.replaceAll('_',' ')+': '+v).join(' · ');
   rows.push({airport,kind:kind.slice(0,100),reason:reason.slice(0,500),timing:timing.slice(0,300),severity:/closure|ground stop/i.test(kind)?'red':'yellow'});
  }
 }
 return {ok:true,checkedAt:new Date(now).toISOString(),publishedAt:new Date(timestamp).toISOString(),rows};
}
export const countryKey=s=>plain(s).normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function parseState(html,now=Date.now()){
 const rows=[];
 for(const tr of tags(html,'tr')){
  const dataCells=tags(tr,'td'),headingCells=tags(tr,'th');
  const cells=dataCells.length===3&&headingCells.length===1?[headingCells[0],...dataCells]:dataCells;
  if(cells.length<4)continue;
  const levelText=plain(cells[1]),level=Number(levelText.match(/^Level\s+([1-4])\b/i)?.[1]);
  if(!level)continue;
  const name=plain(cells[0]),date=plain(cells[3]),risk=plain(cells[2]),rawLink=cells[0].match(/href\s*=\s*["']([^"']+)["']/i)?.[1];
  if(!name||!/^\d{2}\/\d{2}\/\d{4}$/.test(date)||!rawLink)continue;
  let url;try{url=new URL(rawLink,STATE_URL);if(url.protocol!=='https:'||!['travel.state.gov','www.travel.state.gov'].includes(url.hostname))continue}catch{continue}
  rows.push({country:name.slice(0,100),key:countryKey(name),level,levelText:levelText.slice(0,100),risk:risk.slice(0,500),date,url:url.href});
 }
 // Fail closed if the page layout changes, a bot challenge is returned or the table is incomplete.
 if(rows.length<100)throw Error('Travel advisory table unavailable or incomplete');
 return {ok:true,checkedAt:new Date(now).toISOString(),rows};
}
