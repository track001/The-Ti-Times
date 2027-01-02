import PublisherPage from './PublisherPage.jsx';
import LocalNews from './LocalNews.jsx';
import {LearningSections} from './LearningSections.jsx';
import {useReadingProgress,ReadingFilter,ReadingActions} from './ReadingProgress.jsx';
import {ChipStoryContext,isChipThread,elapsedLabel} from './StoryContext.jsx';
import {priorityBriefing,extraPriorityLabel} from './briefPriority.js';
import {ChevronDown} from 'lucide-react';
import './priorityBrief.css';
import SocialPulse from './SocialPulse.jsx';
import PlainTerms from './PlainTerms.jsx';
import StoryConnections from './StoryConnections.jsx';
import {displayTitle,displayProse} from './editorialTypography.js';
import React, {useEffect, useState} from 'react';
import {Star} from 'lucide-react';
import {sameDeskURL} from './deskLinks.js';

const DAY = 86400000;
const dateLabel = value => {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString(undefined, {month:'short', day:'numeric', year:'numeric', hour:'2-digit',hourCycle:'h23',minute:'2-digit'}) : 'Unknown';
};
const tones = {
  security: {color:'#e6ad76', label:'Elevated concern · Regional security'},
  humanitarian: {color:'#e6ad76', label:'High humanitarian concern'},
  diplomacy: {color:'#8ec4a8', label:'Diplomatic development · Monitor'},
  disaster: {color:'#e6ad76', label:'Elevated concern · Emergency'},
  policy: {color:'#a9c9ee', label:'Public policy · Informational'},
  cyber: {color:'#a9c9ee', label:'Cybersecurity · Monitor'},
  watch: {color:'#a9c9ee', label:'Developing · Monitor'}
};
const validLink = value => { try {return new URL(value).protocol === 'https:';} catch {return false;} };

export default function NewsAndTrends({saved=[],onSave}) {
  const [view,V]=useState('current');
  return <section className="news-trends-shell" aria-label="News & Trends"><nav className="news-trends-tabs" aria-label="News and trends sections"><button type="button" aria-pressed={view==='current'} onClick={()=>V('current')}>Current Events</button><button type="button" aria-pressed={view==='social'} onClick={()=>V('social')}>Social Pulse</button></nav>{view==='current'?<CurrentEvents saved={saved} onSave={onSave}/>:<SocialPulse saved={saved} onSave={onSave}/>}</section>;
}

const MAX_STORIES = 8;
const storyThreads = [
  /\b(cuba|cuban|havana)\b/i,
  /\b(taiwan|taipei|tsmc)\b/i,
  /\b(iran|iranian|tehran|iaea)\b/i,
  /\b(vodafone)\b/i,
  /(?=.*\bmozambique\b)(?=.*\b(?:church|religious communities|violence)\b)/i
];
const threadWords = title => new Set(String(title||'').toLowerCase().match(/[a-z]{4,}/g)?.filter(w=>!['says','said','after','amid','with','from','about','latest','news','reports','report','announces','government','officials','strike','strikes','president','military','united','states'].includes(w))||[]);
export function sameDevelopingStory(a,b){
  if(isChipThread(a)||isChipThread(b))return isChipThread(a)&&isChipThread(b);
  const at=a.title||'',bt=b.title||'';
  if(storyThreads.some(re=>re.test(at)&&re.test(bt)))return true;
  const aw=threadWords(at),bw=threadWords(bt);
  return a.region===b.region && [...aw].filter(w=>bw.has(w)).length>=3;
}

