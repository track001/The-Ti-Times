import React from 'react'
import {highlights,combined} from './climbingNews.js'

export default function ClimbingTopics({sections,choose}){
 return <nav className="climb-news-nav" aria-label="Climbing news filters">
  {sections.options.map(([name,rows])=><button key={name} type="button" aria-label={name}
    aria-pressed={sections.active===name} onClick={()=>choose(name)}
    style={{'--topic':name===combined?'#a7dec6':name===highlights?'#f6c785':name==='Routesetting'?'#b9cfff':'#dabdf8'}}>
    {name}<span>{rows.length||'Tools'}</span>
  </button>)}
 </nav>
}
