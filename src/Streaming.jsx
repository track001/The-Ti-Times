import {accountStorage,getAccountSnapshot,subscribeAccount} from './accountStorage.js'
import {currentShort,markWatched,shorts} from './weekly.js'
import {releaseLazy} from './releaseRecovery.jsx';
import React from 'react';
import SharedStreamWatch from './SharedStreamWatch.jsx';
import {providers,videos,events,todayMountain,eventState,filteredCatalog,videoId,boardLordsRelease,nextCompetition} from './streamingData.js';
import './toolbelt/toolbelt.css';
import './streaming.css';
const TVPlayer=releaseLazy(()=>import('./toolbelt/TVPlayer.jsx'));
const external={target:'_blank',rel:'noopener noreferrer'};
// Disney+ uses official press artwork instead of a hand-drawn approximation.
const logoSrc=logo=>logo.startsWith('https://')?logo:import.meta.env.BASE_URL+'streaming/'+logo;
class PlayerBoundary extends React.Component{
 constructor(p){super(p);this.state={failed:false}}
 static getDerivedStateFromError(){return {failed:true}}
 render(){return this.state.failed?<div className="stream-error" role="alert"><p>The in-page television player could not load. The streaming directory still works.</p><button type="button" onClick={()=>this.setState({failed:false})}>Retry player</button><a href="https://www.dw.com/en/live-tv/s-100825" {...external}>DW live</a><a href="https://www.france24.com/en/live" {...external}>France 24 live</a></div>:this.props.children}
}
function useVideoFeed(){
 const [data,setData]=React.useState(null);
 React.useEffect(()=>{const c=new AbortController();fetch(import.meta.env.BASE_URL+'data/climbing-video-feed.json',{signal:c.signal,cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(v=>{if(Array.isArray(v.videos))setData(v)}).catch(()=>{});return()=>c.abort()},[]);
 return data;
}
function feedRows(data){const freshLive=!!data?.liveCheckedAt&&Date.now()-Date.parse(data.liveCheckedAt)<15*60*1000;return (data?.videos||[]).filter(v=>videoId(v.id)&&typeof v.title==='string').map(v=>({title:v.title,platform:'YouTube',type:'Climbing',access:v.live&&freshLive?'Live at recent YouTube check':'Publisher upload',tags:v.live?'live, climbing':'climbing, video',description:v.description||'Watch the original publisher video.',video:v.id,url:'https://www.youtube.com/watch?v='+v.id,source:v.channel,published:v.published,live:!!v.live&&freshLive}))}
const climbingBrands=[["USA Climbing","https://usaclimbing.org/","https://usaclimbing.org/wp-content/uploads/2021/05/usa-climbing-logo.svg"],["World Climbing","https://www.worldclimbing.com/","https://www.worldclimbing.com/_next/image?url=https%3A%2F%2Fimages.ifsc-climbing.org%2Fimage%2Fprivate%2Ft_q_best%2Fv1765364969%2Fprd%2Fassets%2Fbrand%2Flogo_d32giy_df8wgk.png&w=256&q=75"],["Tension Climbing","https://tensionclimbing.com/","https://tensionclimbing.com/cdn/shop/files/Tension_Logo_-_White.png?v=1726541470&width=170"]];
function ClimbingBrands(){
 return <div className="streaming-services climbing-publishers" aria-label="Climbing publishers">
  {climbingBrands.map(([name,url,logo])=><a className="streaming-service" key={name} href={url} {...external}>
   <span className="climbing-publisher-mark">
    <img src={logo} alt="" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true;e.currentTarget.parentElement.hidden=true}}/>
   </span>
   <strong>{name}</strong>
  </a>)}
 </div>
}
function NextCompetition({event}){return event?<p><strong>Next scheduled climbing competition:</strong> <a href={event.official} {...external}>{event.title}</a> · {event.start}{event.end!==event.start?' to '+event.end:''} · {event.location} · {event.discipline}. <a href={event.watch} {...external}>Broadcast source</a> · event dates confirmed; exact stream schedule may be pending.</p>:null}
export function StreamingBrief({open}){
 const data=useVideoFeed(),latest=feedRows(data).find(v=>v.source==='Tension Climbing'), upcoming=nextCompetition();
 const fresh=latest?.published&&Date.now()-Date.parse(latest.published)<7*86400000;
 return <section className="panel stream-brief"><h3>Climbing watch</h3>{latest?<p><strong>{fresh?'New Tension upload:':'Latest collected Tension upload:'}</strong> <a href={latest.url} {...external}>{latest.title}</a></p>:<p><a href="https://www.youtube.com/watch?v=aqaxWaEgu9c" {...external}>Bay Baes: Quinn and Michael Learn to Comp Climb</a> · shared video; latest upload not verified.</p>}<SharedStreamWatch/><NextCompetition event={upcoming}/><button type="button" onClick={open}>Open streaming & climbing guide</button></section>
}
function VideoCard({row,play}){
 const id=videoId(row.video), provider=providers.find(p=>p.platform===row.platform);
 const [expanded,setExpanded]=React.useState(false);
 return <article className="stream-card">
  <div className="stream-media">{id?<img className="stream-thumb" src={'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'} alt="" loading="lazy" onError={e=>{e.currentTarget.hidden=true}}/>:provider?.logo?<img className="stream-cover-logo" src={logoSrc(provider.logo)} alt="" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true}}/>:null}</div>
  <div className="stream-card-content">
   <div className="stream-card-label">{row.platform} · {row.type}</div>
   <h3 title={row.title}>{row.title}</h3>
   <div className="stream-card-meta"><span className={'stream-access'+(row.live?' stream-live-badge':'')}>{row.access}</span>{row.source&&<small title={row.source}>{row.source}</small>}</div>
   <div className="stream-links">{id&&<button type="button" onClick={()=>play(row)}>Watch here</button>}<a href={row.url} {...external}>{id?'Open original':'Browse original'}</a></div>
   <details className="stream-card-details" onToggle={e=>setExpanded(e.currentTarget.open)}>
    <summary>{expanded?'Hide details':'Show details'}</summary>
    <div className="stream-details-body"><strong>{row.title}</strong>{row.description&&<p>{row.description}</p>}{row.tags&&<p className="muted">{row.tags}</p>}{row.published&&<small>Published {new Date(row.published).toLocaleDateString()}</small>}{row.source&&<small>Source: {row.source}</small>}{row.alternate&&<a href={row.alternate} {...external}>Your original link (unverified)</a>}</div>
   </details>
  </div>
 </article>
}
function StreamShelf({title,rows,play,initialOpen=false,filterKey}){
 const [all,setAll]=React.useState(false);
 React.useEffect(()=>setAll(false),[filterKey]);
 if(!rows.length)return null;
 return <details className="stream-shelf" open={initialOpen||undefined} key={filterKey}><summary><span>{title}</span><small>{rows.length} listings</small></summary>
  <div className="stream-grid">{(all?rows:rows.slice(0,8)).map(r=><VideoCard key={r.url} row={r} play={play}/>)}</div>
  {rows.length>8&&<button className="stream-more" type="button" onClick={()=>setAll(v=>!v)}>{all?'Show fewer':'Show all '+rows.length+' listings'}</button>}
 </details>
}
function Calendar(){
 const [status,setStatus]=React.useState('Upcoming'),[organizer,setOrganizer]=React.useState('All'),today=todayMountain();
 const list=events.filter(e=>(organizer==='All'||e.organizer===organizer)&&(status==='All'||(status==='Past'?e.end<today:e.end>=today))).sort((a,b)=>status==='Past'?b.start.localeCompare(a.start):a.start.localeCompare(b.start));
 return <section className="panel stream-calendar"><h3>Competition broadcast calendar</h3><p>Dates are local to the host city. Check the official event for session times and broadcast rights. An event date is not proof that a stream is live.</p><div className="stream-filters"><label>Events<select value={status} onChange={e=>setStatus(e.target.value)}>{['Upcoming','Past','All'].map(v=><option key={v}>{v}</option>)}</select></label><label>Organizer<select value={organizer} onChange={e=>setOrganizer(e.target.value)}>{['All','USA Climbing','World Climbing','Pro Climbing League'].map(v=><option key={v}>{v}</option>)}</select></label></div>{list.map(e=><details key={e.title} className="stream-event"><summary><strong>{e.title}</strong><small>{e.start} – {e.end} · {e.location} · {e.discipline}</small><span>{eventState(e,today)}</span></summary><p><a href={e.official} {...external}>Official calendar / event details</a> · <a href={e.watch} {...external}>Official broadcast / replays</a></p>{e.results?<a href={e.results} {...external}>Official results</a>:<p className="muted">{e.end<today?'Results link not verified; look up the event on the organizer calendar.':'Results not yet published or verified.'}</p>}</details>)}<p className="muted">Source: <a href="https://www.worldclimbing.com/news/world-climbing-unveils-2027-international-competition-calendar" {...external}>World Climbing's 2027 announcement</a> and <a href="https://usaclimbing.org/elite-series/" {...external}>USA Climbing Elite Series</a>. Reviewed Dec 22, 2026; schedules can change.</p></section>
}
export default function Streaming(){
 const [view,setView]=React.useState('watch');
 const [query,setQuery]=React.useState(''),[platform,setPlatform]=React.useState('All'),[type,setType]=React.useState('All'),[playing,setPlaying]=React.useState(null);
 const data=useVideoFeed(),recent=feedRows(data),known=new Set(recent.map(v=>v.video));
 const rows=filteredCatalog([...providers,...recent,...videos.filter(v=>!known.has(v.video))],query,platform,type),climbing=type==='Climbing'||type==='All';
 const filterKey=[query,platform,type].join('|'),serviceRows=rows.filter(r=>r.type==='Platform'),climbingRows=rows.filter(r=>r.type==='Climbing'),otherRows=rows.filter(r=>r.type!=='Platform'&&r.type!=='Climbing');
 const searching=!!query.trim()||type!=='All'||platform!=='All';
 const play=row=>{setPlaying(row);requestAnimationFrame(()=>document.getElementById('stream-selected-video')?.scrollIntoView({behavior:'smooth',block:'start'}))};
 return <section className="streaming-section" aria-label="Streaming">
  <div className="streaming-heading"><h2>Streaming</h2><p>Find a free movie, cartoon, live broadcaster, or climbing competition.</p></div>
  <nav className="streaming-subnav" aria-label="Streaming sections">{[['watch','Streaming guide'],['climb','Climbing videos & competitions'],['calendar','Competition broadcast calendar'],['live','Live television']].map(([k,label])=><button className={'stream-tab-'+k} key={k} type="button" aria-pressed={view===k} onClick={()=>{setView(k);setPlaying(null);setQuery('');setPlatform('All');setType('All')}}>{label}</button>)}</nav>
  {(view==='watch'||view==='climb')&&<div className="stream-filters"><label>Search streaming<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Movie, platform, channel, climbing…"/></label><label>Platform<select value={platform} onChange={e=>setPlatform(e.target.value)}>{['All',...providers.map(p=>p.platform)].map(v=><option key={v}>{v}</option>)}</select></label><label>Type<select value={type} onChange={e=>{setType(e.target.value);if(e.target.value==='Climbing')setView('climb');else if(view==='climb'&&e.target.value!=='All')setView('watch')}}>{['All','Platform','Cartoon','Movies','TV shows','Movie catalog','Live','Climbing'].map(v=><option key={v}>{v}</option>)}</select></label></div>}
  {view==='climb'&&<ClimbingBrands/>}
  {view==='watch'&&serviceRows.length>0&&<details className="stream-shelf" open key={filterKey}><summary><span>Streaming services</span><small>{serviceRows.length} platforms</small></summary><div className="streaming-services" aria-label="Streaming services">{serviceRows.map(p=><a className="streaming-service" key={p.title} href={p.url} {...external} aria-label={'Open '+p.title}><span className="streaming-mark">{p.logo?<img src={logoSrc(p.logo)} alt="" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true}} width="48" height="48"/>:<span>{p.title}</span>}</span><strong>{p.title}</strong><small>{p.access}</small></a>)}</div></details>}
  {view==='watch'&&!query&&(type==='All'||type==='Cartoon')&&<ShortQueue play={play}/>}
  {playing&&<section className="panel stream-video" id="stream-selected-video" aria-label="Selected video"><div><h3>{playing.title}</h3><button type="button" onClick={()=>setPlaying(null)}>Close video</button></div><iframe key={playing.video} title={playing.title} src={'https://www.youtube-nocookie.com/embed/'+videoId(playing.video)} allow="encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/><p>Some publishers block embedding or require age verification or a Google sign-in. <a href={playing.url} {...external}>Open directly on YouTube</a> if playback fails.</p></section>}
  {view==='climb'&&<section className="panel stream-alerts"><h3>Climbing stream alerts</h3>{recent.filter(v=>v.live).length?recent.filter(v=>v.live).map(v=><p key={v.video}><strong className="stream-live-badge">Live at last check:</strong> <a href={v.url} {...external}>{v.title}</a> <button onClick={()=>play(v)}>Watch here</button></p>):<p>No verified live broadcasts in the last collected data. Check the official channels for immediate coverage.</p>}<SharedStreamWatch/><NextCompetition event={nextCompetition()}/><small>{data?.checkedAt?'Video feed last checked '+new Date(data.checkedAt).toLocaleString():'Automatic channel feed not checked yet.'} {data?.liveCheckedAt?'Live status checked '+new Date(data.liveCheckedAt).toLocaleString():'Live status requires an authorized YouTube Data API feed; channel upload dates alone do not prove live playback.'}</small></section>}
  {view==='watch'&&<StreamShelf key={'other'+filterKey} title="Movies, cartoons & TV" rows={otherRows} play={play} initialOpen={true} filterKey={filterKey}/>}
  {view==='climb'&&<StreamShelf key={'climbing'+filterKey} title="Climbing videos & competitions" rows={climbingRows} play={play} initialOpen={true} filterKey={filterKey}/>}{!rows.length&&<p>No matching listings.</p>}
  {view==='calendar'&&<Calendar/>}
  {view==='live'&&<section className="panel tb-shell" aria-label="Live television"><PlayerBoundary><React.Suspense fallback={<p role="status">Loading television player…</p>}><TVPlayer/></React.Suspense></PlayerBoundary></section>}
  <p className="streaming-note muted">Free catalogs rotate; no account details are stored here. Subscription services require your own login. Horror titles are excluded from listed recommendations; provider storefronts may still contain them. Future feature: private, account-specific username hints, not passwords.</p>
 </section>
}

