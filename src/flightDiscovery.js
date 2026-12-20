import {AIRPORTS,airport,localInput,localDate,safeCalendarURL,cleanCode,validDate} from './flightTrackerLogic.js';
const airlineCodes=new Set('AA DL UA WN AS B6 F9 NK HA SY G4 AC WS AF KL LH LX OS BA VS IB TP AZ XZ U2 FR EI FI SK LO AY EK QR EY TK SQ NH JL BR CI KE OZ CX TG QF NZ AI 6E AM AV CM LA AD JJ'.split(' '));
const aliases={denver:'DEN','colorado springs':'COS',atlanta:'ATL','los angeles':'LAX','san francisco':'SFO',seattle:'SEA',chicago:'ORD',rome:'FCO',catania:'CTA',melbourne:'MEL',singapore:'SIN',london:'LHR',paris:'CDG',tokyo:'HND'};
const escapeReg=s=>s.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&');
const airportWords=Object.keys(aliases).sort((a,b)=>b.length-a.length).map(escapeReg).join('|');
const codeOf=s=>airport(s)?.code||aliases[s.toLowerCase()]||'';
function routeIn(text){
 const source=String(text||'').slice(0,1500);
 // Airport codes must really be known and separated by an explicit route marker.
 const codes='(?:'+Object.keys(AIRPORTS).join('|')+')';
 const re=new RegExp('\\b('+codes+')\\b(?:\\s*[,()]?\\s*(?:\\d{1,2}:\\d{2}(?:\\s*[AP]M)?|\\d{3,4})\\s*[,()]?)?\\s*(?:to|→|➝|➡|—|–|->|[-/])\\s*(?:(?:\\d{1,2}:\\d{2}(?:\\s*[AP]M)?|\\d{3,4})\\s+)?\\b('+codes+')\\b','g');
 for(const m of source.matchAll(re))if(m[1]!==m[2])return {from:m[1],to:m[2],index:m.index};
 const upper=source.toUpperCase();
 const mixed=new RegExp('\\b('+codes+'|'+airportWords+')\\s*(?:to|→|➝|➡|—|–|->|-)\\s*('+codes+'|'+airportWords+')\\b','i').exec(source);
 if(mixed){const a=codeOf(mixed[1]),b=codeOf(mixed[2]);if(a&&b&&a!==b)return {from:a,to:b,index:mixed.index}}
 // Do not infer an airport from a lone city or airport-like word.
 return null;
}
function flightNo(text){
 for(const m of String(text||'').toUpperCase().matchAll(/\b([A-Z0-9]{2})\s*([0-9]{1,4}[A-Z]?)\b/g)){if(airlineCodes.has(m[1]))return m[1]+m[2]}
 return '';
}
const timed=x=>typeof x==='string'&&/T\d{2}:\d{2}/.test(x)&&Number.isFinite(Date.parse(x));
const titleClock=(title,code)=>{const m=new RegExp('(?:^|\\s)([0-2]?\\d):?([0-5]\\d)\\s+(?:'+code+')\\b','i').exec(title);return m&&Number(m[1])<24?m[1].padStart(2,'0')+':'+m[2]:''};
export function parseTravelHint(row,kind){
 const title=String(row.summary||row.title||'').trim().slice(0,250);
 const location=String(row.location||'').slice(0,300);
 if(!title||row.status==='cancelled'||row.status==='completed')return null;
 const contextual=/\b(flight|fly|flying|airport|airline|airfare|ticket|departure|depart|arrival|arrive|layover|travel|trip|book)\b/i.test(title);
 const number=flightNo(title);
 let route=routeIn(title)||routeIn(location);
 // Descriptions/notes are read only if the title indicates travel; never display or save them.
 const notes=String(kind==='task'?row.notes:row.description||'').slice(0,1500);
 if(!route&&(contextual||number))route=routeIn(notes);
 if(!number&&!route)return null;
 if(!route&&!contextual&&!number)return null;
 // City-name routes in ordinary, non-travel events can be ambiguous.
 const effectiveNumber=number||(contextual||route?flightNo(notes):'');
 const from=route?.from||'',to=route?.to||'';
 let dep='',arr='',dateHint='',timeHint='';
 if(kind==='calendar'){
  const start=row.start?.dateTime,end=row.end?.dateTime;
  dateHint=row.start?.date|| (timed(start)&&from?localDate(start,from):'');
  if(from&&timed(start)){
   dep=localInput(start,from);
   const clock=titleClock(title,from);
   if(clock){dep=dep.slice(0,10)+'T'+clock;timeHint='Departure clock in event title; confirm against ticket.'}
  }
  if(to&&timed(start)&&timed(end)&&Date.parse(end)>Date.parse(start)&&Date.parse(end)-Date.parse(start)<=86400000){
   arr=localInput(end,to);
   const clock=titleClock(title,to);
   if(clock){arr=arr.slice(0,10)+'T'+clock;timeHint='Clocks in event title; verify dates, time zones, and ticket.'}
  }
 }else{
  // Google task due dates are reminders, not necessarily departure dates.
  const explicit=/\b(20\d{2}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?\b/.exec(title);
  if(explicit&&validDate(explicit[1])){dateHint=explicit[1];if(explicit[2]&&from)dep=dateHint+'T'+explicit[2]}
  if(row.due&&!dateHint)timeHint='Task due date '+String(row.due).slice(0,10)+' is a reminder, not a flight date.';
 }
 const calendarUrl=kind==='calendar'?safeCalendarURL(row.htmlLink):'';
 const label=[effectiveNumber||'Flight number unknown',from&&to?from+' to '+to:from||to||'Route unknown',dateHint].filter(Boolean).join(' · ');
 return {id:kind+':'+String(row.id||title),kind,source:String(row.source||kind).slice(0,100),title,label,number:effectiveNumber,from,to,dep,arr,dateHint,timeHint,calendarUrl};
}
export function hintSaved(h,flights){
 return flights.some(f=>(!h.number||cleanCode(f.number)===h.number)&&(!h.from||f.from===h.from)&&(!h.to||f.to===h.to)&&((h.calendarUrl&&f.calendarUrl===h.calendarUrl)||((h.number||h.from&&h.to)&&h.dateHint&&localDate(f.departure,f.from)===h.dateHint)));
}
export function mergeHints(rows,flights){
 const seen=new Set();return rows.filter(h=>{if(!h||hintSaved(h,flights))return false;const key=[h.number,h.from,h.to,h.dep||h.dateHint||h.id].join('|');if(seen.has(key))return false;seen.add(key);return true}).slice(0,35)
}
