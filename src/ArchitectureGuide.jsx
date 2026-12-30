import React,{useState,useEffect} from 'react'
import {Monitor,Database,Lock,BookOpen,Globe,Search,Play,Pause,ChevronRight,ChevronLeft,RotateCcw,Layers,ChevronDown} from 'lucide-react'
import './ArchitectureGuide.css'

const lessons=Object.fromEntries(`Release verification|How do we check a newspaper before publishing?|The release builds the files your browser will load, then runs security and browser checks.|Browser tests open public pages and try fictional account flows at phone, tablet, and desktop sizes.|After publishing, I can check the actual public pages. Real account permissions and external services need their own tests.
Partner sharing|Who can see a grocery edit?|You tick an item off your shared list.|Your session tells the database which account is making the change.|The database checks membership in the household that owns this row.|The updated item belongs to that shared list. A private note stays on your desk.
Anonymous analytics|What does a visit count reveal?|You open a public topic.|Your privacy choice determines whether counting can run.|The counter sends the approved topic and visit flags without your account token.|The database adds to the day’s totals.|The owner can read the totals. They don’t identify which article you personally read.
Edition|How does a headline reach the front page?|A publisher makes a headline and link available.|A Python script gathers stories and filters repeated links.|GitHub Actions runs the collection and release steps on a schedule or a change.|Vite prepares the React app and its assets for browsers.|GitHub Pages serves the published files.|Your browser turns those files into the edition you can read.
Google sign-in|How does the paper know which desk to open?|You choose Google sign-in.|Google confirms your identity through Supabase Auth.|The app receives a session. Think of it as temporary proof of who signed in.|Database rules check which saved records that account can read.
Account save|Where does a bookmark go?|You choose Save on a story.|The app attaches proof of your signed-in session to the request.|The database checks ownership and stores the link under your account and newspaper.
Password Bank|Where do your passwords live?|You open the shortcut on My Desk.|The shortcut takes you to Bitwarden. It does not ask for a master password.|You unlock your vault in Bitwarden. The newspaper does not receive its contents.
Vaults|What travels to storage when you lock a note?|You write a private entry in the browser.|Your browser turns the entry into unreadable ciphertext using your vault key.|The account stores the encrypted copy. Keep your passphrase safe so you can reopen it.
Calendar & tasks|Why can I sign in but still need calendar permission?|You open your schedule or task list.|Google asks separately for access to connected services. Signing in alone only identifies you.|Calendar access lets the paper display events from a connected calendar.|Tasks uses its own permission to read lists or update a task. It works independently of Calendar.|Your desk shows the results from each service. If access expires, reconnect the affected service.
Recipe shopping|How does a recipe become a shopping list?|You open a recipe and choose the ingredients you need.|The recipe supplies the ingredient names. Skip anything already in your kitchen.|The list checks for existing entries before adding missing ingredients for both partners.
Meal plan|When does dinner become a calendar event?|Choose a restaurant, date, and time.|Saving together makes the plan available to your household.|The calendar link prepares a draft. You decide whether to save the event in Google Calendar.
Competitions|How does a climbing event reach both desks?|Open a competition card.|Check the organizer, schedule, and links before choosing what to share.|A shared watch item lets your partner follow the event with you.
Flight tracker|How do public alerts and personal flights fit together?|You select a trip in the tracker.|The app checks your signed-in session before requesting restricted data.|The tracker combines permitted trip details with flight and airport information.|Your browser draws the route. Seeing the map does not publish your itinerary.
Whiteboard gallery|Who sees a sketch when I save it?|You open a drawing and choose where to save it.|Your browser draws strokes on a canvas. Exporting creates a separate file.|The app checks which account is saving the artwork.|A private save belongs to your gallery. Posting a copy is a separate sharing choice.
Career|Why might an opening be missing?|An employer publishes a role on its hiring site.|The collector reads available listings. A source may return only some pages.|The career section ranks jobs by fit. Job Watch also searches direct employer listings.|Look at the source status and open the employer page if results are partial.|Saving a role puts the link on your own desk.
Learning|Which parts of a practice session are saved?|You pick a lesson or exercise.|The activity runs in your browser and responds to your choices.|Network Studio simulates packets locally. Its labels can remain in this browser after sign-out.|Supported progress records belong to your account. Local exercise state can have a different lifetime.
Reading & reflection|Can someone else see my reading notes?|Open a public reading.|Add your own reflection separately from the published article.|Your saved material is associated with your account. Sharing an article link leaves your reflection behind.
Garage|What happens when I research a vehicle?|Open the Garage and choose a vehicle.|Use the catalog and recall references to research that model.|Your session identifies whose profile to update.|The saved vehicle and notes belong to your account.
Reader discovery|What happens when I replay the tour?|Open Help to find a feature or revisit the tour.|Replay walks through the features separately from first-visit completion.|You can report confusing steps through Help for an administrator to review.
Human Element readings|How are new readings selected?|Publishers provide dated articles.|The section focuses on psychology and relationships.|The collector checks freshness and removes repeats.|You can read the selection without publishing any personal reflections.
Arcade|How can a game pick up where I left off?|Choose a game and start a run.|The browser draws each frame and tracks the current game state.|Signing in identifies the player for supported saves.|A saved run can be restored for that account. A leaderboard entry is a different record.
Course desk|Why might a course link ask for access?|Open a course resource in the reader.|The reader loads pages in batches. Google Drive checks access when you use its preview.|Personal study records belong to your account. Saving a link cannot grant permission to the original document.`.split('\n').map(line=>{
 const [name,...copy]=line.split('|')
 return [name,copy]
}))
const accents=['#89dfff','#ffbad3','#96e4ca','#e0bbff','#ffd18d']
const glyphs=[Monitor,Lock,Database,BookOpen,Globe]
function layer(name){
 if(/privacy|session|identity|bitwarden|password|encrypted|boundaries|admin/i.test(name))return 1
 if(/shared|desk|private|totals|household|counter|analytics/i.test(name))return 2
 if(/build|source|hosting|automation|collector|calendar|tasks|weather|travel/i.test(name))return 4
 if(/learning|reading|studio|winterim|arcade|career|jane street/i.test(name))return 3
 return 0
}
function Mark({name}){
 const Icon=glyphs[layer(name)]
 return <Icon size={17} aria-hidden="true"/>
}
const sections=['On screen','Access & privacy','Stored data','Study & play','Services & publishing']
const groups=[
 ['Accounts & privacy',['Google sign-in','Account save','Password Bank','Vaults','Anonymous analytics']],
 ['Planning together',['Partner sharing','Recipe shopping','Meal plan','Calendar & tasks','Competitions','Flight tracker']],
 ['Reading & practice',['Edition','Career','Learning','Course desk','Human Element readings','Reading & reflection']],
 ['Tools & discovery',['Whiteboard gallery','Garage','Reader discovery','Arcade','Release verification']]
]
export default function ArchitectureGuide({nodes:baseNodes,flows:baseFlows,accent}){
 const nodes=[...baseNodes,['Release build','Static build and security gates','GitHub builds the release using pinned workflow versions and checks dependencies, source files, and code.'],['Browser validation','Viewport and account fixtures','Automated browser tests check phone, tablet, and desktop layouts, along with simulated sign-in flows.'],['Published release','Live checks and limits','Checking the published pages is a separate step. A fictional account test cannot verify a real Google sign-in or external service.'],['Recent integrations','December 24 feature inventory',"News & Trends separates reported events, opinions and social discussion. Flight Tracker organizes trips by person and leg; private travel search is distinct from public flight status. Pets provides structured health information for authorized readers. Gallery separates exhibitions from funnies and watched shorts. Weather scenes, the falling-blocks game and toolbelt operate in the browser; private saves require account access."]];
 const flows=[...baseFlows,['Release verification',[baseNodes.length,baseNodes.length+1,baseNodes.length+2]]];
 const [mode,setMode]=useState(0),[step,setStep]=useState(0),[playing,play]=useState(false)
 const [query,search]=useState(''),[selected,select]=useState(null)
 const [topic,path]=flows[mode], [name,subtitle,detail]=nodes[path[step]]
 const [question,...copy]=lessons[topic]
 const short=topic==='Whiteboard gallery'&&path.length===3?[copy[0],copy[2],copy[3]]:topic==='Learning'&&path.length===3?[copy[0],copy[1],copy[3]]:copy
 const hits=nodes.filter(row=>row.join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 const go=i=>{play(false);setStep((i+path.length)%path.length)}
 useEffect(()=>{
  if(!playing)return
  const id=setTimeout(()=>{if(step===path.length-1)play(false);else setStep(step+1)},8500)
  return ()=>clearTimeout(id)
 },[playing,step,path.length])
 return <div className="ag" style={{'--ink':accent}}>
  <div className="ag-intro"><p>Pick something you do in the newspaper and follow it one step at a time. These are practice examples, so they won’t send requests or change your account.</p><a href={import.meta.env.BASE_URL+'privacy.html#access'}>Security &amp; Privacy</a></div>
  <div className="ag-stage">
   <div className="ag-head">
    <label className="ag-pick"><Layers size={17}/> <select aria-label="Choose a trace" value={topic} onChange={e=>{setMode(flows.findIndex(f=>f[0]===e.target.value));play(false);setStep(0)}}>
     {groups.map(([group,names])=><optgroup key={group} label={group}>{names.filter(n=>flows.some(f=>f[0]===n)).map(n=><option key={n}>{n}</option>)}</optgroup>)}
    </select><ChevronDown size={16}/></label>
    <span>Step {step+1} of {path.length}</span>
   </div>
   <h3>{question}</h3>
   <div className="ag-path" role="group" aria-label="Trace steps">{path.map((id,i)=>{
    const label=nodes[id][0]
    return <button key={i} style={{'--tone':accents[layer(label)]}} aria-pressed={i===step} onClick={()=>go(i)}><Mark name={label}/><span>{label}</span></button>
   })}</div>
   <article className="ag-explain" key={topic+step} style={{'--tone':accents[layer(name)]}} aria-live={playing?'off':'polite'}>
    <strong>{name}</strong><p>{short[step]}</p>
    <details onToggle={e=>{if(e.currentTarget.open)play(false)}}><summary>Technical details</summary><h4>{subtitle}</h4><p>{detail}</p></details>
   </article>
   <div className="ag-controls">
    <button onClick={()=>go(step-1)}><ChevronLeft/>Previous</button>
    <button className="ag-play" onClick={()=>{if(!playing&&step===path.length-1)setStep(0);play(!playing)}}>{playing?<Pause/>:<Play/>}{playing?'Pause':'Run trace'}</button>
    <button onClick={()=>go(step+1)}>Next<ChevronRight/></button>
    <button onClick={()=>go(0)} aria-label="Reset" title="Reset"><RotateCcw/></button>
   </div>
  </div>
  <div className="ag-head ag-library"><h3>Subsystem inventory</h3><label><Search size={16}/><input type="search" aria-label="Search subsystems" placeholder="Find a tool or term" value={query} onChange={e=>{search(e.target.value);select(null)}}/></label></div>
  <p className="ag-hint">Open any part of the system to see what it does and why it is there.</p>
  {!hits.length&&<p>No matches. Try “session”, “calendar”, or “desk”.</p>}
  {sections.map((label,i)=>{
   const rows=hits.filter(n=>layer(n[0])===i)
   return rows.length?<section className="ag-group" key={label} style={{'--tone':accents[i]}}>
    <h4>{label}</h4>
    <div className="ag-grid">{rows.map(([title,sub,body])=><details key={title} open={selected===title} onToggle={e=>{
     if(e.currentTarget.open){select(title);play(false)}
     else select(v=>v===title?null:v)
    }}>
     <summary><strong>{title}</strong><span>{sub}</span><ChevronDown size={15}/></summary>
     <p>{body}</p>
    </details>)}</div>
   </section>:null
  })}
 </div>
}
