import React from 'react';
import {Pencil,Music2,Check} from 'lucide-react';
import './dailyGameShelf.css';
const accents={Queens:'#c3a8ef',Wordle:'#94c68d',Travle:'#84c9b0',Krillion:'#e8bc69'};
export default function DailyGameShelf({games,isComplete,onToggle,openWhiteboard,openPiano,paper='ti',busy=false,message=''}) {
 const creative=paper==='ti'?'#e9a8b8':'#e8bc69';
 const tools=[{name:'Whiteboard',source:'Creative tools',description:'Sketch, plan, or draw together.',Icon:Pencil,action:openWhiteboard,label:'Open whiteboard'},{name:'Piano',source:'Music practice',description:'Play keys, read music, and explore chords.',Icon:Music2,action:openPiano,label:'Open piano'}];
 return <div className={'daily-shelf daily-shelf--'+paper}>
 <div className="daily-shelf-grid">
 {games.map(g=><article className="daily-shelf-card" key={g.name} style={{'--shelf-accent':accents[g.name]||creative}}>
 <div className="daily-shelf-icon"><span aria-hidden="true">{g.symbol}</span><img src={'https://www.google.com/s2/favicons?domain_url='+encodeURIComponent(g.url)+'&sz=128'} alt="" loading="lazy" onError={e=>{e.currentTarget.style.display='none'}}/></div>
 <h3>{g.name}</h3><small>{g.source}</small><p>{g.description}</p>
 <div className="daily-shelf-actions"><a href={g.url} target="_blank" rel="noopener noreferrer">Play</a><button type="button" disabled={busy} aria-pressed={!!isComplete(g.name)} onClick={()=>onToggle(g.name)}>{isComplete(g.name)?<><Check size={14}/> Completed</>:'Mark complete'}</button></div>
 </article>)}
 {tools.filter(t=>t.action).map(({name,source,description,Icon,action,label})=><article key={name} className="daily-shelf-card" style={{'--shelf-accent':name==='Whiteboard'?'#83c9d8':'#e1be78'}}><div className={'daily-shelf-icon tool-mark tool-mark-'+name.toLowerCase()} aria-hidden="true">{name==='Whiteboard'?<span className="board-mark"><b/><i/><em/></span>:<span className="keys-mark">{[0,1,2,3,4].map(i=><i key={i}/>)}</span>}</div><h3>{name}</h3><small>{source}</small><p>{description}</p><div className="daily-shelf-actions"><button type="button" onClick={action}>{label}</button></div></article>)}
 </div>{message&&<p role="status" className="daily-shelf-message">{message}</p>}</div>
}
