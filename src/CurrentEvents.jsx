import PlainTerms from './PlainTerms.jsx';
import {currentQuestion} from './plainLanguage.js';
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
  watch: {color:'#a9c9ee', label:'Developing · Monitor'}
};
const context = {
  policy: 'Public decisions can shape budgets, regulation, civil liberties, and government services. Check whether a measure is proposed, passed, or implemented before drawing conclusions.',
  diplomacy: 'Diplomatic developments can shape international cooperation, trade, and civilian relief. Watch for confirmed decisions and implementation.',
  humanitarian: 'Civilian needs and aid access help explain the international response, including relief funding and regional cooperation.',
  disaster: 'Emergency response and recovery can influence local services, travel, and infrastructure. Refer to official local guidance for practical decisions.',
  security: 'Regional developments can affect diplomatic priorities, trade, and travel. Public reporting alone does not establish an individual threat or predict escalation.',
  watch: 'Follow confirmed changes and their practical policy or community implications; one headline is not a forecast.'
};
function storyContext(story){
  if(story.whyItMatters)return story.whyItMatters;
  const title=story.title||'';
  if(story.kind==='policy'){
    if(/\bveto\b|override/i.test(title))return 'The development illustrates the balance between Congress and the presidency. An override concerns legislative authority and oversight; follow the text of the measure and any legal challenges for its practical effects.';
    if(/\bbudget\b|\bfunding\b|appropriations|shutdown/i.test(title))return 'Federal funding decisions can influence government services, public-sector employment, research, and contracts. Distinguish temporary funding, proposals, and enacted spending.';
    if(/surveillance|privacy|intelligence/i.test(title))return 'The development concerns the balance between security, privacy, and government oversight. Watch which safeguards and requirements are actually enacted.';
    if(/tariff|trade/i.test(title))return 'Trade policy can influence consumer prices, supply chains, and relations with trading partners. Check effective dates and exemptions before assuming a local impact.';
    if(/supreme court|court ruling/i.test(title))return 'Court decisions can clarify how government powers and rights are applied. Read the ruling and its scope before drawing broader conclusions.';
  }
  return context[story.kind]||context.watch;
}
const validLink = value => { try {return new URL(value).protocol === 'https:';} catch {return false;} };

export default function CurrentEvents({saved=[],onSave}) {
  const [data,setData] = useState(null);
  const [failed,setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(import.meta.env.BASE_URL + 'data/current-events.json', {cache:'no-cache'})
      .then(response => {if(!response.ok) throw new Error('Feed unavailable'); return response.json();})
      .then(value => {if(!Array.isArray(value.stories)) throw new Error('Invalid feed'); if(alive) setData(value);})
      .catch(() => {if(alive) setFailed(true);});
    return () => {alive = false;};
  }, []);
  const now = Date.now();
  const stories = (data?.stories || []).filter(story => validLink(story.url) && Number.isFinite(Date.parse(story.published)) && now - Date.parse(story.published) <= 7 * DAY && Date.parse(story.published) <= now + DAY).slice(0,3);
  const fresh = data?.updated && now - Date.parse(data.updated) < 2 * DAY && data.status !== 'retained';
  return <section aria-label="Current events" style={{maxWidth:1000,margin:'16px auto 28px'}}>
    <header style={{marginBottom:16}}>
      <h2 style={{margin:'0 0 6px'}}>Current Events</h2>
      <p style={{margin:'0 0 8px',opacity:.85}}>A concise look at United States policy, Middle East developments, and international affairs. Up to three distinct stories, with context rather than speculation.</p>
      <p className="muted" style={{fontSize:12,margin:0}}>Morning and evening editions · {data?.updated ? 'Last collected: ' + dateLabel(data.updated) : 'Awaiting feed'}</p>
    </header>
    {data && !fresh && <p className="panel" role="status" style={{padding:12,fontSize:13}}>The latest refresh is unavailable or delayed. Recent reports are shown with their original dates.</p>}
    {failed ? <p className="panel" role="status">Current Events is temporarily unavailable. Check back after the next edition.</p> : !data ? <p role="status">Loading the briefing…</p> : !stories.length ? <p className="panel" role="status">No recent qualifying reports are available. Check original sources for the latest reporting.</p> : <div style={{display:'grid',gap:12}}>
      {stories.map(story => {
        const tone = tones[story.kind] || tones.watch;
        const item={...story,category:"Current Events",priority:"informational"};const starred=saved.some(a=>sameDeskURL(a.url,story.url));
        return <article className="panel ti-reading-card" key={story.url} style={{margin:0,padding:"16px 18px","--insight-accent":tone.color}}>
          <div style={{display:'flex',gap:'6px 14px',flexWrap:'wrap',alignItems:'center',fontSize:12,marginBottom:8}}>
            <strong style={{color:tone.color}}>{tone.label}</strong>
            <span className="muted">{story.region}</span>{onSave&&<button className={'icon-button '+(starred?'starred':'')} style={{marginLeft:'auto'}} aria-label={starred?'Remove saved article':'Save article'} aria-pressed={starred} onClick={()=>onSave(item)}><Star size={17} fill={starred?'currentColor':'none'}/></button>}
          </div>
          <h3 className="current-story-title" style={{fontSize:'1.1rem',lineHeight:1.4,margin:'0 0 8px'}}>{displayTitle(story.title)}</h3>
          <div className="current-events-context" style={{padding:'10px 12px',background:tone.color+'10',border:'1px solid '+tone.color+'33',borderRadius:9,margin:'10px 0 12px'}}><strong style={{color:tone.color,fontSize:13}}>Why It Matters</strong><BiggerPicture story={story}/></div>
          <div className="article-question"><strong>Think it through:</strong> {currentQuestion(story.kind)}</div><PlainTerms text={story.title+' '+(story.summary||'')}/><div style={{display:'flex',flexWrap:'wrap',alignItems:'baseline',gap:'8px 16px',fontSize:13}}>
            <span className="muted">{story.source} · {dateLabel(story.published)}</span>
            <a href={story.url} target="_blank" rel="noopener noreferrer">Read source</a>
          </div>
        </article>;
      })}
    </div>}
    <p className="muted" style={{fontSize:12,lineHeight:1.6,marginTop:16}}>Editorial labels describe the subject of a report, not a personal safety assessment. Publication dates and original sources are provided. Open the source for the full context.</p>
  </section>;
}

