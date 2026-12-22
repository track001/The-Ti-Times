export const GRITSTONE={"title":"Gritstone 2027","venue":"Greeley Climbing Collective","location":"Greeley, CO","address":"1516 8th Ave, Greeley, CO 80631","date":"2027-01-17","url":"https://climbingcollective.co/greeley-events","registration":"https://climbingcollective.portal.approach.app/event/3827/booking/73122","waiver":"https://climbingcollective.portal.approach.app/","schedule":"7:30 AM | Open check-in\n8:00–11:00 AM | Open qualification (redpoint)\n11:00 AM | Citizens check-in\n11:30 AM–3:30 PM | Citizens redpoint round\nApprox. 5:30–8:00 PM | Open onsight finals\nAwards afterward; schedule subject to change.","details":"Annual bouldering competition with prizes, vendors, and live DJ. Open and Citizens divisions.","pricing":"Not published on organizer page; check registration for current price and early-bird deadline.","deadline":"","notes":"","placements":"","results":"","photos":"","finals":"","waiver_ti":false,"waiver_cameron":false,"archived":false};
export const emptyEvent=()=>({title:'',venue:'',location:'',date:'',endDate:'',qualifierDate:'',finalDate:'',citizenDate:'',tiDivision:'',cameronDivision:'',tiSession:'',cameronSession:'',url:'',registration:'',address:'',waiver:'',schedule:'',details:'',pricing:'',deadline:'',earlyBird:'',notes:'',placements:'',results:'',photos:'',finals:'',waiver_ti:false,waiver_cameron:false,archived:false});
export function cleanUrl(input){if(!input)return '';try{let s=String(input).trim().replace(/[.,;]+$/,'');if(/^http:\/\//i.test(s))s=s.replace(/^http:/i,'https:');if(!/^[a-z][a-z0-9+.-]*:/i.test(s)&&/^[\w-]+(?:\.[\w-]+)+(?::\d+)?(?:[/?#].*)?$/i.test(s))s='https://'+s;const u=new URL(s);if(!u.hostname.includes('.'))return '';if(u.protocol!=='https:'||u.username||u.password)return '';if(!(u.hostname==='track001.github.io'&&/^#brawn[0-9]{4}\/[a-z]+$/.test(u.hash)))u.hash='';for(const key of [...u.searchParams.keys()])if(/^utm_|^_gl$|^_ga$|^fbclid$|^gclid$/i.test(key))u.searchParams.delete(key);return u.href.replace(/\/$/,'');}catch{return ''}}
export function fromRow(r){return {...emptyEvent(),...r.details,id:r.id,title:r.title,venue:r.venue,location:r.location,date:r.event_date||'',url:r.source_url,registration:r.registration_url,archived:r.archived,updated_at:r.updated_at}}
export function toRow(e){const {title,venue,location,date,url,registration,archived,id,updated_at,...details}=e;return {title:title.trim(),venue:venue.trim(),location:location.trim(),event_date:date||null,source_url:cleanUrl(url),registration_url:cleanUrl(registration),archived:!!archived,details:{...details,waiver:cleanUrl(details.waiver),results:cleanUrl(details.results),photos:cleanUrl(details.photos)}}}
const normal=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function duplicate(e,rows){return rows.find(r=>r.id!==e.id&&((cleanUrl(e.registration)&&cleanUrl(e.registration)===cleanUrl(r.registration))||(e.date&&e.date===r.date&&((cleanUrl(e.url)&&cleanUrl(e.url)===cleanUrl(r.url))||(normal(e.title)&&normal(e.title)===normal(r.title)&&(!normal(e.venue)||!normal(r.venue)||normal(e.venue)===normal(r.venue)))))))}
export function autofill(raw,base=emptyEvent()){
 const s=raw.trim(); if(!s)return base;
 if(/gritstone|climbingcollective\.co\/greeley-events|approach\.app\/event\/3827/i.test(s))return {...base,...Object.fromEntries(Object.entries(GRITSTONE).filter(([k,v])=>v&&typeof v==='string'&&!base[k]))};
 const out={...base}, lines=s.split(/\n/).map(x=>x.trim()).filter(Boolean);
 for(const l of lines){const u=l.match(/https?:\/\/[^\s<>]+|(?:www\.)?[\w-]+(?:\.[\w-]+)+\/(?:[^\s<>]*)/i)?.[0]||(!/\s/.test(l)&&cleanUrl(l)?l:'');if(u){const k=/waiver/i.test(l)?'waiver':/registration|register|booking|ticket/i.test(l)?'registration':'url';if(!out[k])out[k]=cleanUrl(u);continue}
 const kv=l.match(/^(title|event|gym|venue|location|address|date|schedule|price|pricing|early bird|deadline|notes|results|photos|finals)\s*:\s*(.+)/i);if(kv){let key=({event:'title',gym:'venue',price:'pricing','early bird':'earlyBird'})[kv[1].toLowerCase()]||kv[1].toLowerCase();if(!out[key])out[key]=kv[2]}}
 if(!out.title&&lines[0]&&!cleanUrl(lines[0])&&lines[0].length<120)out.title=lines[0];
 if(!/^\d{4}-\d{2}-\d{2}$/.test(out.date)){const m=s.match(/\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}(?:st|nd|rd|th)?,?\s+20\d{2}\b/i);const iso=s.match(/\b20\d{2}-\d{2}-\d{2}\b/);const d=m?new Date(m[0].replace(/(\d)(st|nd|rd|th)/,'$1')):null;out.date=iso?.[0]||(d&&!isNaN(d)?d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'):'')}
 if(!out.details&&lines.some(l=>!cleanUrl(l)))out.details=s.slice(0,6000);return out;
}
export const localToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export function competitionDateText(start,end=''){const label=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')&&Number.isFinite(Date.parse(d))?new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z')):'';return label(start)?label(start)+(end&&end!==start&&label(end)?' to '+label(end):''):'Date TBD'}
export function competitionCountdown(start,end='',today=localToday()){if(!/^\d{4}-\d{2}-\d{2}$/.test(start||''))return 'Date not confirmed';const days=Math.round((Date.parse(start)-Date.parse(today))/86400000);if(!Number.isFinite(days))return 'Date not confirmed';return days>0?days+' '+(days===1?'day':'days')+' until start':days===0?'Starts today':end&&end>=today?'In progress':'Past event'}


export function mergeCompetitionRows(shared, reviewed){
 const norm=v=>String(v||'').toLowerCase().replace(/\b20\d{2}\b/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 const matches=(a,b)=>{
  if(cleanUrl(a.registration)&&cleanUrl(a.registration)===cleanUrl(b.registration))return true;
  if(!a.date||a.date!==b.date)return false;
  const at=norm(a.title),bt=norm(b.title);
  return !!at&&!!bt&&(at===bt||((at.length>=5&&(' '+bt+' ').includes(' '+at+' '))||(bt.length>=5&&(' '+at+' ').includes(' '+bt+' '))))&&(!a.venue||!b.venue||norm(a.venue)===norm(b.venue));
 };
 const out=shared.map(e=>({...e,shared:e,reviewed:null}));
 for(const p of reviewed){
  const hit=out.find(e=>!e.reviewed&&matches(e,p));
  if(hit){hit.reviewed=p;hit.title=p.title||hit.title;hit.date=hit.date||p.date;hit.endDate=hit.endDate||p.endDate;hit.venue=hit.venue||p.venue;hit.location=hit.location||p.location}
  else {const same=out.find(e=>e.reviewed&&matches(e,p));if(same)same.otherReviewed=[...(same.otherReviewed||[]),p];else out.push({...p,id:'reviewed:'+p.id,shared:null,reviewed:p});}
 }
 return out;
}
