import {service} from './omakasePlanning.js'
const safeLink=s=>/^https:\/\//i.test(s||'')?s:''
export function mealDetails(p,date,time){
 const info=p.visit||p
 const hours=info.hours||p.hours
 const when=service(hours,info.promotion||p.promotion,new Date(),date,time)
 const dishes=(p.dishes||p.highlights||[]).map(d=>d[0]).join(', ')
 return [
  info.food_note||p.food_note||p.why||p.cuisine,
  p.price||info.price,
  hours&&(date?when.weekday+' · '+when.dayHours+' (Mountain time)':hours),
  hours&&date&&when.notice,
  hours&&time&&!when.open&&'Outside confirmed hours. Check with the restaurant.',
  ...(date?when.matchingOffers.map(o=>o.text):[info.promotion]),
  p.specials_info,safeLink(p.specials_url),
  dishes&&'Menu highlights · '+dishes,info.reservation_details,
  ...new Set([info.booking,info.website,p.menu,p.guide,p.source].map(safeLink)),
  p.ingredients?.length&&Array.isArray(p.ingredients)&&'Ingredients · '+p.ingredients.filter(x=>typeof x==='string').join(', '),
  p.steps?.length&&Array.isArray(p.steps)&&p.steps.filter(x=>typeof x==='string').join('\n')
 ].filter(Boolean).join('\n').slice(0,3400)
}
export function calendarURL({title,location,details,plan_date,plan_time,minutes}){
 if(!title||!/^\d{4}-\d\d-\d\d$/.test(plan_date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(plan_time)||!(minutes>=15&&minutes<=720))return ''
 const start=new Date(plan_date+'T'+plan_time+':00Z')
 if(!Number.isFinite(start.valueOf())||start.toISOString().slice(0,10)!==plan_date)return ''
 const stamp=d=>d.toISOString().slice(0,19).replace(/[-:]/g,'')
 const dates=stamp(start)+'/'+stamp(new Date(start.getTime()+minutes*60000))
 return 'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:title,location,details,dates,ctz:'America/Denver'})
}
