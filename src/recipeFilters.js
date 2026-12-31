const zone='America/Denver'
const dayFormat=new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'})
const labelFormat=new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'short',day:'numeric'})
export function addedDay(value){
 if(!value)return ''
 const d=new Date(value)
 if(!Number.isFinite(d.valueOf()))return ''
 const p=Object.fromEntries(dayFormat.formatToParts(d).map(x=>[x.type,x.value]))
 return p.year+'-'+p.month+'-'+p.day
}
export function addedLabel(value){
 return addedDay(value)?labelFormat.format(new Date(value)):''
}
export function recipeMinutes(recipe){
 const m=String(recipe.steps?.[0]||'').match(/^About (\d+) min\b/)
 return m&&Number(m[1])>0?Number(m[1]):null
}
const normalize=s=>String(s??'').normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase()
const tokens=s=>normalize(s).split(/[\s,;]+/).filter(Boolean)
const matches=(value,q)=>tokens(q).every(term=>normalize(value).includes(term))
export function recipeStatus(recipe){
 const status=recipe?.recipe_status
 return ['classic','made','to_try','unclassified'].includes(status)?status:'unclassified'
}
export function recipeInTab(recipe,collection){
 const status=recipeStatus(recipe)
 return collection==='all'||(collection==='classics'&&status==='classic')||(collection==='made'&&(status==='made'||status==='classic'))||(collection==='to_try'&&status==='to_try')
}
export function filterRecipes(rows,{ingredients='',query='',maxTime='',from='',to='',sort='newest',collection='all'}={}){
 return rows.filter(r=>{
  const list=Array.isArray(r.ingredients)?r.ingredients.map(v=>typeof v==='string'?v:JSON.stringify(v)).join(' '):''
  const minutes=recipeMinutes(r),day=addedDay(r.added_at)
  return recipeInTab(r,collection)&&matches(list,ingredients)&&matches([r.title,r.cuisine].join(' '),query)&&
   (!maxTime||(maxTime==='unknown'?minutes===null:minutes!==null&&minutes<=Number(maxTime)))&&
   (!from||(day&&day>=from))&&(!to||(day&&day<=to))
 }).sort((a,b)=>{
  const dateA=a.added_at&&Number.isFinite(Date.parse(a.added_at))?Date.parse(a.added_at):null
  const dateB=b.added_at&&Number.isFinite(Date.parse(b.added_at))?Date.parse(b.added_at):null
  const latest=(dateB??-Infinity)-(dateA??-Infinity)
  if(sort==='fastest')return ((recipeMinutes(a)??Infinity)-(recipeMinutes(b)??Infinity))||latest||0
  if(sort==='oldest')return dateA===null?(dateB===null?0:1):dateB===null?-1:dateA-dateB
  return latest||0
 })
}

