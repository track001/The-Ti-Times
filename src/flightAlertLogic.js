import {airport,localDate,validDate} from './flightTrackerLogic.js';
export function tripDates(trip){
 if(!trip)return null;
 const flights=[...(trip.flights||[])].sort((a,b)=>Date.parse(a.departure)-Date.parse(b.departure));
 const last=[...flights].sort((a,b)=>Date.parse(b.arrival)-Date.parse(a.arrival))[0];
 const firstFlight=flights.length?localDate(flights[0].departure,flights[0].from):'';
 const lastFlight=last?localDate(last.arrival,last.to):'';
 const start=[firstFlight,validDate(trip.startDate)].filter(Boolean).sort()[0];
 const end=[lastFlight,validDate(trip.endDate)].filter(Boolean).sort().at(-1);
 if(!start||!end)return null;
 const format=(s,showYear)=>s.slice(5,10).replace('-','/')+(showYear?'/'+s.slice(2,4):'')+' ('+new Intl.DateTimeFormat('en-US',{weekday:'short',timeZone:'UTC'}).format(new Date(s+'T00:00:00Z')).toUpperCase()+')';
 const days=Math.round((Date.parse(end)-Date.parse(start))/86400000)+1,cross=start.slice(0,4)!==end.slice(0,4);
 return {start,end,days:Math.max(1,days),label:format(start,cross)+' to '+format(end,cross)};
}
const key=s=>String(s||'').normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const aliases={KR:['South Korea','Korea, South','Republic of Korea','Korea (South)'],TR:['Türkiye','Turkey'],TW:['Taiwan'],HK:['Hong Kong','Hong Kong SAR','Hong Kong and Macau'],GB:['United Kingdom','United Kingdom of Great Britain and Northern Ireland'],AE:['United Arab Emirates']};
// Country-level public reference only; no private itinerary data. A fresh feed supersedes this dated snapshot.
const lastVerifiedAdvisories={
 IT:{level:2,levelText:'Level 2: Exercise increased caution',risk:'Terrorism risk. Stay aware of your surroundings and follow local guidance.',date:'September 10, 2026',url:'https://travel.state.gov/en/international-travel/travel-advisories/italy.html',verifiedOn:'December 17, 2026'}
};
const countryName=c=>new Intl.DisplayNames(['en'],{type:'region'}).of(c)||c;
const fresh=(source,now,minutes)=>source?.ok===true&&Array.isArray(source.rows)&&Number.isFinite(Date.parse(source.checkedAt))&&now-Date.parse(source.checkedAt)<=minutes*60000&&Date.parse(source.checkedAt)<=now+120000;
export const severityName={green:'Normal / no listed notice',yellow:'Review / unverified',red:'High-priority notice'};
export function tripAlerts(trip,data,now=Date.now()){
 const codes=[...new Set((trip?.flights||[]).flatMap(f=>[f.from,f.to]))],us=codes.filter(c=>airport(c)?.country==='US'),intl=codes.filter(c=>airport(c)?.country&&airport(c).country!=='US');
 const countries=[...new Set(intl.map(c=>airport(c).country))];
 const faaFresh=fresh(data?.faa,now,10)&&Number.isFinite(Date.parse(data?.faa?.publishedAt))&&now-Date.parse(data.faa.publishedAt)<=20*60000&&Date.parse(data.faa.publishedAt)<=now+120000;
 const stateFresh=fresh(data?.state,now,15);
 const faaRows=faaFresh?data.faa.rows.filter(r=>us.includes(r.airport)||us.includes(String(r.airport).replace(/^K(?=[A-Z]{3}$)/,''))||r.airport==='PANC'&&us.includes('ANC')||r.airport==='PHNL'&&us.includes('HNL')):[];
 const faa={
  title:'FAA airport & system notices',status:!us.length?'yellow':!faaFresh?'yellow':faaRows.some(r=>r.severity==='red')?'red':faaRows.length?'yellow':'green',
  headline:!us.length?'No U.S. airports to check':!faaFresh?'FAA status not verified':faaRows.length?faaRows.length+' matching current notice'+(faaRows.length===1?'':'s'):'No current notices listed',
  codes:us,rows:faaRows,checked:faaFresh?data.faa.publishedAt:null
 };
 const advisoryRows=countries.map(c=>{
  const names=[countryName(c),...(aliases[c]||[])].map(key);
  const matches=stateFresh?data.state.rows.filter(r=>names.includes(key(r.country))&&[1,2,3,4].includes(r.level)):[];
  // If the source lists more than one matching name, select the more restrictive advisory.
  const matched=matches.sort((a,b)=>b.level-a.level)[0];
  const fallback=!matched?lastVerifiedAdvisories[c]:null;
  return {country:countryName(c),...(matched||fallback),...(fallback?{snapshot:true}:{}),status:matched?(matched.level>=3?'red':matched.level===2?'yellow':'green'):'yellow'};
 });
 const advisory={title:'Destination & transit advisories',status:advisoryRows.some(r=>r.status==='red')?'red':!countries.length?'green':advisoryRows.some(r=>r.status==='yellow')?'yellow':'green',headline:!countries.length?'No international stops listed':advisoryRows.length===1&&advisoryRows[0].levelText?advisoryRows[0].country+' · '+advisoryRows[0].levelText+(advisoryRows[0].snapshot?' (last verified)':''):!stateFresh?(advisoryRows.some(r=>r.snapshot)?'Review last-verified advisory; live source unavailable':'Advisories not verified'):advisoryRows.some(r=>r.status==='red')?'High-priority country advisory':advisoryRows.some(r=>r.status==='yellow')?'Review destination precautions':'Normal precautions listed',rows:advisoryRows,checked:countries.length&&stateFresh?data.state.checkedAt:null};
 return {faa,advisory,intl,codes,hasFlights:codes.length>0};
}