const reportKey = item => [item.source,item.title].join(' ').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function distinctReports(story,history){
 const byTitle=new Map();
 for(const item of history){
  if(!item?.title||!validLink(item.url)||item.url===story.url||reportKey(item)===reportKey(story))continue;
  const key=reportKey(item), old=byTitle.get(key);
  if(!old||(!old.summary&&item.summary))byTitle.set(key,item);
 }
 return [...byTitle.values()];
}
const readableSummary = item => {
 const s=String(item.summary||'').trim();
 return s && !/^A (?:United States policy or government|diplomatic|civilian or humanitarian|significant emergency|regional security)/i.test(s) && s.toLowerCase()!==item.title?.toLowerCase() ? s : '';
};
// Dated notes stay attached to these specific headlines, even when a feed URL changes.
function editionNote(story){
 if(!/^(?:2026-12-3[01]|2027-01-0[12])/.test(story.published))return null;
 const t=story.title;
 if(/^UN watchdog IAEA says Iran confirms attacks on Fordow/i.test(t))return ['Iran’s nuclear regulator notified the International Atomic Energy Agency that the Fordow site had been struck. The agency said it had received no reports of higher radiation levels outside the facility. Those readings alone can’t tell inspectors how much damage occurred underground.','Reuters','https://www.reuters.com/world/middle-east/un-watchdog-iaea-seeks-nuclear-safety-information-iran-2027-01-02/'];
 if(/^US and Israel target Iran.s leadership/i.test(t))return ['The overnight operation targeted senior Iranian officials as well as military and nuclear facilities. Trump said the strikes hit a meeting of Iran’s leaders. AP reported that the fate of Iran’s supreme leader remained unclear at the time of publication. Iran responded with missile and drone attacks across the region.','AP','https://apnews.com/article/d9b59bdb470d0c2389b49999b4b51876'];
 if(/^What we know about US and Israel.s latest strikes on Iran/i.test(t))return ['The U.S. said it used the GBU-43 on Farsi Island. It’s a conventional weapon. Iran reported a separate attack at Fordow, a nuclear facility. Reports about those two targets can sound like one event, but the distinction matters when assessing radiation risk.','Reuters','https://www.reuters.com/world/europe/iran-renews-threats-hit-global-economy-if-us-strikes-again-2027-01-01/'];
 if(/^Why have the US and Israel launched fresh strikes on Iran/i.test(t))return ['Talks over Iran’s nuclear program and passage through the Strait of Hormuz had stalled. Israel said its goal was lasting damage to military and nuclear facilities. Trump also cited a chemical weapons threat. AP found that the public intelligence assessment omitted evidence needed to evaluate that claim.','AP','https://apnews.com/article/e9b6d430de47e8f375d2cce86d9e53c9'];
 if(/^Italian utility A2A says customer data stolen/i.test(t))return ['A2A said the Dec. 24 breach exposed names, tax IDs, and contact details that could make a scam look convincing. Its website, app, and customer portal went offline. The company hadn’t said how many people were affected or how the attackers used AI.','Reuters','https://www.reuters.com/legal/litigation/italian-utility-a2a-says-customer-data-stolen-ai-assisted-cyberattack-2027-01-01/'];
 if(/^US restricts China.s access to AI chips following Nvidia/i.test(t))return ['The bill became law Jan. 1 without Trump’s signature. Congress wants companies to track where chips go after a sale, since shipments can pass through intermediaries. The new restrictions also reach equipment used to make chips. That puts suppliers such as ASML in the picture alongside chip designers.','Reuters','https://www.reuters.com/legal/government/us-chip-curbs-china-set-become-law-risking-renewed-trade-tensions-2027-01-01/'];
 if(/^Taiwan.s Lai calls for peace with China/i.test(t))return ['Both leaders spoke about peace over New Year’s, but they described different outcomes. Xi called for reunification. Lai wants Taiwan to keep governing itself and strengthen its defenses while leaving room for dialogue.','AP','https://apnews.com/article/fa20009cd3acf4046fdb10996effae67'];
 if(/^Taiwan president says .Taiwan is Taiwan/i.test(t))return ['Trump referred to Taiwan as part of China in a post about chip production. In his New Year’s address, Lai used manufacturing labels to explain why he objects. Taiwan runs its own government, while Beijing claims the island. A presidential comment alone doesn’t establish a formal change in U.S. policy.','The Times','https://www.thetimes.com/us/american-politics/article/trump-taiwan-part-of-china-6n6bh83vr'];
 return null;
}
function InlineBrief({story,stories,data}){
 const history=[...stories,...(Array.isArray(data?.history)?data.history:[])];
 const note=editionNote(story);
 const summary=readableSummary(story)||readableSummary(history.find(x=>reportKey(x)===reportKey(story)&&readableSummary(x))||{});
 const iran=!note && /^2027-01-0[12]/.test(story.published) && /^US, Israel strike Iran in major escalation/i.test(story.title);
 const related=distinctReports(story,history).find(x=>readableSummary(x)&&sameDevelopingStory(story,x)&&Math.abs(Date.parse(x.published)-Date.parse(story.published))<2*DAY);
 return <div className="inline-news-brief" style={{color:'#d0cdd4',width:'100%',minWidth:0,gridTemplateColumns:'minmax(0,1fr)',lineHeight:1.55,display:'grid',gap:9,margin:'4px 0 12px',overflowWrap:'anywhere'}}>
  {note?<div>{note[0]} <a href={note[2]} target="_blank" rel="noopener noreferrer">{note[1]}</a></div>:!iran&&<PublisherPage item={story} fallback={summary&&displayProse(summary)}/>}
  {iran ? <>
   <small>Jan 2, 2027 · Reuters, AP, Axios, and the Financial Times</small>
   <div>After months of stalled talks over Iran’s nuclear program and shipping through the Strait of Hormuz, the U.S. and Israel struck military sites, nuclear facilities, and senior leaders in Iran. Iran fired missiles and drones in response. One person was killed in Dubai, and the U.S. Embassy in Riyadh was hit, according to AP.</div>
   <div><strong>Two different targets.</strong> The U.S. says it used a large conventional bomb on Farsi Island. Separately, Iran told the UN’s nuclear watchdog that its Fordow facility was hit. The agency said there were no reports of elevated radiation outside the site. How much damage occurred inside was still unclear.</div>
   <div><strong>Why now?</strong> Israel says it wants to weaken Iran’s nuclear and military capabilities for years. Trump cited a chemical weapons threat. AP found that the public intelligence report left out the evidence behind that assessment. Iran denies having chemical weapons.</div>
   <div><strong>Where the disagreement lies.</strong> Washington is betting that military pressure will force concessions. The Financial Times points out that Iran has rebuilt parts of its military and can still retaliate. Iran’s UN mission accused both countries of violating the UN Charter. Gulf governments that urged restraint now face incoming fire and threats to oil shipments.</div>
   <div><strong>Could it spread?</strong> The fighting has already crossed borders. A wider war would become more likely if other major powers entered combat directly. These reports don’t establish that a world war is imminent. Watch for attacks on energy facilities, changes to shipping, and whether mediators can restart talks.</div>
   <div style={{display:'flex',flexWrap:'wrap',gap:'6px 14px'}}>
    <a target="_blank" rel="noopener noreferrer" href="https://apnews.com/article/3a8d6e7932bd765ac519cd7775c17223">AP on the strikes</a>
    <a target="_blank" rel="noopener noreferrer" href="https://www.reuters.com/world/middle-east/un-watchdog-iaea-seeks-nuclear-safety-information-iran-2027-01-02/">Reuters on Fordow</a>
    <a target="_blank" rel="noopener noreferrer" href="https://www.axios.com/2027/01/02/trump-iran-strikes-gulf-allies-retaliation">Gulf reactions</a>
    <a target="_blank" rel="noopener noreferrer" href="https://apnews.com/article/e9b6d430de47e8f375d2cce86d9e53c9">AP on the evidence</a>
    <a target="_blank" rel="noopener noreferrer" href="https://www.reuters.com/business/aerospace-defense/israel-says-iran-assault-will-take-time-2027-01-02/">Israel’s stated goals</a>
    <a target="_blank" rel="noopener noreferrer" href="https://www.ft.com/content/01183fa8-c6a2-4106-98cb-d3b879bd9219">FT analysis</a>
   </div>
  </> : !note && !summary && !story.readingParagraphs?.length && (related ? <div><a href={related.url} target="_blank" rel="noopener noreferrer">Related coverage from {related.source}</a> · {displayProse(readableSummary(related))}</div> : <small>{story.source} provided only a headline. No additional details are available in this edition.</small>)}

 </div>;
}

