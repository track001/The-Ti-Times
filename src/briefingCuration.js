// The backend applies topic balance, quality, and grouping. Do not impose a second headline whitelist.
const limits={'Cyber & Tech':24,'Climbing':24,'DoD · Space & Cyber':10,'AI & Emerging Technology':10,'Space & Aviation':10,'Finance':10,'Entertainment':10};
const noise=/\b(patch notes|changelog|hotfix|minor update|maintenance update|driver update|job board|job posting|job listing|climbing jobs weekly|now hiring|gear deals|best gloves|on this day in space|calorie diet|extreme diet|enforcement actions? with|termination of enforcement action)\b/i;
const setting=/\b(routesett\w*|route setting|hold shaping|climbing holds|climbing macros|climbing volumes|hold brands|flathold|secret holds|kilter grips|crux forged|teknik handholds|setting team|setting clinic)\b/i;
const urgent=/\b(exploit\w*|zero.day|critical|emergency|ransomware|breach|security directive|world record|first ascent|breakthrough)\b/i;
export const majorAI = a => a.category==='AI & Emerging Technology' && a.majorStory===true;
export const majorAIStories = items => items.filter(majorAI).sort((a,b)=>Date.parse(b.published||b.date)-Date.parse(a.published||a.date)).slice(0,2);
export function curateBriefing(items,now=Date.now()){
 const rows=items.map(a=>a.category==='Gaming'?{...a,category:'Entertainment'}:a), result=[],seen=new Set();
 for(const [category,limit] of Object.entries(limits)){
  let count=0;
  for(const a of rows.filter(a=>a.category===category).sort((a,b)=>Number(majorAI(b))-Number(majorAI(a))||Number(urgent.test(b.title||''))-Number(urgent.test(a.title||''))||Date.parse(b.published||b.date)-Date.parse(a.published||a.date))){
   const age=(now-Date.parse(a.published||a.date))/86400000;
   const window=category==='Climbing'&&setting.test(a.title||'')?90:['Climbing','Finance','DoD · Space & Cyber'].includes(category)?30:category==='Entertainment'?14:21;
   const key=a.url;
   if(!a.title||!key||seen.has(key)||!Number.isFinite(age)||age< -1||age>window||noise.test(a.title))continue;
   result.push(a);seen.add(key);if(++count===limit)break;
  }
 }
 return result;
}
