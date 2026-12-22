import ThinkThrough from './ThinkThrough.jsx';
import PlainTerms from './PlainTerms.jsx';
import React from 'react';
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
  const related=(item.sourceCount||item.sources?.length||0)>1;
  if(!bullets.length&&!more&&!related)return source||null;
  return <details className="ti-insight-details">
    <summary>{bullets.length?'Research details':more?'More from the source':'Additional coverage'}</summary>
    <div className="ti-insight-content">
      
      {!!bullets.length&&<div><strong>Author abstract highlights</strong><ul>{bullets.map((b,i)=><li key={i}>{displayProse(b)}</li>)}</ul>{insight.category==='Research'&&<small>Preprints may not have completed peer review.</small>}</div>}
      {more&&<div><strong>More from {insight.previewSource||'the source'}</strong><p>{displayProse(insight.body)}</p></div>}

      {source}
      {children}
    </div>
  </details>;
}
export function InsightContext({insight}){return <><details className={'article-why'+(insight.contextIsInferred?' article-inferred':'')}><summary><strong>{insight.contextIsInferred?'Why it matters (educated guess)':'Why it matters (source-supported)'}:</strong></summary><p>{displayProse(insight.context)}</p>{insight.contextIsInferred&&<small className="article-inference-note">The available source does not establish this significance directly. This is an editorial interpretation.</small>}</details><ThinkThrough title={insight.title} id={insight.id} question={insight.question} context={insight.context} answer={insight.answer}/><PlainTerms text={[insight.title,insight.preview,insight.context].filter(Boolean).join(' ')}/></>;}
export default function ArticleInsight({item,category,compact=false,children,sourceLink=true}){
  const insight=articleInsight(item,category);const stamp=Date.parse(item.publishedAt||item.published||item.date||'');const hours=Math.floor((Date.now()-stamp)/3600000);const age=Number.isFinite(hours)&&hours>=0?(hours<1?'Less than an hour ago':hours<24?hours+' hour'+(hours===1?'':'s')+' ago':Math.floor(hours/24)+' day'+(hours<48?'':'s')+' ago'):'';
  return <div className="ti-article-insight" style={{'--insight-accent':insight.accent}}>
    {age&&<small className="muted">{age}</small>}<InsightPreview insight={insight} compact={compact}/><InsightContext insight={insight}/>
    <InsightDetails item={item} insight={insight} sourceLink={sourceLink}>{children}</InsightDetails>
  </div>;
}
