import {selectDefense} from './defenseBriefing.js';
// The collector already clusters sources and ranks topical stories. Avoid a second narrow headline whitelist.
const limits={'Cyber & Tech':20,'Climbing':20,'AI & Emerging Technology':6,'Space & Aviation':6,'Finance':5,'Entertainment':8};
const urgent=/\b(exploit\w*|zero.day|critical|emergency|ransomware|breach|security directive|world record|first ascent|breakthrough)\b/i;
const lowValue=/\b(patch notes|changelog|release notes|hotfix|bug fixes|maintenance update|minor update|driver update|job board|job posting|job listing|climbing jobs weekly|now hiring|gear deals|best gloves|on this day in space|calorie diet|enforcement actions? with (?:a |former )?employee|termination of enforcement action)\b/i;
const words=t=>new Set((t.toLowerCase().match(/[a-z0-9]{3,}/g)||[]).filter(w=>!['the','and','for','with','from','over','after','through','that','into','using','attacks','hackers','critical','flaw','vulnerability','exploit','exploited','warns','flags'].includes(w)));
export function curateBriefing(items,now=Date.now()){
 const articles=items.map(a=>a.category==='Gaming'?{...a,category:'Entertainment'}:a);
 const result=selectDefense(articles,now);
 const seenUrls=new Set(result.map(a=>a.url));
 for(const [category,limit] of Object.entries(limits)){
  const seen=[];let count=0;
  const rows=articles.filter(a=>{const age=(now-Date.parse(a.published||a.date))/86400000;return a.category===category&&a.title&&a.url&&age>=-1&&age<=14&&!lowValue.test(a.title)}).sort((a,b)=>Number(urgent.test(b.title))-Number(urgent.test(a.title))||Date.parse(b.published||b.date)-Date.parse(a.published||a.date));
  for(const a of rows){
   const w=words(a.title);
   if(seenUrls.has(a.url)||seen.some(s=>[...w].filter(x=>s.has(x)).length/Math.max(1,new Set([...w,...s]).size)>=.64))continue;
   result.push(a);seen.push(w);seenUrls.add(a.url);if(++count>=limit)break;
  }
 }
 return result;
}