function StoryTimeline({story,history=[]}){
 const prior=[...new Map(distinctReports(story,history).filter(x=>x.url!==story.url&&validLink(x.url)&&Number.isFinite(Date.parse(x.published))&&Date.now()-Date.parse(x.published)<=14*DAY&&Date.parse(x.published)<=Date.now()+DAY&&sameDevelopingStory(story,x)).map(x=>[x.url,x])).values()].sort((a,b)=>Date.parse(b.published)-Date.parse(a.published)).slice(0,4).reverse();
 if(!prior.length)return null;
 return <details className="story-context-related">
  <summary><span>{isChipThread(story)?'More recent reporting':'Related reporting'}<small>{prior.length} {prior.length===1?'report':'reports'} · oldest to newest · publication dates</small></span><ChevronDown size={18} aria-hidden="true"/></summary>
  <ol className="story-context-timeline">{prior.map(x=><li key={x.url}><div className="story-context-date"><strong>{new Date(x.published).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}</strong><small>{elapsedLabel(x.published)}</small></div><div className="story-context-event"><a href={x.url} target="_blank" rel="noopener noreferrer">{displayTitle(x.title)}</a><small>{x.source}</small><PublisherPage item={x} fallback={x.summary&&displayProse(x.summary)}/></div></li>)}</ol>
 </details>
}
function useCurrentEvents() {
  const [data,setData] = useState(null);
  const [failed,setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    let pending = false;
    const load = async () => {
      if (pending) return;
      pending = true;
      try {
        const response = await fetch(import.meta.env.BASE_URL + 'data/current-events.json', {cache:'no-store'});
        if(!response.ok) throw new Error('Feed unavailable');
        const value = await response.json();
        if(!Array.isArray(value.stories)) throw new Error('Invalid feed');
        if(alive) { setData(value); setFailed(false); }
      } catch { if(alive) setFailed(true); }
      finally { pending = false; }
    };
    load();
    const timer = window.setInterval(load, 10 * 60 * 1000);
    window.addEventListener('focus',load);
    return () => {alive = false; window.clearInterval(timer); window.removeEventListener('focus',load);};
  }, []);
  const now = Date.now();
  const stories = (data?.stories || []).filter(story => validLink(story.url) && Number.isFinite(Date.parse(story.published)) && now - Date.parse(story.published) <= 4 * DAY && Date.parse(story.published) <= now + DAY).slice(0,MAX_STORIES);
  const fresh = !failed && data?.updated && now - Date.parse(data.updated) < 2 * DAY && data.status !== 'retained';
  return {data,failed,stories,fresh};
}

