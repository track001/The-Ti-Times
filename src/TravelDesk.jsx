import HouseholdTravel from './HouseholdTravel.jsx';
import GoogleMark from './GoogleMark.jsx';
import {consumeTravelReturn,sharedLink,familyTravelDocument} from './accountStorage.js';
import React,{useState,useEffect,useSyncExternalStore} from 'react';
import {accountStorage,getAccountSnapshot,subscribeAccount,googleAccessToken,signIn} from './accountStorage.js';
import {CHECKED_ON,AIRLINES,LOUNGES,RESOURCES,privateDocURL,tripCarriers,tripAirports,connectionAdvice} from './travelDeskData.js';
import {parseTravelText,searchTravel,searchReference} from './travelSearch.js';
import {combineTravelHits,travelFieldHref} from './travelFields.js';
import {fetchTravelDocument,resolveTravelDocumentLink} from './travelDocRefresh.js';
import {sealTravelVault,openTravelVault} from './travelVault.js';
import {localTime} from './flightTrackerLogic.js';
import TicketNotes from './TicketNotes.jsx';
import './travelDesk.css';
const Link=({url,children})=><a href={url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{children}</a>;
// Decrypted text lives in memory only, scoped to the current authenticated account.
let privateIndex={owner:null,blocks:[]},accountGeneration=0;
subscribeAccount(()=>{const a=getAccountSnapshot();if(a.state!=='signed-in'||(privateIndex.owner&&a.user?.id!==privateIndex.owner)){privateIndex={owner:null,blocks:[]};accountGeneration++}});
window.addEventListener('paper-lock',()=>{privateIndex={owner:null,blocks:[]};accountGeneration++});
window.addEventListener('pagehide',()=>{privateIndex={owner:null,blocks:[]};accountGeneration++});
const sameOwner=(owner,generation)=>getAccountSnapshot().state==='signed-in'&&getAccountSnapshot().user?.id===owner&&generation===accountGeneration;
function DocumentSearch({storageKey,owner}){
 const key=storageKey+'-travel-doc',vaultKey=storageKey+'-travel-vault';
 const [pairURL,setPairURL]=useState('')
 const [attempted,setAttempted]=useState(false)
 const live=React.useRef(false)
 useEffect(()=>{
  live.current=true
  let active=true
  sharedLink('travel').then(link=>{
   if(active&&getAccountSnapshot().user?.id===owner)setPairURL(privateDocURL(link||''))
  }).catch(()=>{})
  return()=>{active=false;live.current=false}
 },[owner])
 const [url,setURL]=useState(()=>privateDocURL(accountStorage.getItem(key)||''));
 const paired=!!pairURL&&pairURL===url
 const [vault,setVault]=useState(()=>accountStorage.getItem(vaultKey)||'');
 const [draft,setDraft]=useState(''),[edit,setEdit]=useState(!url),[status,setStatus]=useState('');
 const [query,setQuery]=useState(''),[paste,setPaste]=useState(''),[importOpen,setImportOpen]=useState(false),[index,setIndex]=useState(()=>privateIndex.owner===owner?privateIndex.blocks:[]);
 const [secret,setSecret]=useState(''),[confirmSecret,setConfirmSecret]=useState(''),[unlockSecret,setUnlockSecret]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [keepEncrypted,setKeepEncrypted]=useState(true),[refreshedAt,setRefreshedAt]=useState('');
 React.useEffect(()=>{const lock=()=>{clear();setBusy(false);setMessage('Travel search cleared after inactivity.')};window.addEventListener('paper-lock',lock);return()=>window.removeEventListener('paper-lock',lock)},[])
 React.useEffect(()=>{let active=true;const generation=accountGeneration;if(!url)resolveTravelDocumentLink(()=>sharedLink('travel'),familyTravelDocument).then(link=>{if(active&&link&&sameOwner(owner,generation)){setURL(current=>current||link);setEdit(false)}});return()=>{active=false}},[owner])
 function applyText(text){const blocks=parseTravelText(text);privateIndex={owner,blocks};setIndex(blocks)}
 function clear(){privateIndex={owner:null,blocks:[]};accountGeneration++;consumeTravelReturn(owner);setBusy(false);setAttempted(false);setRefreshedAt('');setIndex([]);setPaste('');setQuery('');setSecret('');setConfirmSecret('');setUnlockSecret('');setImportOpen(false);setMessage('Private search locked.')}
 // Back/forward caches may preserve a live React tree. Lock before a page is frozen or left.
 useEffect(()=>{const leave=()=>clear();window.addEventListener('pagehide',leave);return()=>window.removeEventListener('pagehide',leave)},[]);
 async function saveLink(e){e.preventDefault();const next=privateDocURL(draft);if(!next){setStatus('Enter a valid Google Docs link.');return}setBusy(true);try{if(await accountStorage.setItem(key,next)){clear();setURL(next);setEdit(false);setDraft('');setStatus('Private link saved.')}else setStatus('Could not save. Please retry.')}finally{setBusy(false)}}
 async function unlink(){if(!window.confirm('Remove the Google Doc link? Your encrypted vault and original document will not be deleted.'))return;setBusy(true);try{if(await accountStorage.setItem(key,'')){clear();setURL('');setEdit(true);setStatus('Link removed.')}else setStatus('Could not remove link.')}finally{setBusy(false)}}
 async function load(e){e.preventDefault();const generation=accountGeneration;if(busy||!sameOwner(owner,generation))return;const text=paste.trim();if(!text||text.length>500000){setMessage('Choose non-empty text under 500 KB.');return}
  if(keepEncrypted&&(!secret||secret.length<12||secret!==confirmSecret)){setMessage('Enter and confirm a separate passphrase of at least 12 characters.');return}
  setBusy(true);setMessage('');
  try{
   if(keepEncrypted){
    if(vault&&!window.confirm('Replace the existing encrypted vault with this document?'))return;
    const encrypted=await sealTravelVault(text,secret,owner,vaultKey);
    if(!sameOwner(owner,generation))return;
    if(!await accountStorage.setItem(vaultKey,encrypted)){setMessage('Encrypted vault was not saved. Please retry.');return}
    if(!sameOwner(owner,generation))return;
    setVault(encrypted);
   }
   applyText(text);setPaste('');setImportOpen(false);setMessage(keepEncrypted?'Encrypted vault saved and unlocked.':'Private search ready for this session.');
  }catch{setMessage('Could not prepare the private vault. Check the passphrase and browser support.')}finally{setSecret('');setConfirmSecret('');setBusy(false)}
 }
 // A search gesture reads only the partner document approved by Drive.
 useEffect(()=>{
  if(!url||attempted||busy||index.length||importOpen||!live.current)return
  const timer=setTimeout(()=>{if(consumeTravelReturn(owner))refreshDocument()},0)
  return()=>clearTimeout(timer)
 },[owner,url,attempted,busy,index.length,importOpen])
 // Manual lock clears the query, so no fetch runs until the next search.
 useEffect(()=>{
  if(vault||!url||attempted||busy||index.length||importOpen||!query.trim()||!live.current)return
  const timer=setTimeout(()=>{setAttempted(true);refreshDocument()},200)
  return()=>clearTimeout(timer)
 },[paired,attempted,busy,index.length,importOpen,!!query.trim(),url,vault])
 async function refreshDocument(){const generation=accountGeneration;if(busy||!url||!sameOwner(owner,generation))return;setAttempted(true);setBusy(true);setMessage('Reading your restricted Google Doc…');try{
 if(paired&&await resolveTravelDocumentLink(()=>sharedLink('travel'),familyTravelDocument)!==url)throw Error('Partner document access changed. Reopen Travel Information.')
 if(!live.current||!sameOwner(owner,generation))return
 const token=await googleAccessToken().catch(()=>{throw new Error('Connect read-only Google Docs, then search again. No vault passphrase is needed.');});if(!live.current||!sameOwner(owner,generation))return;const text=await fetchTravelDocument(url,token);if(!live.current||!sameOwner(owner,generation))return;applyText(text);setPaste(text);setRefreshedAt(new Date().toLocaleString());setMessage('Document ready. Search stays in this browser session.');}catch(e){if(sameOwner(owner,generation))setMessage(e.message||'Refresh failed. Your existing vault is unchanged.')}finally{if(sameOwner(owner,generation))setBusy(false)}}
 async function unlock(e){e.preventDefault();const generation=accountGeneration;if(busy||!sameOwner(owner,generation))return;setBusy(true);setMessage('');try{const text=await openTravelVault(vault,unlockSecret,owner,vaultKey);if(!sameOwner(owner,generation))return;applyText(text);setUnlockSecret('');setMessage('Vault unlocked.')}catch{setMessage('Unable to unlock. Check your passphrase.')}finally{setUnlockSecret('');setBusy(false)}}
 async function deleteVault(){if(!window.confirm('Permanently remove the encrypted travel vault from your account? Your original Google Doc will remain unchanged.'))return;setBusy(true);try{if(await accountStorage.setItem(vaultKey,'')){setVault('');clear();setMessage('Encrypted vault removed from your account.')}else setMessage('Could not remove vault. Please retry.')}finally{setBusy(false)}}
 const refs=[...AIRLINES.map(a=>({name:a.name,detail:a.program,url:a.site,search:a.name+' '+a.program+' '+a.code+' airline account login username miles membership url'})),...RESOURCES.map(([name,url])=>({name,detail:'Official website',url,search:name+' url '+(/PreCheck/i.test(name)?'known traveler ktn renewal expiration':/Global Entry/i.test(name)?'trusted traveler passid ktn renewal expiration username login password hint':/passport|driver license/i.test(name)?'identity document number renewal issuance expiration':/Priority Pass|Capital One/i.test(name)?'lounge access membership account login':/Concur/i.test(name)?'booking travel account login':'account login')}))];
 const hits=combineTravelHits(query.trim()?searchTravel(index,query):index).filter(hit=>hit.fields.length),publicHits=searchReference(refs,query);
 const officialFor=title=>title==='Global Entry'?{name:'Official Global Entry login',url:'https://ttp.dhs.gov/'}:title==='TSA PreCheck'?{name:'Official TSA PreCheck',url:'https://www.tsa.gov/precheck'}:title==='Priority Pass'?{name:'Priority Pass account',url:'https://www.prioritypass.com/'}:refs.find(r=>title.toLowerCase().includes(r.name.toLowerCase())||title.toLowerCase().includes(r.detail.toLowerCase())&&r.detail!=='Official website');
 return <section className="travel-search" aria-label="Search travel information">
  <div className="travel-search-head"><div><h3>Travel information</h3><small className="ft-muted">{index.length?'Private search ready':vault?'Encrypted vault locked':paired?'Partner document · No passphrase':'Private travel vault'}</small></div><div className="travel-search-tools">{url&&<button type="button" className="travel-refresh" onClick={refreshDocument} disabled={busy}><GoogleMark/>{paired?'Refresh shared document':'Hard refresh document'}</button>}{index.length>0&&<button type="button" className="travel-lock" onClick={clear} disabled={busy}>Lock</button>}</div></div>
  {vault&&!index.length&&<form className="travel-unlock" onSubmit={unlock}><label>Vault passphrase<input type="password" autoComplete="off" minLength={12} maxLength={256} value={unlockSecret} onChange={e=>setUnlockSecret(e.target.value)} required/></label><button disabled={busy||!unlockSecret}>Unlock search</button></form>}
  <FamilyTravelDocument key={owner}/>
  {url&&!index.length&&!vault&&<div className="ft-actions"><a href={url} target="_blank" rel="noreferrer">Open current Google Doc</a><small>Open for the latest changes. Refresh search separately after editing. Encrypted copies update only when you save.</small></div>}
  <label className="travel-search-input"><span className="sr-only">Search travel information</span><input type="search" autoComplete="off" autoCorrect="off" spellCheck={false} placeholder="Name, passport, KTN, or airline…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
  <div className="ft-actions" style={{flexWrap:'wrap'}}>{['KTN','Passport','Global Entry'].map(name=><button key={name} type="button" onClick={()=>setQuery(name)}>{name}</button>)}
  {query&&<button type="button" onClick={()=>setQuery('')}>All sections</button>}
  {!importOpen&&!index.length&&<button type="button" disabled={busy} onClick={()=>{setImportOpen(true);setKeepEncrypted(false)}}>Paste or import for this session</button>}</div>
  {importOpen&&<form className="travel-import" onSubmit={load}><p>Refresh using the linked Google Doc, paste its text, or import a .txt file. Leave saving off to search only for this session.</p>{url&&<div className="ft-actions"><Link url={url}>Open document to copy text</Link><Link url={url.replace(/\/edit$/,'/export?format=txt')}>Download .txt</Link></div>}<label>Paste travel document<textarea rows={4} autoComplete="off" autoCorrect="off" spellCheck={false} value={paste} onChange={e=>setPaste(e.target.value.slice(0,500001))}/></label><label>Or choose a text file<input type="file" accept=".txt,text/plain" onChange={async e=>{const file=e.target.files?.[0],generation=accountGeneration;e.target.value='';if(!file)return;if(file.size>500000||!/\.txt$/i.test(file.name)){setMessage('Choose a .txt file under 500 KB.');return}try{const text=await file.text();if(live.current&&sameOwner(owner,generation)){if(keepEncrypted)setPaste(text);else if(text.trim()){applyText(text);setPaste('');setImportOpen(false);setMessage('Private search ready for this session.')}}}catch{setMessage('Could not read this file.')}}}/></label><label className="ticket-confirm"><input type="checkbox" checked={keepEncrypted} onChange={e=>setKeepEncrypted(e.target.checked)}/> Save encrypted copy to my account</label>{keepEncrypted&&<><label>Create a separate passphrase (at least 12 characters)<input type="password" autoComplete="new-password" minLength={12} maxLength={256} value={secret} onChange={e=>setSecret(e.target.value)} required/></label><label>Confirm passphrase<input type="password" autoComplete="new-password" minLength={12} maxLength={256} value={confirmSecret} onChange={e=>setConfirmSecret(e.target.value)} required/></label><small>Use a long, unique passphrase. Keep the original document; use a password manager for actual passwords. The vault protects saved data, not a compromised browser.</small></>}<div className="ft-actions"><button disabled={busy||!paste.trim()}>{keepEncrypted?'Encrypt & save vault':'Load for this session'}</button><button type="button" disabled={busy} onClick={()=>{setImportOpen(false);setPaste('');setSecret('');setConfirmSecret('')}}>Cancel</button></div></form>}
  {message&&<small role="status" className="ft-muted">{message}</small>}
  {url&&!index.length&&!vault&&<div className="travel-search-tools"><button type="button" disabled={busy} onClick={()=>signIn(true,{returnToTab:true,travelDocs:true})}><GoogleMark/>{attempted?'Reconnect Google Docs':'Connect read-only Google Docs'}</button>{!index.length&&<small>Choose {getAccountSnapshot().user?.email||'your newspaper account'} and allow Google Docs access.</small>}<small>{refreshedAt?'Document refreshed '+refreshedAt:paired?'Search by name, passport, or KTN. Each partner needs read access. Results stay in memory until you lock or sign out.':'Connect read-only Google Docs to search the linked document. No copy is saved unless you encrypt it.'}</small>{refreshedAt&&paste&&<button type="button" disabled={busy} onClick={()=>{setImportOpen(true);setKeepEncrypted(true)}}>Save refreshed encrypted copy</button>}</div>}
  {url&&attempted&&!busy&&!index.length&&!importOpen&&<div><small>To search without connecting, copy the text from the original and paste it here. Lock clears the search.</small><div className="ft-actions"><Link url={url}>Open original</Link><button type="button" onClick={()=>{setImportOpen(true);setKeepEncrypted(false);setMessage('');requestAnimationFrame(()=>document.querySelector('.travel-import textarea')?.focus())}}>Paste text</button></div></div>}
  {url&&attempted&&!busy&&!index.length&&<div className="ft-actions" style={{flexWrap:'wrap'}}><button type="button" onClick={refreshDocument}><GoogleMark/>Retry document</button><details><summary><GoogleMark/>Try read-only Google Drive</summary><p>Optional read-only permission covers all Drive files. Travel search requests only the linked document as text. You can paste text instead.</p><button type="button" onClick={()=>signIn(true,{returnToTab:true,travelDocs:true,travelDrive:true})}><GoogleMark/>Allow read-only Drive access</button></details></div>}
  {index.length>0&&!query.trim()&&<><h4>Travel records</h4>
   <div className="ft-actions" style={{flexWrap:'wrap'}}>{hits.map((hit,i)=><button key={hit.title} type="button" onClick={()=>{
    const section=document.getElementById('travel-section-'+i)
    if(section){section.open=true;section.scrollIntoView({block:'start'});section.querySelector('summary')?.focus({preventScroll:true})}
   }}>{hit.title}</button>)}</div></>}
  {(query.trim()||index.length>0)&&<div className="travel-results">{index.length>0&&<span className="sr-only" role="status">{hits.length} matching travel records</span>}
   {!index.length&&!url&&<small className="ft-muted">{url?'Refresh the document or use an optional backup.':vault?'Unlock your vault for personal account details.':'Set up the vault to find personal account details.'}</small>}
   {index.length>0&&hits.map((hit,i)=><details id={'travel-section-'+i} open={query.trim()?true:undefined} className="travel-result travel-private-result" key={hit.title+i+Boolean(query.trim())}><summary>{hit.title}</summary><header>{officialFor(hit.title)&&<Link url={officialFor(hit.title).url}>{officialFor(hit.title).name}</Link>}</header><dl>{hit.fields.filter(f=>!/^note$/i.test(f.label)).map((f,j)=><div key={j}><dt>{f.label}</dt><dd>{travelFieldHref(f.label,f.value)?<Link url={travelFieldHref(f.label,f.value)}>{f.value}</Link>:f.url?<Link url={f.url}>Open {new URL(f.url).hostname}</Link>:f.value}</dd></div>)}</dl>{hit.fields.some(f=>/^note$/i.test(f.label))&&<details><summary>Additional notes</summary>{hit.fields.filter(f=>/^note$/i.test(f.label)).map((f,j)=><p key={j}>{f.value}</p>)}</details>}</details>)}
   {index.length>0&&!hits.length&&<p className="ft-muted">No matching personal details. Try the program or document name.</p>}
   {publicHits.length>0&&<details className="travel-reference-results" open={!url&&!hits.length?true:undefined}><summary>Official websites</summary>{publicHits.map(r=><div className="travel-result travel-public" key={r.name}><div><span><strong>{r.name}</strong> <small>{r.detail}</small></span><Link url={r.url}>Open</Link></div></div>)}</details>}
  </div>}
  <div className="travel-backup">

  {!vault&&!index.length&&!importOpen&&<div className="travel-setup"><p>You can save a separate encrypted copy as a backup. Only that copy needs a passphrase.</p><button type="button" onClick={()=>{setImportOpen(true);setKeepEncrypted(true)}}>Set up private travel vault</button></div>}
  {index.length>0&&<small>Use Manage vault & document to update your backup.</small>}
  </div>
  <aside className="ft-card" style={{padding:".65rem .85rem",marginBottom:".65rem"}}><strong>Booking reminder · Global Entry</strong><p style={{margin:".3rem 0",fontSize:".85rem"}}>For upcoming reservations, use the approved Global Entry PASSID as the Known Traveler Number. For existing bookings made with a valid TSA PreCheck KTN, such as the Sicily itinerary, verify with the airline rather than rebooking.</p><Link url="https://ttp.cbp.dhs.gov/dashboard">Trusted Traveler dashboard</Link></aside>
  <details className="travel-link-settings" open={!url||undefined}><summary>Manage vault & document</summary>{!url&&<p><strong>Travel Information: Flights, KTN, etc</strong><br/>Paste the shared Google Doc link below. It is saved only in your signed-in account, not in the public newspaper.</p>}<div className="ft-actions"><button type="button" disabled={busy} onClick={()=>signIn(true,{returnToTab:true,travelDocs:true})}><GoogleMark/>Connect read-only Google Docs</button>{url&&<Link url={url}>Open Google Doc</Link>}<button type="button" disabled={busy} onClick={()=>{setImportOpen(v=>!v);setKeepEncrypted(true)}}>{vault?'Update from document':'Import document'}</button>{vault&&<button type="button" disabled={busy} onClick={deleteVault}>Remove encrypted vault</button>}{url&&<button type="button" onClick={()=>setEdit(v=>!v)}>Change document link</button>}{url&&<button type="button" disabled={busy} onClick={unlink}>Unlink document</button>}</div>{edit&&<form className="travel-doc-form" onSubmit={saveLink}><label>Restricted Google Doc URL<input autoComplete="off" type="url" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="https://docs.google.com/document/d/…" required maxLength={300}/></label><button disabled={busy}>Save private link</button></form>}{status&&<small role="status">{status}</small>}</details>
 </section>
}
function TravelContents({storageKey,trips,selectedId,onSelect,onTicketSave,busy,owner}){
 const trip=trips.find(t=>t.id===selectedId)||trips[0], airlines=tripCarriers(trip), airports=tripAirports(trip);
 const risks=(trip?.flights||[]).slice(1).map((f,i)=>connectionAdvice(trip.flights[i],f)).filter(Boolean);
 return <div className="travel-desk">
 <HouseholdTravel owner={owner}><DocumentSearch storageKey={storageKey} owner={owner}/></HouseholdTravel>
 <section className="travel-trip">
 <div className="travel-section-head"><h3>Ticket & baggage</h3>{trips.length>0&&<label><span className="sr-only">Selected itinerary</span><select value={trip.id} onChange={e=>onSelect(e.target.value)}>{trips.map(t=><option key={t.id} value={t.id}>{t.name} · {t.traveler}</option>)}</select></label>}</div>
 {trip?.flights.length?<div className="travel-ticket-list">{trip.flights.map(f=><article key={f.id} className="travel-ticket-row"><div className="travel-ticket-route"><strong>{f.number} · {f.from} to {f.to}</strong><small className="ft-muted">{localTime(f.departure,f.from)}</small></div><TicketNotes flight={f} busy={busy} onSave={ticket=>onTicketSave(f,ticket)}/></article>)}</div>:<p className="ft-muted">Add a flight to see suggested ticket requirements.</p>}
 </section>
 {risks.length>0&&<details className="travel-disclosure"><summary>Connection reminders <small>{risks.length} connections</small></summary><div className="travel-disclosure-body">{risks.map((r,i)=><div className="travel-risk" key={i}><strong>{r.airport} · {Math.floor(r.gap/60)}h {Math.round(r.gap%60)}m · {r.level}</strong><p>{r.note}</p></div>)}<p className="ft-muted">Confirm through-checked bags, separate-ticket protection, and U.S. first-port customs requirements.</p><Link url="https://www.help.cbp.gov/s/article/Article-1188?language=en_US">CBP first-port entry rules</Link></div></details>}
 <details className="travel-disclosure"><summary>Airport lounges <small>{airports.length} airports</small></summary><div className="travel-disclosure-body"><p>Rest, refreshments, Wi-Fi, charging, and sometimes showers. Priority Pass access depends on membership, hours, terminal, and availability; lounges are not overnight hotels.</p><p><strong>Venture X:</strong> primary access included; additional cardholder access $125/year. Verify current guest fees and enrollment.</p><div className="ft-actions"><Link url="https://www.capitalone.com/travel/airport-lounges/lounge-access-guide/">Access rules</Link><Link url="https://www.capitalone.com/travel/airport-lounges/airports/">Find a lounge</Link><Link url="https://www.prioritypass.com/">Priority Pass</Link></div>
 {airports.map(code=><div className="travel-airport" key={code}><h4>{code}</h4>{LOUNGES[code]?LOUNGES[code].map(l=><div className="travel-lounge-row" key={l.name+l.where}><div><strong>{l.name}</strong><small>{l.where} · {l.hours} local</small><p>{l.note}</p></div><div><strong className="travel-rating">{l.rating}</strong><Link url={l.url}>Details</Link>{l.review&&<Link url={l.review}>Reviews</Link>}</div></div>):<small>No reviewed lounge listed. Check the current directory.</small>}</div>)}
 <small className="ft-muted">Ratings and published policy checked {CHECKED_ON}. Verify before travel.</small></div></details>
 <details className="travel-disclosure"><summary>Airline & loyalty websites <small>{airlines.length} airlines</small></summary><div className="travel-disclosure-body">{airlines.map(a=><div className="travel-site-row" key={a.code}><div><strong>{a.name}</strong><small>{a.program}{a.priority?' · On selected trip':''}</small></div><div className="ft-actions"><Link url={a.site}>Sign in</Link>{a.bag&&<Link url={a.bag}>Baggage</Link>}</div></div>)}</div></details>
 <details className="travel-disclosure"><summary>Travel documents & memberships</summary><div className="travel-disclosure-body travel-resource-grid">{RESOURCES.map(([name,url])=><Link key={name} url={url}>{name}</Link>)}</div></details>
 </div>;
}
export default function TravelDesk(props){const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot);if(auth.state!=='signed-in'||!auth.user?.id||auth.diningOnly||auth.helpOnly)return null;return <TravelContents key={auth.user.id} owner={auth.user.id} {...props}/>}


export function FamilyTravelDocument({guest=false}){
 const [url,setURL]=useState(null)
 const [attempt,retry]=useState(0)
 useEffect(()=>{
  let active=true
  familyTravelDocument().then(value=>{
   if(active)setURL(typeof value==='string'&&/^https:\/\/(docs|drive)\.google\.com\//.test(value)?value:'')
  }).catch(()=>{if(active)setURL('')})
  return ()=>{active=false}
 },[attempt])
 if(!url)return guest?<p>{url===null?'Checking travel access…':<button onClick={()=>{setURL(null);retry(attempt+1)}}>Retry travel document</button>}</p>:null
 return <section className="ft-card"><h3>Shared family document</h3>
 <a href={url} target="_blank" rel="noopener noreferrer">Open Travel Information in Google Drive</a>
 <p>Google Drive controls access. This link does not open anyone’s private vault or saved itineraries.</p></section>
}
