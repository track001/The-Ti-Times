export const labelOptions=['Critical','Security','Feature request','Bug','Question']
export function labels(entry,manual){
 const result=new Set(manual||[])
 const type=entry.category==='Dev note'?entry.section:entry.category
 if(type==='Bug'||type==='Fix')result.add('Bug')
 if(type==='Feature'||type==='Idea')result.add('Feature request')
 if(type==='Question')result.add('Question')
 if(type==='Security'||/\b(security|privacy|unauthorized|data leak|password|passphrase|encryption)\b/i.test([entry.message,entry.section,entry.category].join(' ')))result.add('Security')
 if(/^(?:\[critical\]|critical\s*:)/i.test(String(entry.message||'').trim())||type==='Critical')result.add('Critical')
 return [...result]
}
export function ordered(rows,sort,filter,manual){
 const tagged=rows.map(r=>({r,labels:labels(r,manual[r.id])})).filter(x=>!filter||x.labels.includes(filter))
 return tagged.sort((a,b)=>{
  const priority=x=>sort==='Open'?!x.r.done:x.labels.includes(sort)
  const date=Date.parse(b.r.created_at)-Date.parse(a.r.created_at)
  return Number(priority(b))-Number(priority(a))||(sort==='Oldest'?-date:date)
 }).map(x=>x.r)
}

export const ADMIN_STATUSES=[['open','Open'],['resolved','Resolved'],['all','All']]
export function matchesAdminStatus(entry,status){return status==='all'||(status==='resolved'?!!entry.done:!entry.done)}
