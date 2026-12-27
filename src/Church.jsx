import React,{useEffect,useState} from 'react';
import {BookOpen, CalendarDays, Church as ChurchIcon, NotebookPen, Play, Radio} from 'lucide-react';
import SermonNotebook,{useSermonArchive} from './SermonNotebook.jsx';
import SermonPlayer from './SermonPlayer.jsx';
import {churchSchedule,latestSermons,isThisWeek,notesURL,episodeURL,youtubeURL,passageURL,sermonDate,sermonMedia,SOURCES} from './churchLogic.js';
import {displayTitle} from './editorialTypography.js';
import './church.css';
import BibleButtonLog from './BibleButtonLog.jsx';

const JOURNEY_LOGO='https://journeycolorado.com/wp-content/uploads/2018/08/Journey-Church-HORIZONTAL.png';
const YOUTUBE_LOGO='https://upload.wikimedia.org/wikipedia/commons/0/09/YouTube_full-color_icon_%282017%29.svg';
function JourneyLogo(){return <img className="church-journey-logo" src={JOURNEY_LOGO} alt="Journey Church logo" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true}}/>}
function YouTubeLogo(){return <img className="church-youtube-logo" src={YOUTUBE_LOGO} alt="" aria-hidden="true" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true}}/>}
function ChurchLink({href,children,icon:Icon,primary=false}){
 return href?<a className={'church-link'+(primary?' church-link-primary':'')} href={href} target="_blank" rel="noopener noreferrer">{Icon&&<Icon size={17} aria-hidden="true"/>}{children}</a>:null;
}
function Sermon({sermon,featured=false,choose,now}){
 const video=youtubeURL(sermon.videoId),media=sermonMedia(sermon,now);
 return <article className={'church-sermon'+(featured?' church-featured':'')}>
   <p className="church-date">{sermonDate(sermon.date)}{sermon.speaker?' · '+displayTitle(sermon.speaker):''}</p>
   <h3>{displayTitle(sermon.noteTitle||sermon.title)}</h3>
   {sermon.noteTitle&&sermon.noteTitle!==sermon.title&&<p className="church-series">{displayTitle(sermon.title)}</p>}
   {Array.isArray(sermon.scriptures)&&sermon.scriptures.length>0&&<div className="church-scripture"><h4>Scripture from the notes</h4><div className="church-actions">{sermon.scriptures.map(s=><ChurchLink key={s.code} href={passageURL(s.code)} icon={BookOpen}>{s.reference} · NIV</ChurchLink>)}</div></div>}
   <div className="church-actions">
     {choose&&<button className="church-note-button church-link-primary" type="button" onClick={()=>choose(sermon.id,Boolean(media))}>{media?<Play size={17} aria-hidden="true"/>:<NotebookPen size={17} aria-hidden="true"/>}{media?"Watch & take notes":"Take notes"}</button>}
     <ChurchLink href={notesURL(sermon.id)} icon={NotebookPen}>Open sermon notes</ChurchLink>
     {video?<ChurchLink href={video} icon={YouTubeLogo}>Watch sermon on YouTube</ChurchLink>:<ChurchLink href={episodeURL(sermon.id)} icon={Play}>Watch on Church Center</ChurchLink>}
   </div>
   {!video&&!media&&featured&&<p className="church-muted">A matching YouTube recording has not been verified yet. <a href={SOURCES.youtube} target="_blank" rel="noopener noreferrer">Journey on YouTube</a></p>}
 </article>;
}
export default function Church(){
 const [now,setNow]=useState(()=>new Date()),[data,setData]=useState(null),[failed,setFailed]=useState(false),[selected,setSelected]=useState(null),[playerIntent,setPlayerIntent]=useState({id:null,count:0});
 const {saved,refresh}=useSermonArchive();
 useEffect(()=>{const refresh=()=>setNow(new Date());const t=setInterval(refresh,30000);window.addEventListener('focus',refresh);return()=>{clearInterval(t);window.removeEventListener('focus',refresh)}},[]);
 useEffect(()=>{const controller=new AbortController();fetch(import.meta.env.BASE_URL+'data/church.json',{signal:controller.signal,cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Unavailable');return r.json()}).then(setData).catch(e=>{if(e.name!=='AbortError')setFailed(true)});return()=>controller.abort()},[]);
 const schedule=churchSchedule(now,data?.serviceNotices),sermons=latestSermons(data?.sermons,now),latest=sermons[0],current=latest&&isThisWeek(latest.date,now);
 const all=[...sermons,...saved.filter(s=>!sermons.some(e=>e.id===s.id))].sort((a,b)=>b.date.localeCompare(a.date)||Number(b.id)-Number(a.id));
 const chosen=all.find(s=>s.id===selected)||latest||all[0];
 function choose(id,watch=false){setSelected(id);if(watch)setPlayerIntent(p=>({id,count:p.count+1}));requestAnimationFrame(()=>document.getElementById("church-notes-editor")?.scrollIntoView({block:"start",behavior:"instant"}))}
 return <section className="church-page" aria-label="Church">
   <header className="church-header"><ChurchIcon size={25} aria-hidden="true"/><div><h2>Church</h2><p>Journey Church Colorado · Scripture, worship, and weekly messages</p></div><a href="https://journeycolorado.com/" className="church-brand" target="_blank" rel="noopener noreferrer" aria-label="Official Journey Church website"><JourneyLogo/></a></header>
   {schedule.notice&&<aside className="church-service-notice" aria-label="Service schedule change"><h3><Radio size={20} aria-hidden="true"/> Online-only service · {sermonDate(schedule.notice.date)}</h3><p>No in-person services at Journey on this date{schedule.onlineOnly?' (today)':''}. Watch online at {schedule.notice.times.map(t=>t.label).join(', ')} Mountain time.</p>{/^\d{4}-\d{2}-\d{2}$/.test(schedule.notice.resume||'')&&<p>In-person services resume {sermonDate(schedule.notice.resume)}.</p>}<div className="church-actions"><ChurchLink href={SOURCES.live} icon={Play} primary>Watch online</ChurchLink><ChurchLink href={schedule.notice.source} icon={CalendarDays}>Official announcement</ChurchLink></div></aside>}
   <div className="church-grid">
     <article className="church-panel church-service"><h3><Radio size={19} aria-hidden="true"/> Church online</h3>
       <p>{schedule.onlineOnly?'Online only today':schedule.special?'Christmas Eve services':'Sunday services'} · Mountain time</p>
       <div className="church-hours" aria-label="Scheduled service times">{schedule.times.map(t=><span key={t.minute} className={schedule.next?.minute===t.minute?'church-next':''}>{t.label}</span>)}</div>
       {schedule.next&&<p className="church-muted">Next scheduled start today: {schedule.next.label}.</p>}
       {(schedule.sunday||schedule.special)&&!schedule.next&&<p className="church-muted">All scheduled start times have passed. Check the live venue for availability.</p>}
       <div className="church-actions">{latest&&sermonMedia(latest,now)?.mode==="live"&&<button className="church-note-button church-link-primary" type="button" onClick={()=>choose(latest.id,true)}><Play size={17} aria-hidden="true"/> Watch live in Ti Times</button>}<ChurchLink href={SOURCES.live} icon={Play}>Watch live</ChurchLink><ChurchLink href={schedule.source} icon={CalendarDays}>Official schedule</ChurchLink><ChurchLink href={SOURCES.youtube} icon={YouTubeLogo}>Journey on YouTube</ChurchLink></div>
       {schedule.showChristmas&&<p className="church-muted">Christmas Eve online: Dec 24 at 11:00 AM, 1:00 PM, 3:00 PM, and 5:00 PM. <a href={SOURCES.christmas} target="_blank" rel="noopener noreferrer">Christmas schedule</a></p>}
     </article>
     <article className="church-panel"><h3><BookOpen size={19} aria-hidden="true"/> YouVersion Bible</h3><p>Read the NIV, explore devotional plans, or continue your reading in the Bible app.</p><div className="church-actions"><ChurchLink href={SOURCES.bible} icon={BookOpen} primary>Open NIV Bible</ChurchLink><ChurchLink href={SOURCES.plans}>Reading plans</ChurchLink></div><p className="church-muted">Your YouVersion account and reading history remain in YouVersion.</p></article>
   </div>
   <BibleButtonLog/>
   <section className="church-panel"><h3>{current?'This week’s message':'Latest published message'}</h3>
    {latest?<><Sermon sermon={latest} featured choose={choose} now={now}/>{!current&&<p className="church-muted">This is the most recent message collected, not necessarily this week’s service.</p>}</>:<p role="status">{failed?'Sermon feed unavailable. Open Journey’s archive for the latest notes.':data?'No published sermon has been collected yet.':'Loading weekly message…'}</p>}
    <p className="church-muted">Take notes directly below. The original worksheet is available when you want to check its full wording.</p>
    <div className="church-actions"><ChurchLink href={SOURCES.archive}>Message and notes archive</ChurchLink><ChurchLink href={SOURCES.messages}>Journey messages</ChurchLink></div>
   </section>
   {chosen&&<section className="church-panel church-notes-panel" id="church-notes-editor" aria-label="Sermon note editor"><label className="church-field">Choose a sermon<select aria-label="Choose a sermon" value={chosen.id} onChange={e=>setSelected(e.target.value)}>{all.map(s=><option key={s.id} value={s.id}>{sermonDate(s.date)} · {displayTitle(s.noteTitle||s.title)}{saved.some(n=>n.id===s.id)?" (saved notes)":""}</option>)}</select></label><SermonPlayer key={"player-"+chosen.id} sermon={chosen} now={now} openRequest={playerIntent.id===chosen.id?playerIntent.count:0}/><SermonNotebook key={chosen.id} sermon={chosen} onSaved={refresh}/></section>}
   {sermons.length>1&&<section className="church-panel"><h3>Previous messages</h3><div className="church-archive">{sermons.slice(1,7).map(s=><Sermon key={s.id} sermon={s} choose={choose} now={now}/>)}</div></section>}
 </section>;
}
