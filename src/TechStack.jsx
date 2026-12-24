import React,{useEffect,useState} from 'react'
import {PanelsTopLeft,KeyRound,Cloud,Database,ShieldCheck,GitBranch,Workflow,LockKeyhole,Newspaper,Package,Globe,Terminal,SquareTerminal,ChevronLeft,ChevronRight,Play,Pause} from 'lucide-react'
import './TechStack.css'

const paths=[
 ['Save a story','What happens when you tap the star?',[
  [PanelsTopLeft,'React','You tap the star','React updates the story card and sends the bookmark to the account storage code.','A component is a reusable part of the page. The star can change without reloading the whole edition.'],
  [KeyRound,'Google OAuth','Who is saving it?','When you sign in, Google verifies your identity. Supabase Auth exchanges a short-lived code for a session. The newspaper uses that session on later saves.','OAuth handles delegated access. OpenID Connect adds identity. PKCE ties the returned code to the browser that started sign-in. Calendar access is a separate choice.'],
  [Cloud,'Supabase','Send the save request','The browser sends the bookmark and a session token to the Supabase data API. PostgREST translates the request into a database operation.','Supabase brings authentication, an API, and a hosted PostgreSQL database together. An API is the interface the newspaper calls to read or change data.'],
  [ShieldCheck,'Row security','May this account write here?','PostgreSQL checks the account against the rules for the requested row. A personal bookmark belongs to its owner. Shared features have their own rules.','Row-level security (RLS) applies inside the database. Hiding a button alone would leave the underlying data unprotected.'],
  [Database,'PostgreSQL','Find it on another device','PostgreSQL stores the bookmark with your account and newspaper. When you sign in again, My Desk loads your saved items.','Postgres is short for PostgreSQL. A table groups related records. SQL is the language used to query and update them.']
 ]],
 ['Song practice','How can I learn a phrase?',[
  [Cloud,'Source','Load a player','Spotify and YouTube handle streaming. A song link alone cannot supply the notes.','The player loads after you choose it. Spotify cue times are manual.'],
  [PanelsTopLeft,'Practice','Check the notes','Enter pitches or use an authorized audio file to estimate them. Play the phrase and follow the staff.','Chord matching treats the entered pitches as simultaneous. Timing is simplified.'],
  [Database,'Save','Reopen later','Save the link, cue times, score reference, and practice notes to the signed-in desk.','Selected audio stays local.']
 ]],
 ['Help and updates','How does a report get a reply?',[
  [Newspaper,'Feedback','Report an issue','Help includes the newspaper, current page, screen size category, and optional section with your message.','Ti can filter reports by sender, newspaper, type, and date.'],
  [Database,'Private replies','Check Help for a response','The signed-in reader can open a reply and mark it read.','The database matches the report to the submitting account. Email drafts need a separate send action.'],
  [Cloud,'Development Notes','See new announcements','Ti can publish an update to either newspaper or both. Help checks for updates while the page is visible.','A read receipt is saved for each account and announcement.'],
 ]],
 ['Publish an edition','How does a headline get to your screen?',[
  [Workflow,'GitHub Actions','Start the workflow','A schedule starts collection. Code changes can also start a build. GitHub runs the steps on a temporary machine called a runner.','The workflow file lists the jobs and their dependencies. A failed required check stops the release before publication.'],
  [LockKeyhole,'GitHub Secrets','Supply private configuration','A workflow can supply a saved credential to the step that needs it. The repository contains a reference to the secret.','Anything bundled into the newspaper can be read by visitors. Private credentials belong on the runner or server and must stay out of browser code, logs, and published files.'],
  [Newspaper,'Python','Prepare the edition','Collection scripts read sources, put articles into a common format, and remove duplicates. The result is structured data the page can read.','JSON stores fields like title, source, and link. Separating content from layout lets the same React card display each new story.'],
  [Package,'Vite','Build and check','Vite bundles React components, JavaScript, and styles into files a browser can load. Automated checks exercise the built newspaper before publication.','Playwright drives a browser through actions like opening a tab at phone width. This catches problems that a successful build alone can miss.'],
  [Globe,'GitHub Pages','Serve the newspaper','Pages delivers the public site and edition files over HTTPS. React runs in your browser and uses Supabase for account features.','Static hosting means the web server delivers prepared files. Private records stay behind the account API.']
 ]],
 ['Developer tools','How does an edit become a release?',[
  [Terminal,'Git Bash','Work at the command line','Git Bash is an optional terminal environment on Windows for running Bash commands and Git. PowerShell is another shell you can use.','A shell interprets typed commands. Git Bash is useful for Unix-style scripts. Readers need only a browser.'],
  [GitBranch,'Git','Review the change','Git tracks versions of the code. A developer reviews the differences and records related edits together in a commit.','Try reading these commands in order: git status lists changes, git diff shows unstaged edits, and git log shows commit history.'],
  [Cloud,'GitHub','Share a revision','Pushing a commit to GitHub updates the remote repository. The repository keeps code and workflow definitions together.','Git is the version control tool. GitHub hosts the repository and can run automated checks on a new revision.'],
  [Workflow,'Actions','Follow the release','The deployment workflow builds the newspaper, checks it, and publishes it to Pages. Open the publication walkthrough to follow each step.','A commit records a change. The deployment result tells you whether that revision reached the site.'],
  [SquareTerminal,'psql','Maintain the database','Database maintenance is a separate task. An authorized operator can run psql from a shell to connect to PostgreSQL and check database roles.','psql is a database client. A code rollback restores an earlier revision of the app. Recovering lost database records requires a separate database backup.']
 ]],
 ['Disaster recovery','How can a database be recovered without touching the live site?',[
  [Workflow,'GitHub Actions','Capture a recovery point','A private workflow runs a read-only backup. A backup captures data at a point in time; it does not deploy the newspaper or sign anyone in.','The first production snapshot and its integrity checks passed. Automated scheduling remains off pending the full recovery drill.'],
  [Database,'pg_dump','Make a portable archive','PostgreSQL exports the database records and definitions into a logical archive. Ordinary readers and writers can continue using the live database.','A logical archive is not a copy of every external service: provider configuration, external files, and some cluster-wide settings require separate recovery planning.'],
  [LockKeyhole,'OpenSSL','Encrypt and verify','The backup is encrypted using a public recovery certificate. The corresponding private key and passphrase stay with the owner; a checksum detects file corruption.','The downloaded production archive has passed authenticated decryption and full archive readability checks. That proves it is readable, not that a complete database has been rebuilt.'],
  [Package,'Docker / WSL 2','Isolate the recovery drill (planned)','Docker can run a disposable Supabase-compatible database in a container on a local Windows development computer. WSL 2 provides the Linux environment used by Docker Desktop.','Neither is needed to read or host the newspapers. The planned recovery container will be isolated from production and external services. A container packages software and its dependencies so an environment is repeatable.'],
  [SquareTerminal,'pg_restore','Rebuild and test (pending)','The final drill will load the archive into the isolated database, check records and permissions, and discard the temporary test environment.','Archive validation and a synthetic restoration have already passed. A real archive restoration is still pending; production is never the test target.']
 ]],
 ['Release verification','What happens before an update becomes public?',[
  [GitBranch,'Git','Review the change','A commit records the source change. The build is based on that exact revision.','The daily news collector can update public content separately from application code.'],
  [Workflow,'GitHub Actions','Run security and browser checks','The workflow runs dependency auditing, source scanning, code analysis and browser regression checks.','A passing CI run is not a proof of complete security or a native iPhone test.'],
  [Globe,'GitHub Pages','Verify the published result','The production files are published after build gates. Live checks verify public routes separately.','Account permissions, third-party APIs and backup restoration need separate verification.']
 ]]
]
export default function TechStack({account,tint,children}){
 const [tab,select]=useState(0)
 if(account.state!=='signed-in'||!account.user?.id||account.diningOnly)return children
 return <div className="sw-stack" style={{'--sw':tint}}>
  <div className="sw-tabs" role="tablist" aria-label="Technical Overview">
   {['Architecture','Tech Stack'].map((name,i)=><button key={name} type="button" role="tab" id={'sw-tab'+i} aria-controls="sw-panel" aria-selected={tab===i} tabIndex={tab===i?0:-1} onClick={()=>select(i)} onKeyDown={e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
    e.preventDefault()
    const next=e.key==='Home'?0:e.key==='End'?1:1-i
    select(next);document.getElementById('sw-tab'+next).focus()
   }}>{name}</button>)}
  </div>
  <div role="tabpanel" id="sw-panel" aria-labelledby={'sw-tab'+tab} tabIndex={0}>{tab?<Walk/>:children}</div>
 </div>
}
function Walk(){
 const [route,setRoute]=useState(0),[index,go]=useState(0)
 const [auto,play]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches)
 const [,question,steps]=paths[route]
 const [Icon,label,title,copy,detail]=steps[index]
 useEffect(()=>{
  if(!auto)return
  const timer=setInterval(()=>{if(!document.hidden)go(i=>(i+1)%steps.length)},12000)
  return ()=>clearInterval(timer)
 },[auto,steps])
 function choose(i){play(false);go((i+steps.length)%steps.length)}
 return <section className="sw-card" aria-label="Tech Stack">
  <header><h2>Tech Stack</h2><button onClick={()=>play(!auto)}>{auto?<Pause/>:<Play/>}{auto?'Pause':'Play'}</button></header>
  <div className="sw-paths">{paths.map(([name],i)=><button key={name} aria-pressed={route===i} onClick={()=>{choose(0);setRoute(i)}}>{name}</button>)}</div>
  <h3>{question}</h3>
  <div className="sw-line">{steps.map(([Glyph,name],i)=><button key={name} onClick={()=>choose(i)} aria-pressed={i===index}><span><Glyph/></span>{name}</button>)}</div>
  <article key={label} aria-live={auto?'off':'polite'}>
   <small><Icon/> {index+1} / {steps.length} · {label}</small>
   <h4>{title}</h4><p>{copy}</p>
   <details onToggle={e=>{if(e.currentTarget.open)play(false)}}><summary>Under the hood</summary><p>{detail}</p></details>
  </article>
  <footer><button onClick={()=>choose(index-1)}><ChevronLeft/>Back</button><span>{auto?'12s per step':'Paused'}</span><button onClick={()=>choose(index+1)}>Next<ChevronRight/></button></footer>
 </section>
}
