const dayFormat=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'})
export function localDay(value){
 const d=new Date(value)
 return value&&Number.isFinite(+d)?dayFormat.format(d):''
}
export function matchesLog(query,from,to,time,fields){
 const day=localDay(time)
 if((from&&day<from)||(to&&(!day||day>to)))return false
 const text=[day,...fields].join(' ').toLowerCase()
 return query.toLowerCase().trim().split(/\s+/).every(word=>text.includes(word))
}
