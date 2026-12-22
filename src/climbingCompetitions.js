// Reviewed public competition records are independent of the automatically rebuilt RSS edition.
export const FIELD_STATUS={confirmed:'Organizer confirmed',estimated:'Estimated',unknown:'Not verified'};
export const EVENT_STATUS={confirmed:'Organizer confirmed',reported:'Reported · needs verification',cancelled:'Cancelled',postponed:'Postponed'};
export function localCompetitionDay(now=new Date()){
 const fields=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(x=>[x.type,x.value]));
 return fields.year+'-'+fields.month+'-'+fields.day;
}
export function validDay(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const n=Date.parse(value+'T12:00:00Z');
 return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value;
}
export function safeCompetitionLink(value){
 try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:''}catch{return ''}
}
export function eventDateLabel(event){
 if(!validDay(event.date))return event.dateHint||'Date to be confirmed';
 const format=day=>new Date(day+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
 return event.endDate&&event.endDate!==event.date&&validDay(event.endDate)?format(event.date)+' to '+format(event.endDate):format(event.date);
}
export function upcomingCompetitions(data,today=localCompetitionDay()){
 if(!Array.isArray(data?.events))return [];
 const seen=new Set();
 return data.events.filter(event=>{
  if(!event||typeof event.id!=='string'||!event.id||typeof event.title!=='string'||!event.title.trim()||seen.has(event.id))return false;
  seen.add(event.id);
  return !validDay(event.date)||(validDay(event.endDate)?event.endDate:event.date)>=today;
 }).sort((a,b)=>(validDay(a.date)?a.date:'9999-12-31').localeCompare(validDay(b.date)?b.date:'9999-12-31')||a.title.localeCompare(b.title));
}
export function fieldStatus(field){
 return Object.hasOwn(FIELD_STATUS,field?.status)?field.status:'unknown';
}
export function fieldValue(field){
 return String(field?.value||'').trim()||'Not verified';
}
export function registrationLink(event){
 return safeCompetitionLink(event.registration?.url)||'';
}
export function competitionBookmark(event){
 const url=registrationLink(event)||safeCompetitionLink(event.sources?.[0]?.url);
 return {kind:'competition',category:'Competition Climbing',title:event.title,url,source:event.venue||event.location||'Competition desk',date:event.date||'',eventDate:eventDateLabel(event),location:event.location||'',eventStatus:EVENT_STATUS[event.status]||EVENT_STATUS.reported,fees:(event.fees||[]).map(f=>f.label+': '+fieldValue(f)+(fieldStatus(f)==='estimated'?' (estimate)':fieldStatus(f)==='unknown'?' (unverified)':'')).join(' · ')};
}
export function competitionResearchRequest(input=''){
 return 'Research this climbing competition for Cameron’s newspaper (The Solafliy Times, Competition Climbing). Use the review workflow in track001/The-Solafliy-Times/AGENTS.md. Verify date, gym, city, registration link, Open and Citizens prices, spectator price, check-in, qualifying rounds, finals, awards, grade divisions, and eligibility. Look for organizer and official registration details first. Distinguish confirmed details from sourced estimates and unknowns; flag conflicting announcements. Add or update the reviewed record in public/data/climbing-competitions.json, merge duplicates, run tests, and commit to the newspaper. Do not register, pay, or publish personal information.\n\nCompetition lead:\n'+(input.trim()||'See attached flyer/screenshot.');
}
