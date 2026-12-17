import React,{useState,useEffect} from 'react';
import {Star,ExternalLink,MapPin,Briefcase} from 'lucide-react';
const regions=[['CO','Colorado Springs & Front Range'],['WA','Seattle & Puget Sound'],['IL','Chicago metro'],['REMOTE','Remote · United States']];
const tracks=['All specialties','Cybersecurity / InfoSec','Technical documentation','Software / Front-end','Systems / Test','IT / Infrastructure'];
export function specialty(job){if(job.track)return job.track;const t=job.title||'';return /routesett|climb|gym coach/i.test(t)?'Climbing industry':/technical writ|documentation|technical editor/i.test(t)?'Technical documentation':/cyber|infosec|information security|information assurance|isse|isso|rmf|security analyst/i.test(t)?'Cybersecurity / InfoSec':/software|front.end|web dev|application dev|programmer|computer scientist/i.test(t)?'Software / Front-end':/systems eng|test|qa|verification|mission analyst|integration/i.test(t)?'Systems / Test':'IT / Infrastructure'}
const tierOrder={recommended:0,verify:1,stretch:2,watch:3};
const dayStamp=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver'}).format(new Date());
export function fit(job){
 const score=Number(job.score)||0,cat=specialty(job),cl=(job.clearance||[]).join(' ');
 const years=(job.experience||[]).map(x=>Number(String(x).match(/\d+/)?.[0])).filter(Number.isFinite);
 const required=Number.isInteger(job.requiredYears)?job.requiredYears:years.length?Math.max(...years):null;
 const early=/\b(entry.level|junior|associate|early career|engineer i|analyst i|developer i)\b/i.test(job.title||'');
 let band=job.fitBand;
 if(!band){
   const stretch=(!early&&/\b(senior|sr\.?|principal|staff|lead|manager|director)\b/i.test(job.title))||/\bpolygraph\b/i.test(cl)||(required!==null&&(required>=4||(cat==='Software / Front-end'&&required>=3)));
   band=stretch?'stretch':job.leadType==='directory'||job.leadType==='indexed'||required===null?'verify':score>=78?'recommended':'verify';
 }
 const label={recommended:'Recommended · review & apply',verify:'Check fit / listing',stretch:'Stretch opportunity',watch:'Industry watch'}[band]||'Review fit';
 return {band,score:Math.min(score,band==='stretch'?64:band==='verify'?75:96),label,color:band==='recommended'?'#8ccdb3':band==='stretch'||band==='verify'?'#d8ad73':'#a9b8d9'};
}
const urgency=(job,today)=>job.deadline?Math.max(0,8-Math.ceil((Date.parse(job.deadline)-Date.parse(today))/86400000)):0;
const inRegion=(j,r)=>j.state===r||j.states?.includes(r);
const listingRank=(j)=>j.leadType==='directory'?2:j.leadType==='indexed'?1:0;
export const rankJobs=(jobs,{climbing=false}={})=>{
 const seen=new Set(),today=dayStamp();
 return (jobs||[])
 .filter(j=>j.title&&j.url&&(specialty(j)==='Climbing industry')===climbing&&j.leadType!=='directory'&&(!j.deadline||j.deadline>=today)&&
 (climbing||(!(j.fitCautions||[]).some(f=>/Senior or leadership|Recent-graduate eligibility/i.test(f))&&!(Number.isInteger(j.requiredYears)&&(j.requiredYears>=5||(specialty(j)==='Software / Front-end'&&j.requiredYears>=3))))))
 .map(j=>({...j,state:j.state==='REMOTE'||(/\bremote\b|home.based|fully virtual/i.test(j.workplace||j.location||'')&&!/hybrid|no remote|on.site/i.test(j.workplace||j.location||''))?'REMOTE':j.state}))
 .sort((a,b)=>(tierOrder[fit(a).band]??3)-(tierOrder[fit(b).band]??3)||listingRank(a)-listingRank(b)||(fit(b).score+urgency(b,today)*.5)-(fit(a).score+urgency(a,today)*.5)||String(b.posted||b.checked||'').localeCompare(String(a.posted||a.checked||''))||a.title.localeCompare(b.title))
 .filter(j=>{const key=[j.company,j.title,j.state].join('|').toLowerCase();if(seen.has(j.url)||seen.has(key))return false;seen.add(j.url);seen.add(key);return true});
};
const css=`.career-board{display:grid;gap:18px}.career-board h2,.career-board h3{margin:0}.career-controls{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.career-controls button[aria-pressed=true]{border-color:#ef9299;color:#f5c5ca;background:#ef92991a}.career-region{display:grid;gap:10px}.career-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px}.career-card{background:rgba(22,20,26,.94);border:1px solid #ef929930;border-radius:12px;min-width:0;padding:14px;display:flex;flex-direction:column;gap:9px}.career-card h3{font-size:16px;line-height:1.35;margin:0}.career-card p{margin:0;font-size:12px;line-height:1.45}.career-card .job-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.career-card .fit-label{font-size:10px;font-weight:650;letter-spacing:.02em}.career-card .job-location{display:flex;gap:5px;align-items:flex-start;color:#e7c6c9}.career-card .job-company{font-size:12px;opacity:.82}.career-card .job-pay{font-weight:700;font-size:15px;color:#dfc39b}.career-card .job-tags{display:flex;flex-wrap:wrap;gap:5px}.career-card .job-tags span{font-size:11px;padding:3px 6px;border-radius:5px;border:1px solid #b6a2b733;color:#dacbda}.career-card .job-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:auto;flex-wrap:wrap}.career-card details{font-size:12px}.career-card summary{cursor:pointer;color:#f0bbbf}.career-card details p{margin:7px 0;overflow-wrap:anywhere}.career-card .job-apply{display:inline-flex;align-items:center;gap:5px;background:#ef92991a;border:1px solid #ef929955;padding:7px 9px;border-radius:6px;text-decoration:none;color:#f4c8ce;font-size:12px}.career-card .job-star{background:transparent;border:1px solid #d1ab6b55;border-radius:6px;padding:6px;color:#e7c581;line-height:0}.career-card .job-star[aria-pressed=true]{background:#d1ab6b22}.career-card .job-date{font-size:10px;opacity:.65}.career-card .job-detail-list{padding-left:18px;margin:5px 0;line-height:1.5}.career-card .job-detail-list li{margin:4px 0}.career-card .job-source{overflow-wrap:anywhere}.career-card .job-fit-note{border-left:2px solid #e7c58166;padding-left:9px;color:#d8c6ab}.career-card details[open]{padding-top:4px;border-top:1px solid #9993}.career-board .career-note{font-size:12px;opacity:.8}.career-link-list{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.career-link-list a{font-size:12px;padding:5px 8px;border:1px solid #9994;border-radius:6px}.career-region-title{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.career-filters select{max-width:100%;padding:7px}.career-climb{border-top:1px solid #9994;padding-top:18px}.job-rank{display:flex;align-items:center;gap:7px;font-size:11px;color:#c5b4be;margin-bottom:7px}.job-rank b{font:700 18px/1 var(--mono);padding:4px 6px;border:1px solid #8885;border-radius:6px;color:#e3d3dd}.job-rank[data-priority=high] b{color:#a6d9bd;background:#8ccdb31b;border-color:#8ccdb374}.job-rank[data-priority=high] span{color:#a6d9bd}.career-priority-key{padding:9px 12px;border-left:2px solid #d98999;background:#d9899910}.career-region-title small{margin-left:auto;white-space:nowrap}.career-region-title h3{font-size:17px}.career-board .career-card{content-visibility:auto;contain-intrinsic-size:auto 210px}
/* Match the compact rose-accented masthead without shifting the job grid. */
.career-card{transition:background .2s,border-color .2s,box-shadow .2s}
.career-card:hover,.career-card:focus-within{border-color:#e9a8b8;background:rgba(30,23,32,.97);box-shadow:0 0 16px #d9899948}
.career-board .career-resource-panel{margin:0;padding:20px 23px}
.career-resource-panel>summary{cursor:pointer;font-size:16px;font-weight:600;line-height:1.5}
.career-resource-panel .career-resource-note{margin:5px 0 0;font-size:12px;line-height:1.6;opacity:.85}
.career-resource-panel .career-link-list{gap:7px;margin-top:12px}
.career-resource-panel .career-link-list a{display:inline-flex;align-items:center;gap:3px;font:500 12px/1.3 'DM Sans',sans-serif;color:#edc0cb;border:1px solid #d989995c;border-radius:6px;padding:5px 9px;background:#d9899909;text-decoration:none;transition:box-shadow .2s,border-color .2s,background .2s}
.career-resource-panel .career-link-list a svg{flex-shrink:0;margin-left:1px}
.career-resource-panel .career-link-list a:hover,.career-resource-panel .career-link-list a:focus-visible,.career-card .job-apply:hover,.career-card .job-apply:focus-visible{border-color:#e9a8b8;background:#d989991a;box-shadow:0 0 12px #d9899940;text-decoration:none}
.career-card .job-apply{transition:box-shadow .2s,border-color .2s,background .2s}
@media(max-width:600px){.career-board .career-resource-panel{padding:15px}}
@media(prefers-reduced-motion:reduce){.career-card,.career-resource-panel .career-link-list a,.career-card .job-apply{transition:none}}
`;
export function JobCard({job,saved=[],toggle,compact=false,rank=null}){
 const f=fit(job),isGym=specialty(job)==='Climbing industry',active=saved.some(x=>x.url===job.url),source=job.source||'Employer listing (check original)';
 let host='';try{host=new URL(job.url).hostname}catch{}
 return <article className="career-card"><div className="job-top"><div>{rank!==null&&<div className="job-rank" data-priority={rank<=3&&f.band==='recommended'?'high':rank<=6?'medium':'low'}><b>{String(rank).padStart(2,'0')}</b><span>{isGym?rank<=3?'Worth a look':'Industry watch':f.band==='recommended'?rank<=3?'Apply first':'Strong match':f.band==='stretch'?'Stretch · lower priority':'Verify before applying'}</span></div>}<div className="fit-label" style={{color:isGym?'#d8ad73':f.color}}>{isGym?'Industry watch':f.label+' · '+f.score+'/100'}</div><h3>{job.title}</h3><div className="job-company">{job.company}</div></div>{toggle&&<button className="job-star" aria-label={(active?'Remove saved job: ':'Save job: ')+job.title} aria-pressed={active} onClick={()=>toggle(job)}><Star size={18} fill={active?'currentColor':'none'}/></button>}</div>
 <p className="job-location"><MapPin size={14}/>{job.location}</p><p className="job-pay">{job.salary||'Pay not disclosed'}</p>
 <div className="job-tags"><span>{specialty(job)}</span>{job.workplace&&<span>{job.workplace}</span>}{(job.skills||[]).slice(0,2).map(s=><span key={s}>{s}</span>)}</div>
 {job.deadline&&<p style={{color:'#e7c581'}}>Apply by {job.deadline}</p>}
 <details><summary>{compact?'Role details':'Company, requirements & source'}</summary>
 <p><strong>Company:</strong> {job.company}{job.companyAbout?' · '+job.companyAbout:''}</p><p>{job.about||'Read the original job description.'}</p>
 {job.reviewNote&&<p className="job-fit-note">{job.reviewNote}</p>}
 {(job.fitCautions||[]).length>0&&<p className="job-fit-note"><strong>Check:</strong> {job.fitCautions.join(' · ')}</p>}
 <p><strong>Experience:</strong> {(job.experience||[]).join(' · ')||'Not extracted — review original'}</p><p><strong>Clearance:</strong> {(job.clearance||[]).join(' · ')||'Not stated'}</p>
 {!!job.requirements?.length&&<><p><strong>Posting requirements:</strong></p><ul className="job-detail-list">{job.requirements.map((x,i)=><li key={i}>{x}</li>)}</ul></>}
 {!!job.preferredExperience?.length&&<p><strong>Preferred experience:</strong> {job.preferredExperience.join(' · ')}</p>}
 <p><strong>Skills mentioned:</strong> {(job.skills||[]).join(', ')||'Review employer posting'}</p>
 <p className="job-source"><strong>Source:</strong> {source}{host?' · '+host:''}{job.posted?' · Posted '+job.posted:''}</p>
 </details><div className="job-actions"><a className="job-apply" href={job.url} target="_blank" rel="noreferrer">{job.leadType==='directory'?'Find listing':job.leadType==='indexed'?'Verify & apply':'Review & apply'} <ExternalLink size={12}/></a><span className="job-date">{job.verified?'Lead '+job.verified:job.checked?'Checked '+job.checked:'Confirm availability'}</span></div></article>;
}
export function CareerStyles(){return <style>{css}</style>}
const employerLinks=[['SAIC COS','https://jobs.saic.com/search/jobs/in/colorado-springs'],['Leidos COS','https://careers.leidos.com/search/cfm15/colorado-springs/jobs'],['Leidos Keyport','https://careers.leidos.com/search/cfm15/keyport/jobs'],['Peraton','https://careers.peraton.com/'],['GDIT','https://www.gdit.com/careers/'],['CACI','https://careers.caci.com/'],['Booz Allen','https://careers.boozallen.com/'],['Northrop Grumman','https://www.northropgrumman.com/careers'],['Lockheed Martin','https://www.lockheedmartinjobs.com/'],['BAE Systems','https://jobs.baesystems.com/'],['HII','https://careers.hii.com/'],['Amentum','https://www.amentumcareers.com/'],['Motorola Solutions','https://motorolasolutions.wd5.myworkdayjobs.com/Careers'],['USAJOBS','https://www.usajobs.gov/'],['ClearanceJobs','https://www.clearancejobs.com/']];
const gymLinks=[['Climbing Business Journal jobs','https://climbingbusinessjournal.com/jobs/'],['Access Fund','https://www.accessfund.org/about/careers'],['CityROCK','https://climbcityrock.com/about-us'],['Gripstone','https://gripstonecs.com/'],['Pure Bouldering','https://www.pureboulderinggym.com/contact'],['Seattle · Vertical World','https://seattle.verticalworld.com/contact-us/work-for-us/'],['Seattle / Tacoma · Edgeworks','https://edgeworksclimbing.com/jobs.html'],['Movement','https://movementgyms.com/'],['Colorado Springs · SCC','https://springsclimbingcenter.com/employment'],['Chicago · First Ascent','https://faclimbing.com/careers/'],['Seattle · Bouldering Project','https://recruiting.paylocity.com/Recruiting/Jobs/All/a4c8b97e-2408-43e4-afe5-cb6cc33e299d']];
const regionSearch={CO:'Colorado Springs, CO',WA:'Seattle, WA',IL:'Chicago, IL',REMOTE:'Remote',All:'United States'};
const roleSearch={'All specialties':'cybersecurity technical writer systems engineer junior','Cybersecurity / InfoSec':'cyber security analyst security+','Technical documentation':'technical writer documentation specialist','Software / Front-end':'junior frontend developer','Systems / Test':'associate systems test engineer','IT / Infrastructure':'IT support network analyst'};
function ResourcePanel({title,description,links}){
 return <details className="panel career-resource-panel"><summary>{title}</summary><p className="career-note career-resource-note">{description}</p><div className="career-link-list">{links.map(([name,url])=><a key={url} href={url} target="_blank" rel="noreferrer">{name}<ExternalLink size={12} aria-hidden="true"/></a>)}</div></details>;
}
function BoardSearchLinks({region,track,query}){
 const location=regionSearch[region]||'United States',keywords=query.trim()||roleSearch[track]||roleSearch['All specialties'],q=encodeURIComponent(keywords),l=encodeURIComponent(location);
 const links=[
 ['LinkedIn','https://www.linkedin.com/jobs/search/?keywords='+q+'&location='+l+(region==='REMOTE'?'&f_WT=2':'')],
 ['Indeed','https://www.indeed.com/jobs?q='+q+'&l='+l],
 ['Glassdoor','https://www.glassdoor.com/Job/jobs.htm?sc.keyword='+q+'&locKeyword='+l],
 ['Handshake','https://app.joinhandshake.com/stu/postings'],
 ['ClearanceJobs','https://www.clearancejobs.com/jobs?keywords='+q+'&location='+l],
 ['ZipRecruiter','https://www.ziprecruiter.com/jobs-search?search='+q+'&location='+l],
 ['USAJOBS','https://www.usajobs.gov/Search/Results?k='+q+'&l='+l],
 ['Remotive','https://remotive.com/remote-jobs'],
 ['Adzuna','https://www.adzuna.com/search?q='+q+'&where='+l]
 ];
 return <ResourcePanel title="Search additional job boards" description={<>Open targeted searches for {location}. These boards may require sign-in or restrict automatic collection; searches are not counted as verified job leads.</>} links={links}/>;
}
export function CareerBoard({saved=[],toggle}){
 const [data,D]=useState(null),[error,E]=useState(false),[region,R]=useState('All'),[track,T]=useState('All specialties'),[query,Q]=useState(''),[view,V]=useState('location');
 useEffect(()=>{let live=true;fetch(import.meta.env.BASE_URL+'data/careers.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>live&&D(d)).catch(()=>live&&E(true));return()=>{live=false}},[]);
 const all=rankJobs(data?.jobs),matches=j=>(region==='All'||inRegion(j,region))&&(!query||[j.title,j.company,j.location,...(j.skills||[])].join(' ').toLowerCase().includes(query.toLowerCase()));
 const filtered=all.filter(j=>matches(j)&&(track===tracks[0]||specialty(j)===track));
 const groups=view==='location'?regions.filter(([v])=>region==='All'||v===region).map(([v,n])=>[v,n,filtered.filter(j=>inRegion(j,v))]):tracks.slice(1).filter(t=>track===tracks[0]||t===track).map(t=>[t,t,filtered.filter(j=>specialty(j)===t)]);
 const climb=rankJobs(data?.jobs,{climbing:true}).filter(matches);
 const climbGroups=view==='location'?regions.filter(([v])=>v!=='REMOTE'&&(region==='All'||region===v)).map(([v,n])=>[v,n,climb.filter(j=>inRegion(j,v))]):[['climb','Climbing industry',climb]];
 const renderGroup=([id,name,allRows],gym=false)=>{
   const rows=allRows.slice(0,10);
   return <section className="career-region" key={id}><div className="career-region-title">{view==='location'?<MapPin size={17}/>:<Briefcase size={17}/>}<h3>{name}</h3><small className="muted">{rows.length} of up to 10</small></div>{rows.length?<div className="career-grid">{rows.map((job,i)=><JobCard key={job.url} rank={i+1} job={job} saved={saved} toggle={toggle}/>)}</div>:<p className="muted">{error?'Career data unavailable.':data?'No matching individual postings currently collected.':'Waiting for career data.'}</p>}</section>;
 };
 return <section className="career-board"><CareerStyles/><div><h2>Career opportunities</h2><p className="career-note">Ranked for early-career cyber, technical documentation, DoD contracting, systems/test and junior development. Every group has its own top ten; listings are ranked by fit, source confidence and imminent deadlines.</p><p className="career-note">Last collection: {data?.updated?String(data.updated).slice(0,10):error?'Unavailable':'Loading…'} {data?.total?' · '+data.checked+'/'+data.total+' source queries reached':''}</p>{data?.collectionNote&&<p className="career-note">{data.collectionNote}</p>}</div>
 <div className="career-controls" aria-label="Group job opportunities"><button className="small-button" aria-pressed={view==='location'} onClick={()=>V('location')}>By location</button><button className="small-button" aria-pressed={view==='specialty'} onClick={()=>V('specialty')}>By specialty</button></div>
 <div className="career-controls">{[['All','All locations'],...regions].map(([v,n])=><button key={v} className="small-button" aria-pressed={region===v} onClick={()=>R(v)}>{n}</button>)}</div><div className="career-controls career-filters"><select aria-label="Filter by specialty" value={track} onChange={e=>T(e.target.value)}>{tracks.map(t=><option key={t}>{t}</option>)}</select><input aria-label="Search career opportunities" placeholder="Search employer, title, skill…" value={query} onChange={e=>Q(e.target.value)}/></div>
 <p className="career-note career-priority-key"><strong>01–03</strong> highest priority · <strong>04–06</strong> next choices · <strong>07–10</strong> lower priority. Apply-first labels require a strong fit; verify and stretch roles are clearly marked. No padding with generic search pages.</p>
 {groups.map(g=>renderGroup(g))}
 <BoardSearchLinks region={region} track={track} query={query}/>
 <section className="career-climb career-region"><h3>Routesetting & climbing gym compensation</h3><p className="career-note">Separate industry watch: routesetting, coaching, gym operations and published pay. Rankings prioritize relevant setting and coaching work, not salary guesses.</p>{climbGroups.map(g=>renderGroup(g,true))}<ResourcePanel title="Climbing employer & industry boards" description="Explore employer directories, gym career pages and routesetting opportunities. Confirm availability and compensation at the original source." links={gymLinks}/></section>
 <ResourcePanel title="Employer boards & contract research" description="Explore employer careers, contract awards and federal job boards. Confirm location, clearance and contract status at the original source." links={[...employerLinks,['USAspending','https://www.usaspending.gov/'],['SAM.gov','https://sam.gov/'],['DoD awards','https://www.defense.gov/News/Contracts/']]}/></section>;
}
export function SavedJobs({saved,toggle,openCareer}){return <section><CareerStyles/><div className="brief-top"><h2>Saved career opportunities ({saved.length})</h2><button className="small-button" onClick={openCareer}>Explore Career ›</button></div>{saved.length?<div className="career-grid">{saved.map(job=><JobCard key={job.url} job={job} saved={saved} toggle={toggle}/>)}</div>:<p className="empty-state">Star a role in your briefing or Career to save it here.</p>}</section>}