export function ShortQueue({play}){
 const account=React.useSyncExternalStore(subscribeAccount,getAccountSnapshot)
 const owner=account.state==='signed-in'?account.user?.id:null
 return <WeeklyShort key={owner||'guest'} owner={owner} play={play}/>
}
function WeeklyShort({owner,play}){
 const key=owner?'ti-mickey-weekly-v1':'ti-guest-mickey-weekly-v1'
 const [saved,set]=React.useState(()=>{try{return JSON.parse((owner?accountStorage:localStorage).getItem(key))}catch{return null}})
 const [busy,wait]=React.useState(false),[error,warn]=React.useState(false)
 const {index,done}=currentShort(saved,shorts.length)
 const [title,id]=shorts[index]
 const url=id?'https://www.youtube.com/watch?v='+id:'https://www.youtube.com/results?search_query='+encodeURIComponent(title+' Mickey Mouse Disney shorts @disneykids')
 async function move(back=false){
  const next=back?{index:done?index:index-1,done:false}:markWatched(index,shorts.length)
  wait(true);warn(false)
  try{
   if(owner){
    if(getAccountSnapshot().user?.id!==owner||!await accountStorage.setItem(key,JSON.stringify(next)))throw Error()
   }else localStorage.setItem(key,JSON.stringify(next))
   set(next)
   if(play&&next.index!==index){
    const [title,video]=shorts[next.index]
    play(video?{title,video,url:'https://www.youtube.com/watch?v='+video}:null)
   }
  }catch{warn(true)}finally{wait(false)}
 }
 return <section className="panel stream-brief" aria-label="Mickey Mouse short">
  <small>Mickey Mouse shorts · {index+1} of {shorts.length}</small>
  <h3>{title}</h3>
  <div style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'center'}}>
   {id&&!play&&<iframe key={id} title={title} loading="lazy" style={{width:"100%",aspectRatio:"16/9",border:0,borderRadius:10}} allowFullScreen referrerPolicy="strict-origin-when-cross-origin" src={"https://www.youtube-nocookie.com/embed/"+id}/>}
   {id&&play&&<button type="button" onClick={()=>play({title,video:id,url})}>{done?'Replay':'Watch here'}</button>}
   <a href={url} target="_blank" rel="noreferrer">{id?'Open on YouTube':'Find on YouTube'}</a>
   {!done&&<button type="button" disabled={busy} onClick={()=>move()}>Mark watched</button>}
   {(done||index>0)&&<button type="button" disabled={busy} onClick={()=>move(true)}>Undo watched</button>}
  </div>
  <small role="status">{error?'Could not save. Try again.':done?'Series complete.':'Mark watched to load the next short.'} {!owner&&'Progress stays on this device.'}</small>
 </section>
}
