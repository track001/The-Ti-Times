import ArticleInsight from './ArticleInsight.jsx';
import React,{useEffect,useMemo,useState} from 'react';
import {Star} from 'lucide-react';
import {displayTitle,displayProse} from './editorialTypography.js';
import watchlist from './gameWatchlist.json';
import BlockGarden from './BlockGarden.jsx';

const names=new Set(watchlist.map(g=>g.name));
const stamp=a=>Date.parse(a.published||a.date||'');
const valid=a=>{try{const u=new URL(a.url);return names.has(a.game)&&a.title&&Number.isFinite(stamp(a))&&u.protocol==='https:'&&!u.username&&!u.password}catch{return false}};
const dateLabel=value=>new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(value));
const films=['You Can See Everything','How to Train Your Dragon','Hunger Games','Avengers'];

export default function EntertainmentDigest({articles,isSaved,onSave,renderFilm}){
 const [updates,setUpdates]=useState([]),[loading,setLoading]=useState(true),[filmChart,setFilmChart]=useState(null);
 useEffect(()=>{let alive=true;fetch(import.meta.env.BASE_URL+'data/film-chart.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{if(alive&&Array.isArray(d.items)&&/^\d{4}-\d{2}-\d{2}$/.test(d.weekend))setFilmChart(d)}).catch(()=>{});return()=>{alive=false}},[]);
 const [game,setGame]=useState('all'),[limit,setLimit]=useState(12),[film,setFilm]=useState('');
 useEffect(()=>{
  let active=true;
  async function refresh(){
   try{
    const response=await fetch(import.meta.env.BASE_URL+'data/gaming.json',{cache:'no-store'});
    if(!response.ok)throw Error('Game digest unavailable');
    const result=await response.json();
    if(active&&Array.isArray(result.items))setUpdates(result.items);
   }catch{}finally{if(active)setLoading(false)}
  }
  refresh();const interval=setInterval(refresh,300000);
  return()=>{active=false;clearInterval(interval)}
 },[]);
 const ordered=useMemo(()=>{
  const older=articles.filter(a=>a.entertainmentLane==='gaming').map(a=>({...a,game:watchlist.find(g=>g.topic===a.entertainmentTopic)?.name,official:false}));
  const collected=updates.filter(valid);
  const covered=new Set(collected.map(a=>a.game));
  return [...new Map([...older.filter(a=>!covered.has(a.game)),...collected].filter(valid).map(a=>[a.url,a])).values()].sort((a,b)=>stamp(b)-stamp(a));
 },[articles,updates]);
 const chosen=ordered.filter(a=>game==='all'||a.game===game);
 const movieArticles=articles.filter(a=>a.entertainmentLane==='film'||a.entertainmentLane==='other'||(!a.entertainmentLane&&/\b(movie|film|cinema|casting|box office|premiere)\b/i.test(a.title||''))).filter(a=>!film||(a.title+' '+(a.summary||'')).toLowerCase().includes(film.toLowerCase())).sort((a,b)=>Number(b.culturalCommentary===true)-Number(a.culturalCommentary===true)||stamp(b)-stamp(a));
 return <section className="ti-entertainment">
  <section className="panel ti-film-watchlist"><h3>Film &amp; television</h3>{filmChart&&<div className="ti-current-films"><h4>Big films in US theaters</h4><p className="muted">Weekend ending {dateLabel(filmChart.weekend)} · {Date.now()-Date.parse(filmChart.weekend+'T23:59:59Z')>10*86400000?'Older snapshot, check the current chart':'National box-office chart, not local showtime availability'}</p><div className="ti-film-chart">{filmChart.items.slice(0,6).map(item=><a key={item.rank} href={'https://www.google.com/search?q='+encodeURIComponent(item.title+' showtimes Colorado Springs')} target="_blank" rel="noopener noreferrer"><span>{item.rank}</span><strong>{item.title}</strong><small>Find showtimes</small></a>)}</div><a href="https://www.boxofficemojo.com/weekend/" target="_blank" rel="noopener noreferrer">Current weekend source</a></div>}<p>Find something to watch tonight.</p><div className="ti-film-picks"><a href="https://www.google.com/search?q=movies+in+theaters+Colorado+Springs" target="_blank" rel="noopener noreferrer">Now in theaters near Colorado Springs</a><a href="https://www.boxofficemojo.com/weekend/" target="_blank" rel="noopener noreferrer">Weekend box office</a><a href="https://www.rottentomatoes.com/browse/movies_in_theaters/" target="_blank" rel="noopener noreferrer">In theaters &amp; reviews</a></div><label className="ti-game-filter">Search film articles <input type="search" value={film} onChange={e=>setFilm(e.target.value)} placeholder="Film, actor, or topic"/></label><div className="ti-film-picks">{films.map(title=><button type="button" className="small-button" key={title} aria-pressed={film===title} onClick={()=>setFilm(title)}>{title}</button>)}<button type="button" className="small-button" aria-pressed={!film} onClick={()=>setFilm('')}>All films</button></div></section>
  {movieArticles.length?<div className="news-grid">{movieArticles.map(renderFilm)}</div>:<p className="muted">No collected film updates for this selection.</p>}

  <section className="panel ti-game-watchlist"><h3>Gaming updates</h3><p>Patch notes, releases, events, and franchise news. {ordered.length} collected stories.</p>
   <div className="ti-game-sources"><strong>Following:</strong>{watchlist.map(g=><a href={g.url} key={g.name} target="_blank" rel="noreferrer">{g.name}</a>)}</div>
   <label className="ti-game-filter">Game <select value={game} onChange={e=>{setGame(e.target.value);setLimit(12)}} aria-label="Filter gaming updates"><option value="all">All games</option>{watchlist.map(g=><option key={g.name}>{g.name}</option>)}</select></label>
  </section>
  <div className="ti-game-reading-layout">
   <section className="ti-game-articles" aria-label="Gaming articles">
    <div className="ti-game-story-grid">{chosen.slice(0,limit).map(a=>{
     const item={...a,category:'Entertainment',priority:'informational'},saved=isSaved(item);
     return <article key={a.url} className="ti-game-story">
      <div className="ti-game-story-top"><span>{a.game}{a.official&&<small>Official update</small>}</span><button type="button" className={'icon-button'+(saved?' starred':'')} aria-label={(saved?'Remove saved article: ':'Save article: ')+a.title} aria-pressed={saved} onClick={()=>onSave(item)}><Star size={16} fill={saved?'currentColor':'none'}/></button></div>
      <h3><a href={a.url} target="_blank" rel="noreferrer">{displayTitle(a.title)}</a></h3>
      <div className="ti-game-meta">{a.source||'Publisher'} · {dateLabel(a.published||a.date)}</div>
      <ArticleInsight item={a} category="Entertainment" sourceLink={false}/>
     </article>
    })}</div>
    {!chosen.length&&<p className="empty-state">{loading?'Loading game updates…':'No dated updates collected for this selection yet. Check the publisher links above.'}</p>}
    {chosen.length>limit&&<button className="small-button" type="button" onClick={()=>setLimit(n=>n+12)}>Show more updates ({chosen.length-limit} remaining)</button>}
   </section>
   <BlockGarden/>
  </div>
 </section>
}
