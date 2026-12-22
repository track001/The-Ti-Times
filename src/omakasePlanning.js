const days=['sun','mon','tue','wed','thu','fri','sat']
const dateTag=/\b\d{4}-\d\d-\d\d\b/
const clock=new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',weekday:'short'})
function applies(text,day){
 const ranges=[...text.toLowerCase().matchAll(/\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\b(?:\s*(?:-|–|—|to)\s*(sun|mon|tue|wed|thu|fri|sat)[a-z]*\b)?/g)]
 if(!ranges.length)return true
 return ranges.some(([,a,b=a])=>(day-days.indexOf(a)+7)%7<=(days.indexOf(b)-days.indexOf(a)+7)%7)
}
function windows(text){
 const minutes=(h,m,p)=>(Number(h)%12+(p==='PM'?12:0))*60+Number(m||0)
 const times=text.replace(dateTag,'').replace(/to close\b/i,'to midnight').toUpperCase().replace(/NOON/g,'12 PM').replace(/MIDNIGHT/g,'12 AM').replaceAll('.','')
 return [...times.matchAll(/\b(\d{1,2})(?::(\d\d))?\s*(AM|PM)?\s*(?:–|-|—|TO)\s*(\d{1,2})(?::(\d\d))?\s*(AM|PM)\b/g)].map(([label,h,m,p,j,n,q])=>{
  const end=minutes(j,n,q)||1440
  const start=minutes(h,m,p||(minutes(h,m,q)>end?'AM':q))
  return {label,start,end}
 }).filter(w=>w.end>w.start)
}
export const coloradoDate=now=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver'}).format(now)
export function service(hours='',promotion='',now=new Date(),planDate='',planTime=''){
 // A UTC afternoon always falls on the same calendar day in Denver.
 if(planDate)now=new Date(planDate+'T19:00:00Z')
 const parts=Object.fromEntries(clock.formatToParts(now).map(p=>[p.type,p.value]))
 const date=[parts.year,parts.month,parts.day].join('-'),day=days.indexOf(parts.weekday.toLowerCase()),time=planTime?Number(planTime.slice(0,2))*60+Number(planTime.slice(3,5)):parts.hour*60+Number(parts.minute)
 const entries=(hours||'').split(/[·;\n]|\. +(?=Closed)/i).filter(s=>!/happy hour/i.test(s))
 const special=entries.filter(s=>s.includes(date))
 const regular=entries.filter(s=>!dateTag.test(s)&&(/closed/i.test(s)||windows(s).length))
 const today=special.length?special:regular.filter(s=>applies(s,day))
 const shifts=today.flatMap(windows).sort((a,b)=>a.start-b.start)
 const live=w=>time>=w.start&&time<w.end
 const closed=today.some(s=>/closed/i.test(s))||(!today.length&&regular.some(s=>windows(s).length))
 const next=shifts.find(w=>time<w.start)
 let warning=''
 if(closed)warning='Closed today'
 else if(shifts.length&&!shifts.some(live)){
  warning='Closed for the day'
  if(next){
   const minutes=String(next.start%60).padStart(2,'0')
   warning='Closed now. Next service starts at '+(Math.floor(next.start/60)%12||12)+':'+minutes+(next.start<720?' AM':' PM')
  }
 }else if(/nightly at/i.test(hours)){
  const last=[...hours.matchAll(/(\d+):(\d+) PM/gi)].at(-1)
  warning=last&&time>(Number(last[1])%12+12)*60+Number(last[2])?'Last seating has passed':'Timed seatings only. Check availability.'
 }
 else if(!shifts.length)warning='Confirm today’s hours before going.'
 if(special.length)warning=[warning,'Special hours today',...special].filter(Boolean).join(' · ')
 else if(['01-01','07-04','12-24','12-25','12-31'].includes(date.slice(5))||(parts.month==='11'&&day===4&&parts.day>=22&&parts.day<=28))warning=[warning,'Holiday hours may differ. Check with the restaurant.'].filter(Boolean).join(' · ')
 if(/^Shop /i.test(hours))warning=['Shop hours only. Confirm omakase separately.',warning].filter(Boolean).join(' ')
 const offers=(promotion||'').split(/[·;\n]/).map(s=>s.trim()).filter(s=>s&&!/^(none|n\/a|not recorded)$/i.test(s)).map(text=>{
  const active=!warning&&(!dateTag.test(text)||text.includes(date))&&applies(text,day)&&windows(text).some(live)
  return {text,active:(!planDate||!!planTime)&&active,appliesToday:(!dateTag.test(text)||text.includes(date))&&applies(text,day)}
 })
 const seatingText=!special.length&&/^Nightly at /i.test(hours)?hours.replace(/^Nightly at /i,''):''
 const seatings=[...seatingText.matchAll(/(\d{1,2})(?::(\d{2}))?/g)].map(([,h,m])=>(Number(h)%12+12)*60+Number(m||0))
 const shift=shifts.find(live)
 const open=(!!shift||!!planTime&&seatings.includes(time))&&!closed&&!warning.includes('Holiday hours')&&!/^Shop /i.test(hours)
 const until=open&&shift?((Math.floor(shift.end/60)%12||12)+':'+String(shift.end%60).padStart(2,'0')+(shift.end%1440<720?' AM':' PM')):null
 const uncertain=warning.includes('Holiday hours')||/^Shop /i.test(hours)
 const scheduled=(shifts.length>0||seatings.length>0)&&!closed&&!uncertain
 const dayHours=closed?'Closed':seatingText?'Seatings at '+seatingText:shifts.length?shifts.map(w=>w.label.replace(/\s*[-–—]\s*/g,'–')).join(' · '):'Hours unconfirmed'
 const notice=uncertain?(/^Shop /i.test(hours)?'Shop only. Confirm omakase separately.':'Confirm holiday hours.'):special.length?'Special schedule':''
 const matchingOffers=scheduled?offers.filter(o=>o.appliesToday&&(!planTime||!windows(o.text).length||windows(o.text).some(live))):[]
 return {warning,offers,open,until,scheduled,dayHours,notice,weekday:parts.weekday,matchingOffers}
}

