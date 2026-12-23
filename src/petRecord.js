export const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver'}).format(new Date())
export function sections(rows){
 const groups=[]
 for(const row of rows){
  const cells=row.map(x=>String(x??'').trim()),values=cells.filter(Boolean)
  if(!values.length||/^last updated$/i.test(values[0]))continue
  if(values.length===1&&(!groups.length||!cells[0]&&/providers/i.test(values[0])||row.length===1&&!/^\d|^schedule/i.test(values[0]))){
   groups.push({title:values[0],rows:[]});continue
  }
  groups.at(-1)?.rows.push(cells)
 }
 return groups
}
export function findRows(groups,query){
 const clean=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
 const terms=clean(query).split(' ')
 return groups.map(g=>({...g,rows:g.rows.filter(r=>terms.every(t=>clean([g.title,...r].join(' ')).includes(t)))})).filter(g=>g.rows.length)
}
function date(s){
 const m=s?.match(/^(\d{4})-(\d\d)-(\d\d)|^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
 if(!m)return ''
 const x=m[1]?m[0]:m[6]+'-'+m[4].padStart(2,'0')+'-'+m[5].padStart(2,'0')
 return Number.isFinite(Date.parse(x))?x:''
}
function plus(x,n){
 const d=new Date(x);const day=d.getUTCDate()
 d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+n)
 const end=new Date(d);end.setUTCMonth(d.getUTCMonth()+1,0)
 d.setUTCDate(Math.min(day,end.getUTCDate()))
 return d.toISOString().slice(0,10)
}
export function reminders(groups,now){
 const latest=new Map()
 for(const [received,name,due] of groups.find(g=>/vaccin/i.test(g.title))?.rows||[]){
  const when=date(received)
  if(!when||!name)continue
  const key=name.toLowerCase().replace(/\s+\d.year.*$/,'')
  if(!latest.has(key)||latest.get(key).when<when)latest.set(key,{when,name,due:date(due)})
 }
 const care=[...latest.values()].sort((a,b)=>a.due.localeCompare(b.due)).map(r=>{
  const days=(Date.parse(r.due)-Date.parse(now))/86400000
  const verify=!r.due||Date.parse(r.due)-Date.parse(r.when)<30*86400000||/da2pp|d2app|5-in-1/i.test(r.name)
  return {...r,days,verify,label:verify?'Confirm with vet':days<0?'Past recorded date':days===0?'Due today':days<=30?'Due soon':'Upcoming'}
 })
 const groom=groups.find(g=>/grooming/i.test(g.title))?.rows||[]
 const entries=groom.map(r=>r[1]).filter(Boolean)
 const last=entries.map(date).filter(x=>x&&x<=now).sort().at(-1)
 const interval=entries.join(' ').match(/(\d+)\s*[-–]\s*(\d+)\s*months/i)
 const note=entries.find(x=>/^schedule/i.test(x))
 const window=last&&interval?[plus(last,+interval[1]),plus(last,+interval[2])]:[]
 return {care,last,window,note,phone:groom.find(r=>/phone/i.test(r[0]))?.[1]}
}
