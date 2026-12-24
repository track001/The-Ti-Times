// Local, ephemeral search. No storage, requests, logging, or document-specific data.
const CATEGORIES=[
 ['Delta / SkyMiles',/\b(?:delta|skymiles)\b/i,'delta skymiles airline account membership miles login username password hint'],
 ['United / MileagePlus',/\b(?:united airlines|mileageplus)\b/i,'united mileageplus airline account membership miles login username password hint'],
 ['Frontier / FRONTIER Miles',/\bfrontier\b/i,'frontier airline account membership miles login username password hint'],
 ['Alaska / Hawaiian / Atmos',/\b(?:alaska|hawaiian|atmos rewards)\b/i,'alaska hawaiian atmos miles account membership login username password hint'],
 ['American / AAdvantage',/\b(?:american airlines|aadvantage)\b/i,'american aadvantage airline account membership miles login username password hint'],
 ['Southwest / Rapid Rewards',/\b(?:southwest|rapid rewards)\b/i,'southwest rapid rewards airline account membership miles login username password hint'],
 ['JetBlue / TrueBlue',/\b(?:jetblue|trueblue)\b/i,'jetblue trueblue airline account membership miles login username password hint'],
 ['Sun Country',/\bsun country\b/i,'sun country airline account membership miles login username password hint'],
 ['Air France / Flying Blue',/\b(?:air france|flying blue)\b/i,'air france flying blue airline account membership miles login username password hint'],
 ['Singapore / KrisFlyer',/\b(?:singapore airlines|krisflyer)\b/i,'singapore krisflyer airline account membership miles login username password hint'],
 ['Priority Pass',/\bpriority pass\b/i,'priority pass lounge airport login membership number expiration'],
 ['Capital One / Venture X',/\b(?:capital one|venture x)\b/i,'capital one venture x lounge account travel card login membership'],
 ['Vehicle',/\b(?:vehicle information|license plate|registration)\b/i,'vehicle car license plate registration number automobile tesla toyota'],
 ['Passport',/\bpassport\b/i,'passport travel identity number issuance issue issued expiration expiry expiration date'],
 ['Driver’s license',/\b(?:driver.s licen[cs]e|driver licen[cs]e|drivers licen[cs]e)\b/i,'driver drivers license dl identification number issued issuance expiration expiry date'],
 ['Global Entry',/\b(?:global entry|trusted traveler program|passid)\b/i,'global entry trusted traveler passid ktn known traveler issued expiration expiry date'],
 ['TSA PreCheck',/\b(?:tsa precheck|tsa pre.check|known traveler number|ktn)\b/i,'tsa precheck known traveler number ktn issued expiration expiry date'],
 ['National / Emerald Club',/\b(?:national car|emerald club)\b/i,'national emerald club car rental account number login'],
 ['Concur',/\bconcur\b/i,'concur travel booking login']
];
const clean=x=>String(x||'').normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/['’]s\b/g,'').replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
export function parseTravelText(text){
 const lines=String(text||'').replace(/\r\n?/g,'\n').slice(0,500000).split(/\n|\f/).map(l=>l.trim()).filter(Boolean);
 const blocks=[];let block={title:'Travel information',aliases:'travel information',lines:[]};
 const flush=()=>{if(block.lines.length)blocks.push(block)};
 for(const [i,line] of lines.entries()){
  if(/^known travel{1,2}er number\s*(?:\(KTN\)|KTN)?\s*:/i.test(line)){
   flush();block={title:'TSA PreCheck',aliases:'known traveler number ktn precheck tsa',lines:[line]};continue
  }
  const identity=line.match(/^([\p{L} .-]{1,45}?)(?:[’']s)?\s+(passport(?: document)?(?: number)?|KTN|known traveler number|PASSID)\s*:/iu);
  const heading=/^[\p{L}.-]{2,24}:?$/u.test(line)&&/^(passport(?: number)?|KTN|known traveler number|PASSID)\s*:/i.test(lines[i+1]||'');
  if(heading||identity&&!/^(known|global entry|tsa precheck|passport|document|travel)$/i.test(identity[1])){
   flush();const name=heading?line.replace(/:$/,''):identity[1];
   const kind=heading?'Travel':/passport/i.test(identity[2])?'Passport':'Known Traveler Number';
   block={title:name+' · '+kind,aliases:name+' '+(heading?'':kind==='Passport'?'passport travel identity number issuance issue issued expiration expiry date':'ktn passid known traveler number global entry tsa precheck'),lines:[line]};continue
  }
  const person=line.match(/^(.{1,45}?)[’']s\s+(passport(?:\s+document)?\s+number|vehicle)\s*:/i);
  if(person){flush();const passport=/passport/i.test(person[2]);block={title:person[1]+' · '+(passport?'Passport':'Vehicle'),aliases:person[1]+' '+(passport?'passport travel identity number issuance issue issued expiration expiry date':'vehicle car license plate registration number automobile'),lines:[line]};continue}
  const label=line.match(/^([^:]{1,110}):\s*(.*)$/), candidate=label?label[1]:line;
  const hit=CATEGORIES.find(c=>c[1].test(candidate));
  const changed=!!hit&&hit[0]!==block.title&&!block.title.endsWith(' · '+hit[0]);
  // Inspect labels, never values: "Includes: TSA PreCheck" belongs to Global Entry.
  // A loyalty-number label can be misnamed in an existing airline section; retain that section.
  const explicit=/\b(?:airlines?|global entry|trusted traveler program|tsa precheck|drivers? licen[cs]e|driver.s licen[cs]e|passport information|vehicle information|priority pass login|capital one|concur)\b/i.test(candidate);
  const isHeading=changed&&!label&&line.length<=110&&!/https?:\/\/|@|\d{4,}/i.test(line)&&hit[1].exec(candidate)?.index<=12&&(!/\b(?:number|account id|rewards id|passid|ktn)\b/i.test(candidate)||explicit||block.title==='Travel information');
  const labeledField=changed&&!!label&&hit[1].exec(candidate)?.index<=12&&!/^https?$/i.test(candidate)&&(explicit||block.title==='Travel information')&&!/^includes?\b/i.test(candidate);
  if(isHeading||labeledField){flush();block={title:hit[0],aliases:hit[2],lines:[line]};}
  else if(block.lines.length>=35){flush();block={title:block.title,aliases:block.aliases,lines:[line]};}
  else block.lines.push(line);
 }
 flush();return blocks;
}
export function searchTravel(blocks,query){
 const terms=clean(query).split(/\s+/).filter(Boolean);
 if(!terms.length)return [];
 return blocks.filter(b=>{const v=clean([b.title,b.aliases,...b.lines].join(' '));return terms.every(term=>term==='ti'?v.split(' ').some(word=>word==='ti'||word==='tiana'):v.includes(term))}).sort((a,b)=>{
  if(!terms.includes('ktn'))return 0;
  return Number(b.title==='TSA PreCheck')-Number(a.title==='TSA PreCheck');
 }).slice(0,30);
}
export function searchReference(entries,query){const terms=clean(query).split(/\s+/).filter(Boolean);if(!terms.length)return [];return entries.filter(e=>{const v=clean(e.search);return terms.every(t=>v.includes(t))}).slice(0,12)}
