// Shared, pure validation and matching for browser alert preferences and the scheduled server.
export const FREQUENCIES=[15,60,120,1440];
export const FREQUENCY_LABELS={15:'As found (up to every 15 min)',60:'Hourly digest',120:'Every 2 hours',1440:'Daily digest'};
export const LOCATION_OPTIONS=['Colorado Springs','Denver metro','Seattle metro','Chicago metro','Remote'];
export const ROLE_OPTIONS={
 ti:['Cybersecurity','Information security','Cyber analyst','Security engineer','ISSO','Technical writer','Technical documentation','Software developer','Frontend developer','Systems engineer','Systems engineering','Mission analyst'],
 solafliy:['Electrical engineer','Digital signal processing','DSP','RF engineer','FPGA','ASIC','Hardware engineer','Embedded engineer','Design verification','Signal processing','New graduate engineer','Electronics engineer']
};
export const EXCLUDE_OPTIONS=['Senior','Staff engineer','Principal','Director','Manager','Recruiter','Intern','Sales'];
const tidy=(s)=>String(s??'').trim().replace(/\s+/g,' ');
export const parseLines=(s)=>String(s??'').split(/[\n;]/).map(tidy).filter(Boolean);
function boundedList(value,max,min=0){
 if(!Array.isArray(value)||value.length>max)return null;
 if(value.some(x=>typeof x!=='string'||tidy(x).length<2||tidy(x).length>85))return null;
 const map=new Map();for(const x of value){const t=tidy(x);map.set(t.toLowerCase(),t)}
 const result=[...map.values()];return result.length>=min?result:null;
}
export function normalizePreferences(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const roles=boundedList(value.roles,12,1),locations=boundedList(value.locations,10,1),exclude=boundedList(value.exclude,16,0);
 if(!roles||!locations||!exclude||!FREQUENCIES.includes(value.interval))return null;
 return {roles,locations,exclude,interval:value.interval};
}
const words=s=>String(s??'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').match(/[a-z0-9]+/g)||[];
const stateWords={co:'colorado',wa:'washington',il:'illinois',ca:'california',ny:'new york',tx:'texas',va:'virginia',ma:'massachusetts',fl:'florida',az:'arizona',or:'oregon',ut:'utah',nm:'new mexico',md:'maryland',dc:'dc'};
const locationWords=s=>words(s).flatMap(w=>words(stateWords[w]||w));
const aliases={
 'cybersecurity':['cybersecurity','cyber security','cyber defense','cyber analyst','cyber engineer','cyber operations','cyber incident'],
 'infosec':['infosec','information security','information systems security','information system security'],
 'information security':['information security','information systems security','information system security','infosec'],
 'isso':['isso','information systems security officer','information system security officer'],
 'dsp':['dsp','digital signal processing','signal processing'],
 'digital signal processing':['digital signal processing','dsp','signal processing'],
 'rf engineer':['rf engineer','radio frequency engineer'],
 'frontend developer':['frontend developer','front end developer','frontend engineer','front end engineer'],
 'technical documentation':['technical documentation','technical writer','technical editor'],
 'systems engineer':['systems engineer','system engineer','systems engineering'],
 'systems engineering':['systems engineer','system engineer','systems engineering'],
 'electrical engineer':['electrical engineer','electrical engineering']
};
const termMatch=(t,ts)=>ts.includes(t)||(t==='cyber'&&ts.includes('cybersecurity'))||(t==='engineer'&&ts.some(x=>x==='engineers'||x==='engineering'))||(t==='senior'&&ts.includes('sr'))||(t==='junior'&&ts.includes('jr'))||(t==='intern'&&ts.some(x=>x==='interns'||x==='internship'||x==='internships'));
function titlePhrase(title,query){
 const ts=words(title),k=words(query).join(' '),variants=aliases[k]||[k];
 return variants.some(v=>{const q=words(v);return q.length&&q.every(t=>termMatch(t,ts))});
}
const metros={
 'denver metro':{state:'colorado',cities:['denver','broomfield','boulder','littleton','lakewood','arvada','westminster','centennial','englewood','highlands ranch','lone tree','thornton','commerce city','greenwood village','aurora','golden','northglenn','parker'],ambiguous:['lakewood','westminster','centennial','englewood','thornton','aurora','golden','parker','littleton']},
 'seattle metro':{state:'washington',cities:['seattle','bellevue','redmond','kirkland','renton','bothell','everett','kent','tukwila','issaquah','sammamish','lynnwood','woodinville','mountlake terrace','mercer island'],ambiguous:['bellevue','redmond','kirkland','kent','everett','renton']},
 'chicago metro':{state:'illinois',cities:['chicago','evanston','skokie','schaumburg','naperville','oak brook','aurora','arlington heights','des plaines','rosemont','elk grove village','downers grove','lisle','wheeling','northbrook','glenview'],ambiguous:['aurora','rosemont','wheeling','lisle']},
 'colorado springs metro':{state:'colorado',cities:['colorado springs','monument','fountain','manitou springs','security widefield','falcon'],ambiguous:['monument','fountain','falcon']}
};
const allStates=new Set(Object.values(stateWords).flatMap(x=>words(x)));
function locationMatch(job,query){
 const input=words(query).join(' ');
 if(input==='anywhere'||input==='any location')return true;
 const segments=String(job.location||'').split(/[;|\n]/).map(s=>s.trim()).filter(Boolean);
 if(input==='remote'){
  const s=[job.location,job.workplace].filter(Boolean).join(' ');
  return words(s).includes('remote')&&!/\b(?:not|non|no)[ -]+remote\b|\bremote\s+not\b/i.test(s);
 }
 if(input==='hybrid')return words([job.location,job.workplace].join(' ')).includes('hybrid');
 const metro=metros[input];
 if(metro)return segments.some(segment=>{
  const tokens=locationWords(segment),explicit=tokens.some(t=>allStates.has(t)),right=tokens.includes(metro.state);
  if(explicit&&!right)return false;
  return metro.cities.some(city=>{const cityTokens=words(city);return cityTokens.every(t=>tokens.includes(t))&&(right||!metro.ambiguous.includes(city))});
 });
 const desired=locationWords(query);
 return desired.length>0&&segments.some(segment=>{const tokens=locationWords(segment);return desired.every(t=>tokens.includes(t))});
}
export function matchesPreferences(job,preferences){
 if(!job?.title||!preferences)return false;
 return preferences.roles.some(r=>titlePhrase(job.title,r))&&!preferences.exclude.some(x=>titlePhrase(job.title,x))&&preferences.locations.some(l=>locationMatch(job,l));
}
export function defaultPreferences(site){
 return {
  roles:site==='ti'?['Cybersecurity','Information security','Cyber analyst','Security engineer','ISSO','Technical writer','Technical documentation','Software developer','Frontend developer','Systems engineer','Mission analyst']:['Electrical engineer','Digital signal processing','DSP','RF engineer','FPGA','ASIC','Hardware engineer','Embedded engineer','Design verification','Electronics engineer'],
  locations:['Colorado Springs','Denver metro','Seattle metro',...(site==='solafliy'?['Chicago metro']:[])],
  exclude:site==='ti'?['Recruiter','Sales','Intern','Director']:['Senior','Staff engineer','Principal','Director','Manager','Recruiter','Sales'],
  interval:120
 };
}
// Digest queue is bounded. Pending count and IDs are retained across source outages and failed pushes.
export function queueDigest(oldIDs,oldSince,newIDs,interval,lastSent,now){
 const ids=[...new Set([...(oldIDs||[]),...(newIDs||[])])].slice(0,1500);
 const since=ids.length?(oldIDs?.length&&oldSince?oldSince:now):null;
 const nowMs=Date.parse(now),wait=interval*60000;
 const due=ids.length>0&&(interval===15||nowMs-Date.parse(since)>=wait)&&(!lastSent||nowMs-Date.parse(lastSent)>=wait);
 return {ids,since,due};
}
