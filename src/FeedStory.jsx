import React from 'react';
import {ChevronDown,Star} from 'lucide-react';
import {displayTitle} from './editorialTypography.js';
import ArticleInsight from './ArticleInsight.jsx';
import {ReadingActions} from './ReadingProgress.jsx';

// Only the daily feed uses expandable headlines. Topic pages retain their existing links.
export default function FeedStory({item,date,saved,onSave}){
 return <article className="brief-line">
  <div className="feed-story-content">
   <div className="article-meta"><span>{item.source}</span><span>{date}</span></div>
   <details className="feed-story-detail">
    <summary className="brief-headline"><span>{displayTitle(item.title)}</span><ChevronDown size={17} aria-hidden="true"/></summary>
    <div className="feed-story-synopsis"><ArticleInsight item={item}/></div>
   </details>
   <ReadingActions item={item}/>
  </div>
  <button type="button" className="icon-button" aria-label={saved?'Remove saved article':'Save article'} aria-pressed={saved} onClick={()=>onSave(item)}><Star size={17} fill={saved?'currentColor':'none'}/></button>
 </article>;
}
