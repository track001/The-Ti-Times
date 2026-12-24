import GoogleMark from './GoogleMark.jsx';
import React,{useState,useEffect} from 'react'
import {accountStorage,getAccountSnapshot,signIn,googleAccessToken} from './accountStorage.js'
import {sections,findRows,reminders,today} from './petRecord.js'

const key='ti-pet-howie'
function read(){
 try{return JSON.parse(accountStorage.getItem(key))}catch{return null}
}
const pretty=s=>s?new Date(s+'T12:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}):'No date'
const external={target:'_blank',rel:'noreferrer'}
function Clinic({name,hours,address,phone,url}){
 return <article><strong>{name}</strong><p>{hours}</p><a href={'tel:+1'+phone.replace(/\D/g,'')}>{phone}</a> · <a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(address)} {...external}>Directions</a><p>{address}</p><a {...external} href={url}>Clinic website</a></article>
}
export default function Pets({owner}){
 const [data,set]=useState(read),[query,search]=useState(''),[note,status]=useState(''),[busy,wait]=useState(false),[now,day]=useState(today)
 useEffect(()=>{const t=setInterval(()=>day(today()),60000);return()=>clearInterval(t)},[])
 if(!data?.rows||!owner||owner!==getAccountSnapshot().user?.id)return null
 const groups=sections(data.rows),visible=findRows(groups,query),basic=groups.find(g=>/basic/i.test(g.title))?.rows||[]
 const field=k=>basic.find(r=>r[0]===k)?.[1]||'Check record'
 const {care,last,window:range,note:plan,phone}=reminders(groups,now)
 const weight=groups.find(g=>/weight/i.test(g.title))?.rows.filter(r=>/^\d/.test(r[0])).sort((a,b)=>b[0].localeCompare(a[0]))[0]
 const bookingDue=range.length>0&&Date.parse(range[0])-Date.parse(now)<=45*86400000
 const id=encodeURIComponent(data.id)
 async function refresh(){
  wait(true);status('Checking Google Sheets…')
  try{
   const token=await googleAccessToken()
   if(getAccountSnapshot().user?.id!==owner)return
   const response=await fetch('https://sheets.googleapis.com/v4/spreadsheets/'+id+'/values/'+encodeURIComponent("'Master Health Record'!A:Z"),{headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})
   if(!response.ok)throw Error()
   const {values:rows}=await response.json()
   if(!rows?.length||!sections(rows).some(g=>g.rows.some(r=>r[0]==='Name'&&/howie/i.test(r[1])))||owner!==getAccountSnapshot().user?.id)throw Error()
   const next={...data,rows,synced:today()}
   if(!await accountStorage.setItem(key,JSON.stringify(next)))throw Error()
   set(next);status('Private copy updated.')
  }catch{status('Still showing your saved copy. Connect read-only Sheets with the account that owns this file, then refresh. You can also open the original below.')}finally{wait(false)}
 }
 function jump(i){
  const el=document.getElementById('pet-section-'+i)
  if(el){el.open=true;el.scrollIntoView({block:'start'});el.querySelector('summary').focus({preventScroll:true})}
 }
 return <section className="panel pet-record" aria-label="Howie health record">
 <style>{`
 .pet-record{max-width:920px;margin:auto;overflow-wrap:anywhere}
 .pet-record .pet-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:10px}
 .pet-record article,.pet-record details{background:#15192788;border:1px solid #dfadbb55;border-radius:14px;padding:14px;margin:6px 0}
 .pet-record p{margin:.45rem 0}.pet-record h3{color:#ffcad7;margin:18px 0 6px}
 .pet-record a{color:#baddff;text-decoration:underline;display:inline-block;padding-block:6px}
 .pet-record summary{cursor:pointer;font-weight:650;min-height:32px}
 .pet-record .pet-row{padding:10px 0;border-top:1px solid #ffffff22;white-space:pre-line}
 .pet-record .pet-row small{color:#ffdcab;display:block}
 .pet-record input{padding:12px;border:1px solid #ffffff66;border-radius:12px;background:#141925;color:white;width:100%;box-sizing:border-box;font-size:16px}
 .pet-record .pet-tools{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}
 .pet-record .pet-row,.pet-record .pet-tools,.pet-record article{min-width:0;overflow-wrap:anywhere}
 .pet-record button{max-width:100%;min-height:44px;white-space:normal;padding:7px 11px}
 .pet-record details{scroll-margin-top:100px}
 `}</style>
 <small>Pets · Private record · Synced {pretty(data.synced)} · Sheet updated {data.rows[0]?.[1]}</small>
 <h2>Howie</h2><p>{field('Breed')} · Born {field('DOB')} {weight&&<>· {weight[1]} lb on {weight[0]}</>}</p>
 <h3>Emergency contacts</h3>
 <p>Allergies · {field('Allergies')}<br/>Current medications · {field('Current Medications')}</p>
 <div className="pet-grid">
 <Clinic name="Animal ER Care at VSC" hours="Emergency hospital · Open 24/7" phone="(719) 260-7141" address="5520 N Nevada Ave, Suite 150, Colorado Springs, CO 80918" url="https://www.animalercare.com/locations/animal-er-care-vsc"/>
 <Clinic name="Livewell Animal Urgent Care" hours="Urgent care · 10 AM to 8 PM daily" phone="(719) 249-8771" address="1595 E Cheyenne Mountain Blvd, Colorado Springs, CO 80906" url="https://www.livewellanimal.com/our-locations/colorado-springs-co/colorado-springs/contact/"/>
 </div>
 <label>Search Howie’s record<input type="search" autoComplete="off" spellCheck={false} placeholder="Rabies, microchip, medication, vet…" value={query} onChange={e=>search(e.target.value)}/></label>
 {!query.trim()&&<>
 <h3>Care reminders</h3>
 <article><strong>Grooming</strong> · Last visit {pretty(last)}
 {range.length>0&&<p>{now>range[1]?'Check for a newer visit':bookingDue?'Book next grooming':'Next visit window'} · {range.map(pretty).join(' to ')}</p>}
 {plan&&<p>Booking note · {plan}</p>}{phone&&<a href={'tel:'+phone.replace(/\D/g,'')}>Call groomer · {phone}</a>}</article>
 <article><strong>Vaccinations &amp; checkups</strong>
 {care.filter(r=>r.days<=30||!r.due).map(r=><p key={r.name}><span style={{color:'#ffcf9e'}}>{r.label}</span> · {r.name} · {pretty(r.due)}</p>)}
 <small>Dates come from the sheet. Check short intervals and overlapping combination vaccine names with the vet before scheduling.</small>
 <details><summary>All latest dates</summary>{care.map(r=><p key={r.name}>{r.name} · {pretty(r.due)} · {r.label}</p>)}</details></article></>}
 <h3>{query.trim()?'Search results':'Jump to a section'}</h3>
 <div className="pet-tools">{visible.map((g,i)=><button type="button" key={g.title} onClick={()=>jump(i)}>{g.title.split(' - ')[0]}</button>)}</div>
 {!visible.length&&<p role="status">No matching records. Try another name or date.</p>}
 {visible.map((g,i)=>{
 const original=groups.find(x=>x.title===g.title),headers=/^(date|received|provider)/i.test(original.rows[0]?.[0])?original.rows[0]:null
 return <details key={g.title+query} id={'pet-section-'+i} open={query.trim()?true:undefined}><summary>{g.title}</summary>
 {g.rows.filter(r=>r!==headers||query.trim()).map((row,n)=><div key={n} className="pet-row">{row.map((cell,j)=>cell&&<div key={j}>{headers?.[j]&&<small>{headers[j]}</small>}{!headers&&!j?<strong>{cell}</strong>:cell}</div>)}
 {/livewell/i.test(row[0])&&headers&&<small>Use the emergency card above for verified contact information.</small>}</div>)}</details>})}
 <div className="pet-tools"><button disabled={busy} onClick={refresh}><GoogleMark/>Refresh from Google Sheets</button><button disabled={busy} onClick={()=>signIn(true,{returnToTab:true,petSheets:true})}><GoogleMark/>Connect read-only Sheets</button><a {...external} href={'https://docs.google.com/spreadsheets/d/'+id+'/edit'}>Open master record</a></div>
 <p role="status">{note}</p><small>Search runs on your private desk copy. Refresh after sheet edits. Google grants read access to spreadsheets. This tab requests only the linked health record.</small>
 </section>
}
