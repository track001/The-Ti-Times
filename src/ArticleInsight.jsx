import {LearningSections} from './LearningSections.jsx';
import StoryConnections from './StoryConnections.jsx';
import PlainTerms from './PlainTerms.jsx';
import React from 'react';
import {StorySources,additionalStorySources} from './upgrades.jsx';
import {readingPreview} from './readingPreview.js';
import {displayProse} from './editorialTypography.js';
import {articleInsight} from './articleInsight.js';

export function InsightPreview({insight,compact=false}){
  if(!insight.preview)return <p className="muted ti-insight-preview"><strong>Article breakdown:</strong> Source details unavailable; open the original to verify.</p>;
  return <p className={'ti-insight-preview'+(compact?' ti-insight-preview-compact':'')}>
    <strong>{insight.result?'Authors report:':insight.alternate?'From '+(insight.previewSource||'another source')+':':'Article breakdown (source excerpt):'}</strong>{' '}
    {displayProse(insight.result?insight.preview:readingPreview(insight.body||insight.preview))}
    {insight.alternate&&insight.previewUrl&&<> <a href={insight.previewUrl} target="_blank" rel="noopener noreferrer">Source</a></>}
  </p>;
}
export function InsightDetails({item,insight,children,sourceLink=true}){
  const bullets=Array.isArray(item.bullets)?item.bullets:[];
  const more=insight.body&&insight.body!==insight.preview&&!bullets.length;
  const source=sourceLink&&item.url&&<a className="ti-insight-source" href={item.url} target="_blank" rel="noopener noreferrer">Read original source</a>;
  const related=additionalStorySources(item).length;
  if(!bullets.length&&!more&&!related&&!children)return source||null;
  return <details className="ti-insight-details">
    <summary>{bullets.length?'Research details':more?'More from the source':related?`Additional coverage (${related})`:'Source details'}</summary>
    <div className="ti-insight-content">
      
      {!!bullets.length&&<div><strong>Author abstract highlights</strong><ul>{bullets.map((b,i)=><li key={i}>{displayProse(b)}</li>)}</ul>{insight.category==='Research'&&<small>Preprints may not have completed peer review.</small>}</div>}
      {more&&<div><strong>More from {insight.previewSource||'the source'}</strong><p>{displayProse(insight.body)}</p></div>}

      {source}
      {children}
      {!!related&&<StorySources item={item} embedded/>}
    </div>
  </details>;
}
export function InsightContext({insight}){return <LearningSections><StoryConnections item={insight.original||insight}/><PlainTerms text={[insight.title,insight.preview,insight.context].filter(Boolean).join(' ')}/></LearningSections>;}
export default function ArticleInsight({inlineCopy,item,category,compact=false,children,sourceLink=true}){
  const insight=articleInsight(item,category);const stamp=Date.parse(item.publishedAt||item.published||item.date||'');const hours=Math.floor((Date.now()-stamp)/3600000);const age=Number.isFinite(hours)&&hours>=0?(hours<1?'Less than an hour ago':hours<24?hours+' hour'+(hours===1?'':'s')+' ago':Math.floor(hours/24)+' day'+(hours<48?'':'s')+' ago'):'';
  return <div className="ti-article-insight" style={{'--insight-accent':insight.accent}}>
    {age&&<small className="muted">{age}</small>}{inlineCopy||<InsightPreview insight={insight} compact={compact}/>}<InsightContext insight={insight}/>
    <InsightDetails item={item} insight={insight} sourceLink={sourceLink}>{children}</InsightDetails>
  </div>;
}
