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
 ['Passport',/\bpassport\b/i,'passport travel identity number issuance issue issued expiration expiry expiration date'],
 ['Driver’s license',/\b(?:driver.s licen[cs]e|driver licen[cs]e|drivers licen[cs]e)\b/i,'driver drivers license dl identification number issued issuance expiration expiry date'],
 ['Global Entry',/\b(?:global entry|trusted traveler program|passid)\b/i,'global entry trusted traveler passid ktn known traveler issued expiration expiry date'],
 ['TSA PreCheck',/\b(?:tsa precheck|tsa pre.check|known traveler number|ktn)\b/i,'tsa precheck known traveler number ktn issued expiration expiry date'],
 ['National / Emerald Club',/\b(?:national car|emerald club)\b/i,'national emerald club car rental account number login'],
 ['Concur',/\bconcur\b/i,'concur travel booking login']
];
const clean=x=>String(x||'').normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
export function parseTravelText(text){
 const lines=String(text||'').replace(/\r\n?/g,'\n').slice(0,500000).split(/\n|\f/).map(l=>l.trim()).filter(Boolean);
 const blocks=[];let block={title:'Travel information',aliases:'travel information',lines:[]};
 const flush=()=>{if(block.lines.length)blocks.push(block)};
 for(const line of lines){
  const hit=CATEGORIES.find(c=>c[1].test(line));
  const isHeading=!!hit&&line.length<=110&&!/https?:\/\/|@|\d{4,}|:\s*\S|\b(?:issued|expires|expiration date|date of birth)\s*:/i.test(line);
  const labeledField=!!hit&&hit[0]!==block.title&&hit[1].exec(line)?.index<=12&&/:/.test(line)&&!/^https?:/i.test(line);
  if(isHeading||labeledField){flush();block={title:hit[0],aliases:hit[2],lines:[line]};}
  else if(block.lines.length>=35){flush();block={title:block.title,aliases:block.aliases,lines:[line]};}
  else block.lines.push(line);
 }
 flush();return blocks;
}
export function searchTravel(blocks,query){
 const terms=clean(query).split(/\s+/).filter(Boolean);
 if(!terms.length)return [];
 return blocks.filter(b=>{const v=clean([b.title,b.aliases,...b.lines].join(' '));return terms.every(term=>v.includes(term))}).slice(0,30);
}
export function searchReference(entries,query){const terms=clean(query).split(/\s+/).filter(Boolean);if(!terms.length)return [];return entries.filter(e=>{const v=clean(e.search);return terms.every(t=>v.includes(t))}).slice(0,12)}
