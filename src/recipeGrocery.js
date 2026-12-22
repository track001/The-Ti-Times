// Keep the shopping text separate from the comparison key. Preserve different
// varieties (e.g. coconut milk and milk, garlic powder and garlic).
const quantity=/^[\d\s.,/⁄¼½¾⅓⅔⅛⅜⅝⅞–—-]+(?:\s*(?:tbsp|tsp|cups?|tablespoons?|teaspoons?|ml|liters?|l|grams?|kg|g|oz|ounces?|lb[s]?|pounds?|inches|inch|pints?|cans?|jars?|bags?|bottles?|bunches|bunch|slices?|portions?|cloves?|packets?|packages?|pinch|heads?|sticks?|sprigs?)\b\.?)?\s*(?:of\s+)?/i
export function groceryKey(text){
 const raw=text.trim().toLowerCase().normalize('NFKC')
 let key=raw.replace(/\([^)]*\)/g,' ').replace(/^optional:\s*/,'').trim()
  .replace(quantity,'').replace(/\s*(?:[:,;]|\s+for (?:frying|serving|garnish)|\s+[x×]\s*\d).*/,'')
  .replace(/[-–]/g,' ').replace(/\s+/g,' ').trim()
  .replace(/^(?:(?:finely|roughly|freshly|thinly|chopped|minced|diced|cubed|grated|sliced|shredded|cracked|peeled|large|medium|small|fresh|uncooked|dry|cooked|block|plain|extra virgin|juice of)\s+)+/,'')
  .replace(quantity,'').replace(/^(?:cloves? of |cloves? )?garlic(?: cloves?)?$/,'garlic')
  .replace(/^(?:flaky|table) salt$/,'salt').replace(/^(?:evoo|olive oil)$/,'olive oil')
  .replace(/\b(tomato|potato)es$/,'$1').replace(/\b(onion|egg|carrot|lemon|lime|mushroom|pepper|breast|clove|chili|apple|banana|avocado|cucumber|shallot|scallion)s$/,'$1')
  .trim()
 return key||raw
}
export function shoppingLines(lines){
 return lines.flatMap(line=>{
  if(/^Optional: /i.test(line))return line.slice(10).split(/,\s+(?:or )?/).map(v=>v.replace(/^a splash of /,'')+' (optional)')
  const marinade=/^marinade: /i.test(line)
  return line.replace(/^marinade: /i,'').split(/,\s+(?=\d|[¼½¾⅓⅔])/)
   .flatMap(v=>v.replace(/^(.*?)(?:each )?salt and (?:freshly cracked )?black pepper$/i,'$1salt|$1black pepper').split('|'))
   .map(s=>s.trim()).filter(Boolean).map(s=>marinade?s+' (marinade)':s)
 })
}
export function mergeShopping(payload,ingredients,checked){
 if(payload?.version!==1||!Array.isArray(payload.items)||!Array.isArray(payload.completed??[]))throw Error('Invalid list')
 const active=new Set(payload.items.map(groceryKey))
 const completed=new Set((payload.completed||[]).map(groceryKey))
 const have=new Set(checked.map(i=>ingredients[i]).filter(Boolean).map(groceryKey))
 const groups=new Map()
 for(const line of ingredients){
  const key=groceryKey(line)
  if(!key||have.has(key)||key==='water')continue
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(line)
 }
 const added=[],skipped=[],done=[]
 for(const [key,lines] of groups){
  if(active.has(key)){skipped.push(key);continue}
  if(completed.has(key)){done.push(key);continue}
  const amounts=lines.map(s=>s.match(quantity)?.[0]?.trim()).filter(Boolean)
  const item=lines.length===1?lines[0]:key+(amounts.length===lines.length?' ('+amounts.join(' + ')+')':'')
  if(item.length>300||/[\r\n]/.test(item)||payload.items.length+added.length>=100)throw RangeError('List limit')
  added.push(item)
 }
 return {added,skipped,done,payload:{...payload,items:[...payload.items,...added],updatedAt:new Date().toISOString()}}
}

// A stale version means the other shopper may just have added the same item.
export async function publishShopping(ingredients,checked,read,write){
 for(let attempt=0;attempt<4;attempt++){
  const row=await read()
  const result=mergeShopping(row.payload,ingredients,checked)
  if(!result.added.length)return result
  try{await write(row.version,result.payload);return result}
  catch(error){if(!error.message?.includes('shared copy changed')||attempt===3)throw error}
 }
}
