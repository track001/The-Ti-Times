export const iso=d=>d.toISOString().slice(0,10)
export const shift=(s,n)=>iso(new Date(Date.parse(s+'T12:00:00Z')+86400000*n))
export const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver'}).format(new Date())
export const nice=(d,opts={month:'short',day:'numeric',year:'numeric'})=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{...opts,timeZone:'UTC'})
export const bleeding=x=>['Period','Light','Medium','Heavy'].includes(x?.flow)
export function runs(days){
 const groups=[]
 for(const date of Object.keys(days).sort().filter(d=>bleeding(days[d]))){
  const last=groups.at(-1)
  if(last&&shift(last.end,1)===date){last.end=date;last.length++}
  else groups.push({start:date,end:date,length:1})
 }
 return groups.reverse()
}
export function grid(month){
 const first=month+'-01',start=shift(first,-new Date(first+'T12:00:00Z').getUTCDay())
 return Array.from({length:42},(_,i)=>shift(start,i))
}
export const monthStep=(m,n)=>iso(new Date(Date.UTC(+m.slice(0,4),+m.slice(5)-1+n,1))).slice(0,7)
export const anniversary=(d,n)=>{const target=String(+d.slice(0,4)+n)+d.slice(4);return shift(target,0)===target?target:shift(target,-1)}
