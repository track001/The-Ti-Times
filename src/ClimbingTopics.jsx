import React from 'react'
import {Mountain,Trophy,Wrench,Film} from 'lucide-react'
import './climbingNavigation.css'
import {highlights,combined} from './climbingNews.js'

export default function ClimbingTopics({sections,choose}){
 const icons={[combined]:Mountain,[highlights]:Trophy,Routesetting:Wrench,'Culture & media':Film}
 return <nav className="climb-news-nav" aria-label="Climbing news filters">
  {sections.options.map(([name,rows])=>{const Icon=icons[name]||Mountain;return <button key={name} type="button" aria-label={name}
    aria-pressed={sections.active===name} onClick={()=>choose(name)}
    style={{'--topic':name===combined?'#a7dec6':name===highlights?'#f6c785':name==='Routesetting'?'#b9cfff':'#dabdf8'}}>
    <Icon className="climb-nav-icon" aria-hidden="true"/><span className="climb-nav-label">{name}</span><span className="climb-nav-count">{rows.length||'Tools'}</span>
  </button>})}
 </nav>
}