function BiggerPicture({story}){
 const topic=story.title+' '+(story.summary||'')
 const analysis=[
 [/chip exports?|semiconductor|export restrictions/i,'Chip rules can put U.S. security goals at odds with suppliers’ access to overseas markets.','Which chips need a license, and will trading partners adopt the same controls?'],
 [/Gaza|West Bank/i,'Military operations and civilian protection are competing pressures on ceasefire negotiations.','Do mediators secure a pause or safer access for relief workers?'],
 [/Ukraine|Ukrainian|Kyiv/i,'Damage to civilian infrastructure puts pressure on both local recovery efforts and allies funding repairs.','Are allies committing equipment and funding, or only voicing support?'],
 [/tariff|sanction|trade deal/i,'Countermeasures can spread a dispute to companies and consumers outside the countries involved.','Which industries get exemptions, and when do the rules take effect?'],
 [/election|ballot/i,'An election can shift the balance of power even if the head of government stays in office.','Who can form a governing majority once results are certified?'],
 [/court|judge|veto/i,'The dispute tests which branch of government can set or block policy.','Does the decision take effect immediately, or is it paused for review?'],
 [/budget|funding|shutdown/i,'Funding deadlines give lawmakers leverage over which services continue.','Is this a temporary extension or a full spending agreement?'],
 [/ceasefire|truce|peace talks/i,'Negotiators need an agreement the parties can monitor and enforce.','Who verifies compliance if either side reports a breach?'],
 [/flood|earthquake|wildfire|evacuation/i,'Damaged transport links can delay aid even after funding is approved.','Which routes and services have reopened?'],
 [/aid|famine|displacement|refugee/i,'Access and border rules can matter as much as the volume of aid pledged.','Can local agencies confirm deliveries reached people?']
 ].find(([re])=>re.test(topic))
 const linked=(story.responses||[]).filter(x=>validLink(x.url)&&x.title&&x.source)
 const social=linked.find(x=>x.label==='Online discussion')
 const official=linked.filter(x=>x!==social)
 const pick=social?[...official.slice(0,1),social]:official.slice(0,2)
 const summary=story.summary&&!/^A (?:United States policy or government|diplomatic|civilian or humanitarian|significant emergency|regional security)/i.test(story.summary)?story.summary:''
 const fallback={policy:'Which vote or rule would change how this works in practice?',security:'Are neighboring governments changing their policies or offering mediation?',diplomacy:'Which commitments include deadlines?',humanitarian:'What help has actually reached people?',disaster:'Which essential services are still disrupted?'}
 return <ul style={{margin:'5px 0',paddingInlineStart:19,lineHeight:1.45,fontSize:14}}>
 {summary&&pick.length<2&&<li>{displayProse(summary)} <a href={story.url} target="_blank" rel="noreferrer">{story.source}</a></li>}
 <li>{analysis?.[1]||displayProse(storyContext(story)).split(/(?<=\.) /)[0]}</li>
 {!summary&&!pick.length&&<li>Regional focus · {story.region}. Follow <a href={story.url} target="_blank" rel="noreferrer">{story.source}’s reporting</a> for confirmed developments.</li>}
 {pick.map(x=><li key={x.url}><b>{x.label}</b> · <a href={x.url} target="_blank" rel="noreferrer">{x.title}</a> ({x.source}{x===social?', not a poll':''})</li>)}
 <li><b>Watch for</b> · {analysis?.[2]||fallback[story.kind]||'What action follows the announcement?'}</li>
 </ul>
}
