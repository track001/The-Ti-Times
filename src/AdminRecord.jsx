import React from 'react'
import {ChevronDown} from 'lucide-react'
import {parseFeedbackContext} from './feedbackContext.js'
import './adminRecord.css'
export const paperName=paper=>({ti:'Ti Times',solafliy:'Solafliy Times'}[paper]||'Not recorded')
export const tones={Bug:'#ffab9c',Idea:'#f9d78f',Question:'#a4d9ff',Fix:'#f5b5cf',Feature:'#f9d78f','Feature request':'#f9d78f',Security:'#e5b6ff',Testing:'#9bd9ff',Progress:'#9ae0c1',Design:'#e6b9fa',General:'#bbc9df',Critical:'#ff9b9b',Open:'#ffdc99',Resolved:'#a5e1b8',Completed:'#a5e1b8',New:'#ffdc99',Reviewed:'#a5e1b8',Unreviewed:'#ffdc99',Watchlist:'#f8c07b',Blocked:'#ff9b9b','Admin / developer':'#bcaaf7','Approved member':'#a5e1b8','Travel link only':'#a4d9ff','Unrecognized account':'#ffb78f'}
export const Badge=({value})=><span className="admin-chip" style={{'--chip-tone':tones[value]||tones.General}}>{value}</span>
export const Field=({label,value})=><span className="admin-field"><small>{label}</small><strong>{value||'Not recorded'}</strong></span>
export function DevRecord({report,author,category,tags=[],setup=false,children}){
 const context=setup?{page:'Encrypted setup',section:report.section,device:''}:report.category==='Dev note'?{page:'Private progress note',section:report.section,device:''}:parseFeedbackContext(report.section)
 const status=setup?'Completed':report.done?'Resolved':'Open'
 const date=new Date(report.created_at)
 return <details className="admin-record dev-record">
 <summary>
 <span className="admin-record-top"><span className="admin-person"><small>Submitted by</small><strong>{author}</strong></span><ChevronDown className="admin-chevron" size={17} aria-hidden="true"/></span>
 <span className="admin-badges"><Badge value={category}/><Badge value={status}/>{tags.filter(v=>v!==category&&v!==status).map(v=><Badge value={v} key={v}/>)}</span>
 <span className="admin-context"><Field label="Newspaper" value={paperName(report.paper)}/><Field label="Page" value={context.page}/><Field label="Specific section" value={context.section}/>{context.device&&<Field label="Screen" value={context.device}/>}</span>
 <span className="admin-message"><small>Message</small><span className="admin-preview">{report.message||'No message recorded'}</span></span>
 <time className="admin-time" dateTime={Number.isFinite(+date)?date.toISOString():undefined}>{Number.isFinite(+date)?date.toLocaleString('en-US',{timeZone:'America/Denver',dateStyle:'medium',timeStyle:'short'})+' MT':'Time not recorded'}</time>
 </summary>
 <div className="admin-expanded"><h4>Full message</h4><p className="admin-full-message">{report.message}</p>{children}</div>
 </details>
}
