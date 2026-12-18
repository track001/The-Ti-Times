import {DINING_POOL,diningDate} from './diningPicks.js';

// Use official reservation/contact pages, not an intermediary that collects personal data.
const RESERVATIONS = {
  "MacKenzie's Chop House": ['https://www.mackenzieschophouse.com/', '7196353536', true],
  'The Rabbit Hole': ['https://www.rabbitholedinner.com/reservations/', '7192035072', true],
  'Marigold Bistro': ['https://marigoldbistrocos.com/', '7196300201', false],
  'La Baguette French Bistro': ['https://labaguettefrenchbistro.com/contact-us/', '7195990686', false],
  'Sushi Aiki': ['https://aikijapanesebbq.com/en-US', '7193753288', false],
  'Sushi O Sushi': ['https://www.sushiosushico.com/', '7195769830', false],
  'Guard & Grace': ['https://www.guardandgrace.com/denver', '3032938500', true],
  'The Kitchen American Bistro': ['https://www.thekitchen.com/location/the-kitchen-bistros-denver/', '3036233127', true],
  'Le French · DTC': ['https://www.lefrenchdenver.com/location/le-french/', '7207108963', true],
  'Bistro Vendôme': ['https://bistrovendome.com/', '3038253232', true],
  'Gyu-Kaku Japanese BBQ · Cherry Creek': ['https://www.gyu-kaku.com/cherrycreek/', '7208263214', true],
  'Sushi Den': ['https://www.sushiden.net/', '3037770826', false]
};
const ALIASES = {
  "MacKenzie's Chop House":["MacKenzie's Chop House","Mackenzies Chop House"],
  'The Rabbit Hole':['Rabbit Hole'],
  'Marigold Bistro':['Marigold Bistro'],
  'La Baguette French Bistro':['La Baguette French Bistro','La Baguette'],
  'Sushi Aiki':['Sushi Aiki','Aiki Japanese BBQ'],
  'Sushi O Sushi':['Sushi O Sushi'],
  'Guard & Grace':['Guard & Grace','Guard and Grace'],
  'The Kitchen American Bistro':['The Kitchen American Bistro','The Kitchen Bistro','The Kitchen'],
  'Le French · DTC':['Le French'],
  'Bistro Vendôme':['Bistro Vendôme','Bistro Vendome'],
  'Gyu-Kaku Japanese BBQ · Cherry Creek':['Gyu-Kaku','Gyu Kaku'],
  'Sushi Den':['Sushi Den']
};
const allowed = name=>DINING_POOL.some(p=>p.name===name);
export function reservationInfo(pick) {
  const row=allowed(pick?.name)&&RESERVATIONS[pick.name];
  return row?{url:row[0],phone:row[1],online:row[2]}:null;
}
export function restaurantQueries(pick) {
  return allowed(pick?.name)?(ALIASES[pick.name]||[pick.name]):[];
}
const normalize=value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim();
const contains=(haystack,needle)=>(' '+normalize(haystack)+' ').includes(' '+normalize(needle)+' ');

// Never return unrelated event text, attendees, notes, or private/surprise events.
export function matchingDiningEvent(pick,event,calendarName) {
  if(!restaurantQueries(pick).length||!event||['cancelled'].includes(event.status)||['private','confidential'].includes(event.visibility))return null;
  const fields=[event.summary,event.location,event.description];
  if(fields.some(v=>contains(v,'Kizaki')))return null;
  if(!restaurantQueries(pick).some(alias=>fields.some(v=>contains(v,alias))))return null;
  const start=event.start?.dateTime||event.start?.date;
  if(!start||!Number.isFinite(Date.parse(start)))return null;
  const explicit=String(event.summary||'').startsWith('Restaurant reservation: ')&&restaurantQueries(pick).some(a=>contains(event.summary,a));
  return {key:(event.iCalUID||event.id||pick.name)+'|'+start,start,calendarName,explicit};
}
export function mergeDiningMatches(matches) {
  const seen=new Set();
  return matches.filter(m=>m&&!seen.has(m.key)&&seen.add(m.key)).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start));
}
export function diningSearchWindow(now=new Date()) {
  return {timeMin:now.toISOString(),timeMax:new Date(now.getTime()+90*86400000).toISOString()};
}
export function diningEventLabel(start) {
  if(/^\d{4}-\d{2}-\d{2}$/.test(start))return new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(start+'T12:00:00Z'))+' · all day';
  return new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Denver'}).format(new Date(start));
}
export function reservationCalendarURL(pick,{date,time,duration,party,confirmed},now=new Date()) {
  if(!confirmed||!allowed(pick?.name)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||date<diningDate(now))return '';
  const minutes=Number(duration),guests=Number(party);
  if(![60,90,120,150,180].includes(minutes)||!Number.isInteger(guests)||guests<1||guests>20)return '';
  const start=new Date(date+'T'+time+':00Z');
  if(!Number.isFinite(start.valueOf())||start.toISOString().slice(0,10)!==date)return '';
  const wall=d=>d.toISOString().slice(0,19).replace(/[-:]/g,'');
  const end=new Date(start.valueOf()+minutes*60000);
  const params=new URLSearchParams({action:'TEMPLATE',text:'Restaurant reservation: '+pick.name,dates:wall(start)+'/'+wall(end),ctz:'America/Denver',location:pick.address,details:'Reservation recorded by the person who booked. Party of '+guests+'.\nRestaurant website: '+reservationInfo(pick).url+'\nVerify any changes directly with the restaurant.'});
  return 'https://calendar.google.com/calendar/render?'+params;
}
