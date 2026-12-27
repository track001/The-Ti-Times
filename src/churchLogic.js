export const CHURCH_TIME_ZONE='America/Denver';
export const SOURCES=Object.freeze({
  archive:'https://journeycolorado.churchcenter.com/channels/27740',
  live:'https://live.journeycolorado.com/',
  schedule:'https://journeycolorado.com/locations/',
  messages:'https://journeycolorado.com/messages/',
  youtube:'https://www.youtube.com/@JourneyColorado',
  bible:'https://www.bible.com/bible/111/JHN.1.NIV',
  plans:'https://www.bible.com/reading-plans',
  christmas:'https://journeycolorado.com/christmas/'
});
const formatter=new Intl.DateTimeFormat('en-US',{timeZone:CHURCH_TIME_ZONE,year:'numeric',month:'2-digit',day:'2-digit',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function mountainTime(now=new Date()){
  const p=Object.fromEntries(formatter.formatToParts(now).map(({type,value})=>[type,value]));
  return {date:`${p.year}-${p.month}-${p.day}`,sunday:p.weekday==='Sun',minute:Number(p.hour)*60+Number(p.minute)};
}
export function isChurchSunday(now=new Date()){return mountainTime(now).sunday}
const normal=[{label:'8:00 AM',minute:480},{label:'9:30 AM',minute:570},{label:'11:15 AM',minute:675}];
const christmas=[{label:'11:00 AM',minute:660},{label:'1:00 PM',minute:780},{label:'3:00 PM',minute:900},{label:'5:00 PM',minute:1020}];
// Confirmed publisher notice retained as a fallback if the dynamic feed is unavailable.
const confirmedNotice={"date":"2026-12-27","mode":"online-only","times":[{"label":"8:00 AM","minute":480},{"label":"9:30 AM","minute":570},{"label":"11:15 AM","minute":675}],"resume":"2027-01-03","source":"https://journeycolorado.com/locations/","verifiedOn":"2026-12-26"};
export function nextServiceNotice(items,now=new Date()){
 const today=mountainTime(now).date;
 const notices=new Map([[confirmedNotice.date,confirmedNotice]]);
 for(const item of Array.isArray(items)?items:[]){
  if(item?.mode!=='online-only'||!/^\d{4}-\d{2}-\d{2}$/.test(item.date)||item.source!==SOURCES.schedule||!Array.isArray(item.times)||!item.times.length||!item.times.every(t=>Number.isInteger(t.minute)&&t.minute>=0&&t.minute<1440&&typeof t.label==='string'))continue;
  notices.set(item.date,item);
 }
 return [...notices.values()].filter(item=>item.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0]||null;
}
export function churchSchedule(now=new Date(),notices=[]){
  const {sunday,date,minute}=mountainTime(now),special=date==='2026-12-24';
  const notice=nextServiceNotice(notices,now);const onlineOnly=notice?.date===date;
  const times=onlineOnly?notice.times:special?christmas:normal;
  return {sunday,special,onlineOnly,notice,times,source:special?SOURCES.christmas:SOURCES.schedule,next:sunday||special?times.find(t=>t.minute>=minute)||null:null,showChristmas:date>='2026-12-20'&&date<'2026-12-24'};
}
export function sermonDate(date){return new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'))}
export function latestSermons(items,now=new Date()){
  const {date}=mountainTime(now);
  return (Array.isArray(items)?items:[]).filter(e=>e&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&e.date<=date&&/^\d+$/.test(e.id)&&typeof e.title==='string').sort((a,b)=>b.date.localeCompare(a.date)||Number(b.id)-Number(a.id));
}
export function isThisWeek(date,now=new Date()){
  const today=mountainTime(now).date;
  const elapsed=(Date.parse(today)-Date.parse(date))/86400000;
  return elapsed>=0&&elapsed<7;
}
export const notesURL=id=>`https://journeycolorado.churchcenter.com/episodes/${id}/notes?return_to_episode=true`;
export const episodeURL=id=>`https://journeycolorado.churchcenter.com/episodes/${id}`;
export const youtubeURL=id=>/^[\w-]{11}$/.test(id||'')?`https://www.youtube.com/watch?v=${id}`:null;
export const passageURL=code=>/^[1-3]?[A-Z]{2,3}\.\d{1,3}(?:\.\d{1,3}(?:-\d{1,3})?)?$/.test(code||'')?`https://www.bible.com/bible/111/${code}.NIV`:null;

// Only IDs from verified publisher embeds enter the frame. Never accept arbitrary feed URLs.
export const YOUTUBE_SERMON_PLAYLIST='PLMX0k6phwK88RJFA912QEa7SUpymUMz1U';
export const youtubeEmbedURL=id=>youtubeURL(id)?`https://www.youtube-nocookie.com/embed/${id}?autoplay=0&playsinline=1&rel=0`:null;
export const resiEmbedURL=id=>/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(id||'')?`https://control.resi.io/webplayer/video.html?id=${id}&autoplay=0&playsinline=1`:null;
export const playlistEmbedURL=`https://www.youtube-nocookie.com/embed/videoseries?list=${YOUTUBE_SERMON_PLAYLIST}&autoplay=0&playsinline=1`;
export const playlistURL=`https://www.youtube.com/playlist?list=${YOUTUBE_SERMON_PLAYLIST}`;
export function sermonMedia(sermon,now=new Date()){
 const recording=youtubeEmbedURL(sermon?.videoId);
 if(recording)return {mode:'recording',src:recording,link:youtubeURL(sermon.videoId),label:'Sermon recording'};
 // A livestream player can be reused by its publisher. Do not attach later services to an old notebook.
 const live=sermon?.date===mountainTime(now).date&&resiEmbedURL(sermon.livePlayerId);
 if(live)return {mode:'live',src:live,link:/^\d+$/.test(sermon.liveEpisodeTimeId||'')?episodeURL(sermon.id)+'?episode_time_id='+sermon.liveEpisodeTimeId:SOURCES.live,label:'Journey livestream'};
 return null;
}