function BriefStory({entry,data,stories,lead=false}){
 const {story,priority}=entry;
 return <article className={'priority-brief-story'+(lead?' priority-brief-lead':'')}>
  <div className="priority-brief-meta"><strong className={priority===3?'priority-brief-urgent':''}>{priority===3?'Urgent':'Priority'}</strong><span>{story.source} · {dateLabel(story.published)} · {elapsedLabel(story.published)}</span></div>
  <details className="priority-brief-detail">
   <summary><span>{displayTitle(story.title)}</span><ChevronDown size={17} aria-hidden="true"/></summary>
   <div className="priority-brief-context">
    <InlineBrief story={story} stories={stories} data={data}/>
    <a href={story.url} target="_blank" rel="noopener noreferrer">Read original source</a>
    <ChipStoryContext story={story}/><StoryTimeline story={story} history={[...stories,...(Array.isArray(data?.history)?data.history:[])]}/><LearningSections><StoryConnections item={story} extra={stories}/><PlainTerms text={story.title+' '+(story.summary||'')}/></LearningSections>
   </div>
  </details>
  <ReadingActions item={story}/>
 </article>
}

export function CurrentEventsBrief({onOpen}) {
 const {data,stories,fresh}=useCurrentEvents();
 const reading=useReadingProgress();
 const entries=priorityBriefing(stories.filter(reading.visible));
 if(!entries.length)return <><section className="panel priority-brief" aria-label="Current events briefing">
  <header className="priority-brief-header"><h2>Current Events</h2><button type="button" onClick={onOpen}>All Current Events</button></header>
 </section><LocalNews data={data}/></>;
 const [lead,...remaining]=entries;
 return <><section className="panel priority-brief" aria-label="Current events briefing">
  <header className="priority-brief-header"><h2>Current Events</h2><button type="button" onClick={onOpen}>All current events</button></header>
  {!fresh&&<small role="status" className="muted">Refresh delayed · recent reports</small>}
  <BriefStory entry={lead} data={data} stories={stories} lead/>
  {remaining.length>0&&<details className="priority-brief-more"><summary><span>{extraPriorityLabel(remaining)}</span><ChevronDown size={17} aria-hidden="true"/></summary><div className="priority-brief-list">{remaining.map(entry=><BriefStory key={entry.story.url} entry={entry} data={data} stories={stories}/>)}</div></details>}
 </section><LocalNews data={data}/></>
}


