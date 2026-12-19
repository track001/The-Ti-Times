// Public reference material only. No personal identifiers, account balances, or itineraries.
export const CHECKED_ON='December 18, 2026';
export const AIRLINES=[
 {code:'DL',name:'Delta Air Lines',program:'SkyMiles',site:'https://www.delta.com/',bag:'https://www.delta.com/us/en/baggage/overview',rule:'One carry-on + personal item; checked standard bags typically up to 23 kg / 50 lb, 157 cm total. Domestic first/second standard bags $45/$55 each way at published rates. International ticket rules differ.'},
 {code:'AF',name:'Air France',program:'Flying Blue',site:'https://wwws.airfrance.us/',bag:'https://wwws.airfrance.us/information/bagages/bagage-cabine-soute',rule:'Economy: small bag plus 0–1 cabin bag depending on fare, combined 12 kg. Standard checked bag normally 23 kg when included. Verify operating carrier and e-ticket.'},
 {code:'AZ',name:'ITA Airways',program:'Volare / current partner program',site:'https://www.ita-airways.com/us/en',bag:'https://www.ita-airways.com/us/en/book-and-prepare/travel-information/baggage/carry-on-baggage',rule:'Light/Comfort/Flex: 8 kg cabin bag (55 × 40 × 23 cm) + accessory; Basic accessory only, Italy cabin bag from €25 or $35. Checked bags fare-specific.'},
 {code:'XZ',name:'Aeroitalia',program:'Airline account',site:'https://www.aeroitalia.com/',bag:'https://help.aeroitalia.com/en/article/196/baggage',rule:'40 × 30 × 20 cm underseat item included; overhead bag (55 × 40 × 20 cm, 10 kg) is an add-on depending on fare. Checked bag options 23 or 32 kg; prices vary.'},
 {code:'UA',name:'United Airlines',program:'MileagePlus',site:'https://www.united.com/',bag:'https://www.united.com/en/us/checked-bag-fee-calculator/any-flights',rule:'Use United’s route/fare calculator for included bags and fees. Basic Economy cabin-bag rules differ by route. Verify allowance for domestic connections too.'},
 {code:'SQ',name:'Singapore Airlines',program:'KrisFlyer',site:'https://www.singaporeair.com/',bag:'https://www.singaporeair.com/en_UK/us/flying-withus/fare-types/',rule:'Economy cabin bag 7 kg, total dimensions ≤115 cm. Non-US route economy Lite/Value 25 kg checked, Standard/Flexi 30 kg; US-route allowances use piece rules. Through-ticket rules may differ.'},
 {code:'AA',name:'American Airlines',program:'AAdvantage',site:'https://www.aa.com/',bag:'https://www.aa.com/i18n/travel-info/baggage/baggage.jsp'},
 {code:'AS',name:'Alaska / Hawaiian',program:'Atmos Rewards',site:'https://www.alaskaair.com/',bag:'https://www.alaskaair.com/content/travel-info/baggage'},
 {code:'HA',name:'Hawaiian Airlines',program:'Atmos Rewards',site:'https://www.hawaiianairlines.com/',bag:'https://www.hawaiianairlines.com/legal/list-of-all-fees'},
 {code:'WN',name:'Southwest Airlines',program:'Rapid Rewards',site:'https://www.southwest.com/',bag:'https://www.southwest.com/help/baggage'},
 {code:'F9',name:'Frontier Airlines',program:'FRONTIER Miles',site:'https://www.flyfrontier.com/',bag:'https://www.flyfrontier.com/travel/travel-info/bag-options/'},
 {code:'SY',name:'Sun Country Airlines',program:'Sun Country Rewards',site:'https://suncountry.com/',bag:'https://suncountry.com/bags-optional-services'},
 {code:'B6',name:'JetBlue',program:'TrueBlue',site:'https://www.jetblue.com/',bag:'https://www.jetblue.com/at-the-airport/baggage-information'},
 {code:'NK',name:'Spirit Airlines',program:'Free Spirit',site:'https://www.spirit.com/',bag:'https://www.spirit.com/'},
 {code:'AC',name:'Air Canada',program:'Aeroplan',site:'https://www.aircanada.com/'},
 {code:'BA',name:'British Airways',program:'The British Airways Club',site:'https://www.britishairways.com/'},
 {code:'LH',name:'Lufthansa',program:'Miles & More',site:'https://www.lufthansa.com/'},
 {code:'KL',name:'KLM',program:'Flying Blue',site:'https://www.klm.com/'},
 {code:'QR',name:'Qatar Airways',program:'Privilege Club',site:'https://www.qatarairways.com/'},
 {code:'EK',name:'Emirates',program:'Skywards',site:'https://www.emirates.com/'},
 {code:'CX',name:'Cathay Pacific',program:'Asia Miles',site:'https://www.cathaypacific.com/'},
 {code:'NH',name:'ANA',program:'ANA Mileage Club',site:'https://www.ana.co.jp/'},
 {code:'JL',name:'Japan Airlines',program:'JAL Mileage Bank',site:'https://www.jal.co.jp/'},
 {code:'QF',name:'Qantas',program:'Qantas Frequent Flyer',site:'https://www.qantas.com/'}
];
const pp='https://www.prioritypass.com/en-GB/lounges/';
export const LOUNGES={
 COS:[{name:'The Lounge Colorado Springs',where:'Main terminal',hours:'05:00–14:00',rating:'4.5/5',note:'Strong member rating; worth arriving a little early if time permits.',url:pp+'united-states-of-america/colorado-springs'}],
 ATL:[{name:'The Club ATL',where:'Concourse F, mezzanine',hours:'06:00–22:00',rating:'3.6/5 · 20,000+ reviews',note:'Mixed reviews, with crowding and entry queues common; food and showers can make it worthwhile with time. Max stay 2.5 hours, not overnight.',url:pp+'united-states-of-america/hartsfield-jackson-atlanta-international/atl10-the-club-atl',review:'https://boardingarea.com/review-the-club-at-atlanta-hartfield-jackson-intl-airport-atl-concourse-f/'}],
 FCO:[{name:'Prima Vista Lounge – Portus',where:'Terminal 3',hours:'05:45–22:45',rating:'4.3/5',note:'Well rated; check Schengen/non-Schengen access and your departure gate.',url:pp+'italy/leonardo-da-vinci-fiumicino'},{name:'Plaza Premium Lounge',where:'Terminal 3',hours:'05:00–22:30',rating:'4.2/5',note:'Good alternative for a long international departure wait; not overnight.',url:pp+'italy/leonardo-da-vinci-fiumicino'},{name:'Prima Vista Lounge',where:'Terminal 1',hours:'05:15–21:45',rating:'4.3/5',note:'Well rated for a departure from the appropriate terminal.',url:pp+'italy/leonardo-da-vinci-fiumicino'}],
 CTA:[{name:'VIP Lounge Angelo D’Arrigo',where:'Terminal A, floor 3, gates 5–6',hours:'05:00–23:00',rating:'3.1/5 · 5,000+ reviews',note:'Modest member rating; worth a quiet snack if included, less compelling if paying.',url:pp+'italy/catania-fontanarossa/cta-vip-lounge-angelo-darrigo'}],
 LAX:[{name:'Virgin Atlantic Clubhouse',where:'Tom Bradley International Terminal',hours:'08:00–22:30',rating:'4.4/5',note:'Additional fee applies with Priority Pass; check current access windows. May be impractical for a late-night departure.',url:pp+'united-states-of-america/los-angeles-international/lax23-virgin-atlantic-clubhouse-additional-fee-applies'}],
 MEL:[{name:'Aspire Lounge',where:'Terminal 2, opposite gate 8',hours:'07:00–23:59',rating:'4.1/5 · 2,000+ reviews',note:'Well rated, 3-hour entry window.',url:pp+'australia/melbourne/mel11l-the-house'},{name:'Marhaba Lounge',where:'Terminal 2',hours:'05:00–23:00',rating:'4.1/5',note:'Good alternative; check availability before leaving the gate area.',url:pp+'australia/melbourne'}],
 SIN:[{name:'SATS Premier Lounge',where:'Terminal 2',hours:'24 hours',rating:'4.1/5 · 12,000+ reviews',note:'Strong ratings, 3-hour maximum; verify departing terminal.',url:pp+'singapore/singapore-changi-airport/sin13-sats-premier-lounge'},{name:'SATS Premier Lounge',where:'Terminal 3',hours:'24 hours',rating:'4.0/5 · 10,000+ reviews',note:'Solid alternate, 3-hour maximum.',url:pp+'singapore/singapore-changi-airport/sin14-sats-premier-lounge'},{name:'Changi Lounge',where:'Jewel, landside',hours:'Check live listing',rating:'4.3/5 · 2,000+ reviews',note:'Well rated; remember landside security and immigration requirements.',url:pp+'singapore/singapore-changi-airport/sin21-changi-lounge'}],
 SFO:[{name:'The Club SFO',where:'Terminal 1',hours:'04:30–23:30',rating:'4.5/5',note:'Strong member score; worth visiting if the gate and security route permit.',url:pp+'united-states-of-america/san-francisco-international'}],
 DEN:[{name:'Capital One Lounge',where:'Concourse A, near A34, mezzanine',hours:'05:00–21:00',rating:'93% recommend · 13 reviews',note:'Reviewers love the food and grab-and-go selection; waitlists can be long. Departing or connecting same-day boarding pass required.',url:'https://www.capitalone.com/travel/airport-lounges/airports/?airportId=DEN',review:'https://loungereview.com/lounges/capital-one-lounge-den/'}]
};
export const RESOURCES=[
 ['TSA PreCheck','https://www.tsa.gov/precheck'],['Global Entry / PASSID','https://ttp.dhs.gov/'],['U.S. passport renewal','https://travel.state.gov/content/travel/en/passports.html'],['Colorado driver license','https://dmv.colorado.gov/'],['Priority Pass account','https://www.prioritypass.com/'],['Capital One account','https://www.capitalone.com/'],['Capital One lounge directory','https://www.capitalone.com/travel/airport-lounges/airports/'],['Concur travel','https://www.concursolutions.com/'],['National Emerald Club','https://www.nationalcar.com/']
];
// Accept only a canonical private Google Doc link. Drop query strings, anchors, and credentials.
export function privateDocURL(raw){
 try {const u=new URL(String(raw).trim());if(u.origin!=='https://docs.google.com'||u.username||u.password)return '';const m=u.pathname.match(/^\/document\/d\/([A-Za-z0-9_-]{10,150})(?:\/(?:edit|view|preview))?\/?$/);return m?'https://docs.google.com/document/d/'+m[1]+'/edit':''}catch{return ''}
}
export function tripAirports(trip){return [...new Set((trip?.flights||[]).flatMap(f=>[f.from,f.to]).filter(Boolean))]}
export function tripCarriers(trip){
 const found=new Set();for(const f of trip?.flights||[]){const c=String(f.number||'').slice(0,2).toUpperCase();if(c)found.add(c);if(c==='AF'){found.add('DL');found.add('AZ')}}
 return [...AIRLINES].sort((a,b)=>Number(found.has(b.code))-Number(found.has(a.code))).map(a=>({...a,priority:found.has(a.code)}))
}
export function connectionAdvice(prev,next){
 const gap=(Date.parse(next.departure)-Date.parse(prev.arrival))/60000;
 if(prev.to!==next.from||gap<0||gap>36*60||(prev.traveler||'')!==(next.traveler||''))return null;
 const overnight=gap>=8*60;
 return {airport:next.from,gap,level:gap<150?'Tight':overnight?'Extended connection':'Allow buffer',note:gap<150?'Prioritize the next gate, passport control, and any baggage recheck over the lounge.':overnight?'Check overnight airport access, hotel options, ticket protection, and when the carrier will accept bags. Lounges have limited hours and stay windows.':'Leave time for terminal changes, security, and any bag collection/recheck.'};
}
