import React from 'react';
import {displayProse} from './editorialTypography.js';
import {articleInsight} from './articleInsight.js';

export function InsightPreview({insight,compact=false}){
  return <p className={'ti-insight-preview'+(compact?' ti-insight-preview-compact':'')}>
    <strong>{insight.result?'Authors report:':insight.preview?'Source insight:':'Reading context:'}</strong>{' '}
    {displayProse(insight.preview||insight.context)}
  </p>;
}
export function InsightDetails({item,insight,children,sourceLink=true}){
  const bullets=Array.isArray(item.bullets)?item.bullets:[];
  return <details className="ti-insight-details">
    <summary>Why it matters & quick question</summary>
    <div className="ti-insight-content">
      <div><strong>Why it matters</strong><p>{displayProse(insight.context)}</p></div>
      {!!bullets.length&&<div><strong>Author abstract highlights</strong><ul>{bullets.map((b,i)=><li key={i}>{displayProse(b)}</li>)}</ul>{insight.category==='Research'&&<small>Preprints may not have completed peer review.</small>}</div>}
      {!bullets.length&&insight.body&&insight.body!==insight.preview&&<div><strong>More from the source</strong><p>{displayProse(insight.body)}</p></div>}
      {!insight.body&&!bullets.length&&<small>Source summary unavailable. The reading context is editorial guidance, not an additional reported finding.</small>}
      <div><strong>Think it through</strong><p>{displayProse(insight.question)}</p></div>
      {sourceLink&&item.url&&<a className="ti-insight-source" href={item.url} target="_blank" rel="noopener noreferrer">Read original source ↗</a>}
      {children}
    </div>
  </details>;
}
export default function ArticleInsight({item,category,compact=false,children,sourceLink=true}){
  const insight=articleInsight(item,category);
  return <div className="ti-article-insight" style={{'--insight-accent':insight.accent}}>
    <InsightPreview insight={insight} compact={compact}/>
    <InsightDetails item={item} insight={insight} sourceLink={sourceLink}>{children}</InsightDetails>
  </div>;
}
