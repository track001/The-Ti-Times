import {service} from './omakasePlanning.js'
import {keyFor} from './diningPitch.js'

// Weekly catalog entries use a separate format from saved lists.
const schedules={
 '2267 Kearney St, Denver, CO':{hours:'Sun–Thu 4–9 PM · Fri–Sat 4–10 PM · Sat–Sun 10 AM–2 PM',miles:73}
}
export function diningChoices(places,{visits=[],ratings=[],include=true,includeClosed=false,planDate='',planTime='',query='',limit='',route=null,now=new Date()}={}){
 const normalize=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 const search=normalize(query)
 const rated=new Set(ratings.filter(r=>r.rating>0).map(r=>r.place_key))
 const skipped={tried:0,closed:0,unknown:0,far:0,unrouted:0}
 const allowed=[]
 for(const p of new Map(places.map(p=>[keyFor(p),p])).values()){
  if(!normalize(p.name).includes(search))continue
  const v=visits.find(v=>v.name===p.name&&v.address&&v.address===p.address)
  const tried=!!(v?.visit_date||v?.tried_undated||p.visit_date||p.tried_undated||rated.has(keyFor(p))||v?.newspaper_omakase_ratings?.some(r=>r.rating>0))
  if(!include&&tried){skipped.tried++;continue}
  const catalog=schedules[p.address]
  const address=v||p
  const base=address.commute_address===p.address?address.commute_miles:undefined
  const miles=route?route.miles.get(p.address):base??catalog?.miles
  if(limit!==''&&!Number.isFinite(miles)){skipped.unrouted++;continue}
  if(limit!==''&&miles>Number(limit)){skipped.far++;continue}
  const hours=v?.hours||p.hours||catalog?.hours
  const {open,until,warning,scheduled,dayHours,notice,weekday,matchingOffers}=service(hours,v?.promotion||p.promotion,now,planDate,planTime)
  const eligible=planDate&&!planTime?scheduled:open
  if(!includeClosed&&!eligible){
   if(!hours||/confirm|holiday|timed seatings/i.test(warning))skipped.unknown++
   else skipped.closed++
   continue
  }
  const status=planTime?(open?'Open':'Closed or unconfirmed')+' at '+planTime+' MT · '+dayHours:planDate?weekday+' · '+dayHours:(open?'Open now':dayHours==='Closed'?'Closed today':dayHours==='Hours unconfirmed'||notice?'Check hours':'Closed now')+(dayHours==='Closed'?'':' · '+dayHours)
  allowed.push({...p,tried,miles,until,visit:v,hours,status,notice,eligible,offers:matchingOffers})
 }
 return {allowed,skipped}
}