export async function locate(query,signal){
 const params=new URLSearchParams({q:query,lang:'en',limit:'8',lat:'39.1',lon:'-104.82'})
 const data=await request('https://photon.komoot.io/api/?'+params,signal)
 return data.features.flatMap(({properties:p,geometry:g})=>{
  const point=g?.coordinates
  if(p?.countrycode!=='US'||point?.length!==2||!point.every(Number.isFinite))return []
  const street=[p.housenumber,p.street].filter(Boolean).join(' ')
  const label=[p.name,street,p.city||p.town||p.locality,p.state,p.postcode].filter(Boolean).join(', ')
  return [{label,point,number:p.housenumber,state:p.state,zip:p.postcode,name:p.name}]
 })
}
async function request(url,signal){
 const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.any([signal,AbortSignal.timeout(10000)])})
 if(!res.ok)throw Error('Location service unavailable')
 return res.json()
}
export function milesBetween([x,y],[a,b]){
 const rad=Math.PI/180
 return 7917.6*Math.asin(Math.min(1,Math.hypot(Math.sin((y-b)*rad/2),Math.sqrt(Math.cos(y*rad)*Math.cos(b*rad))*Math.sin((x-a)*rad/2))))
}
export async function distances(origin,rows,cache,signal,progress){
 const points=new Map()
 for(const {address,name} of rows){
  if(!address||points.has(address))continue
  let point=cache.get(address)
  if(!point){
   const clean=address.replace(/,\s*(unit|suite) [^,]+,/i,',')
   const [street,city,state]=clean.split(',').map(s=>s.trim())
   const zip=state?.match(/\d{5}/)?.[0]
   for(const q of [clean,name+', '+city+', '+state]){
    await new Promise(resolve=>setTimeout(resolve,1100))
    signal.throwIfAborted()
    let list
    try{list=await locate(q,signal)}catch(error){
     signal.throwIfAborted()
     if(!points.size)throw error
     break
    }
    const hit=list.find(p=>(!zip||!p.zip||p.zip===zip)&&(!state?.startsWith('CO')||p.state==='Colorado')&&
     ((p.number&&String(p.number)===street.split(' ')[0])||p.name?.toLowerCase()===name.toLowerCase()))
    if(hit){point=hit.point;cache.set(address,point);break}
   }
  }
  if(point)points.set(address,point)
  progress(points.size)
 }
 if(!points.size)throw Error('No addresses matched')
 const pairs=[...points]
 // Keep the entire filter in one unit if any driving route is unavailable.
 try{
  const drive=new Map()
  for(let i=0;i<pairs.length;i+=40){
   const group=pairs.slice(i,i+40)
   const coords=[origin,...group.map(([,p])=>p)].join(';')
   const data=await request('https://router.project-osrm.org/table/v1/driving/'+coords+'?sources=0&annotations=distance',signal)
   group.forEach(([address],j)=>{
    const meters=data.distances[0][j+1]
    if(!Number.isFinite(meters))throw Error('No route')
    drive.set(address,meters/1609.344)
   })
  }
  return {miles:drive,mode:'drive'}
 }catch{
  signal.throwIfAborted()
  return {miles:new Map(pairs.map(([address,p])=>[address,milesBetween(origin,p)])),mode:'straight line'}
 }
}
