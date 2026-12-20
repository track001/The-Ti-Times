import React,{useEffect,useState} from 'react';
import {BookOpen, CalendarDays, Church as ChurchIcon, NotebookPen, Play, Radio} from 'lucide-react';
import {churchSchedule,latestSermons,isThisWeek,notesURL,episodeURL,youtubeURL,passageURL,sermonDate,SOURCES} from './churchLogic.js';
import {displayTitle} from './editorialTypography.js';
import './church.css';

function ChurchLink({href,children,icon:Icon,primary=false}){
 return href?<a className={'church-link'+(primary?' church-link-primary':'')} href={href} target="_blank" rel="noopener noreferrer">{Icon&&<Icon size={17} aria-hidden="true"/>}{children}</a>:null;
}
function Sermon({sermon,featured=false}){
 const video=youtubeURL(sermon.videoId);
 return <article className={'church-sermon'+(featured?' church-featured':'')}>
   <p className="church-date">{sermonDate(sermon.date)}{sermon.speaker?' · '+displayTitle(sermon.speaker):''}</p>
   <h3>{displayTitle(sermon.noteTitle||sermon.title)}</h3>
   {sermon.noteTitle&&sermon.noteTitle!==sermon.title&&<p className="church-series">{displayTitle(sermon.title)}</p>}
   {Array.isArray(sermon.scriptures)&&sermon.scriptures.length>0&&<div className="church-scripture"><h4>Scripture from the notes</h4><div className="church-actions">{sermon.scriptures.map(s=><ChurchLink key={s.code} href={passageURL(s.code)} icon={BookOpen}>{s.reference} · NIV</ChurchLink>)}</div></div>}
   <div className="church-actions">
     <ChurchLink href={notesURL(sermon.id)} icon={NotebookPen} primary>Open sermon notes</ChurchLink>
     {video?<ChurchLink href={video} icon={Play}>Watch sermon on YouTube</ChurchLink>:<ChurchLink href={episodeURL(sermon.id)} icon={Play}>Watch on Church Center</ChurchLink>}
   </div>
   {!video&&featured&&<p className="church-muted">A matching YouTube recording has not been verified yet. <a href={SOURCES.youtube} target="_blank" rel="noopener noreferrer">Journey on YouTube</a></p>}
 </article>;
}
export default function Church(){
 const [now,setNow]=useState(()=>new Date()),[data,setData]=useState(null),[failed,setFailed]=useState(false);
 useEffect(()=>{const refresh=()=>setNow(new Date());const t=setInterval(refresh,30000);window.addEventListener('focus',refresh);return()=>{clearInterval(t);window.removeEventListener('focus',refresh)}},[]);
 useEffect(()=>{const controller=new AbortController();fetch(import.meta.env.BASE_URL+'data/church.json',{signal:controller.signal,cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Unavailable');return r.json()}).then(setData).catch(e=>{if(e.name!=='AbortError')setFailed(true)});return()=>controller.abort()},[]);
 const schedule=churchSchedule(now),sermons=latestSermons(data?.sermons,now),latest=sermons[0],current=latest&&isThisWeek(latest.date,now);
 return <section className="church-page" aria-label="Church">
   <header className="church-header"><ChurchIcon size={25} aria-hidden="true"/><div><h2>Church</h2><p>Journey Church Colorado · Scripture, worship, and weekly messages</p></div></header>
   <div className="church-grid">
     <article className="church-panel church-service"><h3><Radio size={19} aria-hidden="true"/> Church online</h3>
       <p>{schedule.special?'Christmas Eve services':'Sunday services'} · Mountain time</p>
       <div className="church-hours" aria-label="Scheduled service times">{schedule.times.map(t=><span key={t.minute} className={schedule.next?.minute===t.minute?'church-next':''}>{t.label}</span>)}</div>
       {schedule.next&&<p className="church-muted">Next scheduled start today: {schedule.next.label}.</p>}
       {(schedule.sunday||schedule.special)&&!schedule.next&&<p className="church-muted">All scheduled start times have passed. Check the live venue for availability.</p>}
       <div className="church-actions"><ChurchLink href={SOURCES.live} icon={Play} primary>Watch live</ChurchLink><ChurchLink href={schedule.source} icon={CalendarDays}>Official schedule</ChurchLink></div>
       {schedule.showChristmas&&<p className="church-muted">Christmas Eve online: Dec 24 at 11:00 AM, 1:00 PM, 3:00 PM, and 5:00 PM. <a href={SOURCES.christmas} target="_blank" rel="noopener noreferrer">Christmas schedule</a></p>}
     </article>
     <article className="church-panel"><h3><BookOpen size={19} aria-hidden="true"/> YouVersion Bible</h3><p>Read the NIV, explore devotional plans, or continue your reading in the Bible app.</p><div className="church-actions"><ChurchLink href={SOURCES.bible} icon={BookOpen} primary>Open NIV Bible</ChurchLink><ChurchLink href={SOURCES.plans}>Reading plans</ChurchLink></div><p className="church-muted">Your YouVersion account and reading history remain in YouVersion.</p></article>
   </div>
   <section className="church-panel"><h3>{current?'This week’s message':'Latest published message'}</h3>
    {latest?<><Sermon sermon={latest} featured/>{!current&&<p className="church-muted">This is the most recent message collected, not necessarily this week’s service.</p>}</>:<p role="status">{failed?'Sermon feed unavailable. Open Journey’s archive for the latest notes.':data?'No published sermon has been collected yet.':'Loading weekly message…'}</p>}
    <p className="church-muted">Open Journey’s original notes to follow the study outline and fill in your answers. Personal notes stay with Church Center.</p>
    <div className="church-actions"><ChurchLink href={SOURCES.archive}>Message and notes archive</ChurchLink><ChurchLink href={SOURCES.messages}>Journey messages</ChurchLink></div>
   </section>
   {sermons.length>1&&<section className="church-panel"><h3>Previous messages</h3><div className="church-archive">{sermons.slice(1,7).map(s=><Sermon key={s.id} sermon={s}/>)}</div></section>}
 </section>;
}
