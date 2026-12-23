import React from 'react'
import {Megaphone} from 'lucide-react'
import {developmentNotes} from './developmentNotes.js'
import './developmentNotes.css'

const formatDay=day=>new Intl.DateTimeFormat('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(day+'T00:00:00Z'))

export function HelpUpdateLabel(){
 return developmentNotes.length>0?<span className="help-update-label"><Megaphone aria-hidden="true" size={14}/> Updates</span>:null
}

export default function DevelopmentNotes(){
 const notes=[...developmentNotes].sort((a,b)=>b.date.localeCompare(a.date))
 if(!notes.length)return null
 return <section className="development-notes" aria-labelledby="development-notes-title">
  <h4 id="development-notes-title"><Megaphone size={16} aria-hidden="true"/> Development Notes</h4>
  <div className="development-notes-list">
   {notes.map(note=><article key={note.id} className="development-note">
    <div className="development-note-heading"><h5>{note.title}</h5><time dateTime={note.date}>{formatDay(note.date)}</time></div>
    <p>{note.message}</p>
   </article>)}
  </div>
 </section>
}