function CurrentEvents({saved=[],onSave}) {
  const {data,failed,stories,fresh} = useCurrentEvents();
 const reading=useReadingProgress(),visibleStories=stories.filter(reading.visible);
  return <section aria-label="Current events" style={{width:'100%',minWidth:0,margin:'16px auto 28px'}}>
    <header style={{marginBottom:16}}>
      <h2 style={{margin:'0 0 6px'}}>Current Events</h2>
      <p style={{margin:'0 0 8px',opacity:.85}}>Major developments in international security, government policy, technology, and critical infrastructure. Ranked by significance and recency, not speculation.</p>
      <p className="muted" style={{fontSize:12,margin:0}}>Current events checked every two hours, plus morning and evening editions · {data?.updated ? 'Last updated: ' + dateLabel(data.updated) : 'Awaiting feed'}</p>
    <ReadingFilter/></header>
    <LocalNews data={data} full/>
    {data && !fresh && <p className="panel" role="status" style={{padding:12,fontSize:13}}>The latest refresh is unavailable or delayed. Recent reports are shown with their original dates.</p>}
    {failed && !data ? <p className="panel" role="status">Current Events is temporarily unavailable. Check back after the next edition.</p> : !data ? <p role="status">Loading the briefing…</p> : !visibleStories.length ? <p className="panel" role="status">{stories.length?"No new unread reports in this edition.":"No recent qualifying reports are available. Check original sources for the latest reporting."}</p> : <div style={{display:'grid',gap:12}}>
      {visibleStories.map(story => {
        const tone = tones[story.kind] || tones.watch;
        const item={...story,category:"Current Events",priority:"informational"};const starred=saved.some(a=>sameDeskURL(a.url,story.url));
        return <article className="panel ti-reading-card" key={story.url} style={{margin:0,padding:"16px 18px","--insight-accent":tone.color}}>
          <div style={{display:'flex',gap:'6px 14px',flexWrap:'wrap',alignItems:'center',fontSize:12,marginBottom:8}}>
            <strong style={{color:tone.color}}>{tone.label}</strong>
            <span className="muted">{story.region}</span>{onSave&&<button className={'icon-button '+(starred?'starred':'')} style={{marginLeft:'auto'}} aria-label={starred?'Remove saved article':'Save article'} aria-pressed={starred} onClick={()=>onSave(item)}><Star size={17} fill={starred?'currentColor':'none'}/></button>}
          </div>
          <details className="story-in-place"><summary><h3 className="current-story-title" style={{fontSize:'1.1rem',lineHeight:1.4,margin:'0 0 8px'}}>{displayTitle(story.title)}</h3><ChevronDown size={17} aria-hidden="true"/></summary>
          <div className="current-events-context" style={{minWidth:0,margin:'10px 0 12px'}}><InlineBrief story={story} stories={stories} data={data}/><ChipStoryContext story={story}/><StoryTimeline story={story} history={[...stories,...(Array.isArray(data?.history)?data.history:[])]}/></div><LearningSections><StoryConnections item={story} extra={stories}><Responses story={story}/></StoryConnections><PlainTerms text={story.title+' '+(story.summary||'')}/></LearningSections><div style={{display:'flex',flexWrap:'wrap',alignItems:'baseline',gap:'8px 16px',fontSize:13}}>
            <span className="muted">{story.source} · {dateLabel(story.published)}</span>
            <a href={story.url} target="_blank" rel="noopener noreferrer">Read source</a>
          </div></details><ReadingActions item={story}/>
        </article>;
      })}
    </div>}
    <p className="muted" style={{fontSize:12,lineHeight:1.6,marginTop:16}}>Editorial labels describe the subject of a report, not a personal safety assessment. Publication dates and original sources are provided. Open the source for the full context.</p>
  </section>;
}

function Responses({story}){
 const linked=(story.responses||[]).filter(x=>validLink(x.url)&&x.title&&x.source)
 const social=linked.find(x=>x.label==='Online discussion')
 const official=linked.filter(x=>x!==social)
 const pick=social?[...official.slice(0,1),social]:official.slice(0,2)
 if(!pick.length)return null;
 return <div aria-label="Related reporting" style={{marginTop:14,display:'grid',gap:8,minWidth:0}}>
 <div style={{fontSize:12,fontWeight:700,opacity:.85}}>Related reporting</div>
 {pick.map(x=><a key={x.url} href={x.url} target="_blank" rel="noopener noreferrer" style={{display:'grid',gap:4,minWidth:0,border:'1px solid #8884',borderRadius:9,padding:'9px 10px',textDecoration:'none',overflowWrap:'anywhere',lineHeight:1.45}}><span className="muted" style={{fontSize:12}}>{x.label} · {x.source}{x===social?' · not a poll':''}</span><span style={{fontSize:14,fontWeight:500}}>{displayTitle(x.title)}</span></a>)}
 </div>
}

