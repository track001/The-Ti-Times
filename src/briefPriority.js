// Front-page gate: only dated, concrete, consequential developments. The full
// Current Events section is intentionally unaffected.
const HOUR=3600000;
const commentary=/\b(?:opinion|editorial|podcast|what to know|what you need to know|explainer|analysis:|could spark|could trigger|might lead|market reaction|oil prices|stocks? (?:rise|fall|edge|slide)|investors?|shares? (?:rise|fall)|trending|viral|how to|keeping hackers out)\b/i;
const acute=/\b(?:military strikes?|airstrikes?|air strikes?|military action|invasion|declares? war|armed conflict|ceasefire (?:breaks|collapses)|earthquake|evacuations?|major wildfire|major flooding|famine|humanitarian emergency)\b/i;
const civilianProtection=/\b(?:confirms?|confirmed)\b.*\b(?:attacks?|violence)\b.*\b(?:religious communities|places of worship|civilians)\b|\b(?:attacks?|violence)\b.*\b(?:religious communities|places of worship|civilians)\b.*\bconfirmed\b/i;
const diplomacy=/\b(?:sever\w*|expel\w*|recall\w*|withdraw\w*|cut\w*|break\w*)\b.*\b(?:diplomat\w*|embass\w*|diplomatic (?:ties|relations))\b|\b(?:diplomat\w*|embass\w*|diplomatic (?:ties|relations))\b.*\b(?:sever\w*|expel\w*|recall\w*|withdraw\w*|cut\w*|break\w*)\b/i;
const decision=/\b(?:restrict\w*|announc\w*|pass\w*|approv\w*|reject\w*|adopt\w*|sign\w*|vote\w*|enact\w*|charg\w*|prosecut\w*|confirm\w*|impos\w*|resum\w*|continu\w*|halt\w*|ban\w*|lift\w*|order\w*|describ\w*|claim\w*|agree\w*|rule\w*|suspend\w*|acknowledg\w*|authoriz\w*)\b/i;
const consequential=/\b(?:nuclear (?:program\w*|activit\w*|enrichment|facilit\w*|test\w*|weapon\w*)|uranium enrichment|taiwan|territorial sovereignty|one.china|ai chips?|chip (?:export\w*|diversion|smuggl\w*)|nvidia|semiconductor\w*|export controls?|sanctions|trade embargo|critical infrastructure|telecom\w*|vodafone|mass data breach|nationwide (?:outage|shutdown)|government shutdown|emergency funding|ceasefire|peace agreement|aid access|national security)\b/i;
const cyber=/\b(?:cyberattack|cyber attack|data breach|data exposure|ransomware|hack\w*)\b/i;
const cyberImpact=/\b(?:confirm\w*|breach\w*|expos\w*|disrupt\w*|outage|stolen|compromis\w*|attack\w*)\b/i;
export function frontPagePriority(story,now=Date.now()){
 const age=now-Date.parse(story?.published),title=String(story?.title||'');
 if(!Number.isFinite(age)||age < -HOUR||age>48*HOUR||!title||!story.source||commentary.test(title))return 0;
 try{if(new URL(story.url).protocol!=='https:')return 0;}catch{return 0}
 if(['security','disaster','humanitarian'].includes(story.kind)&&(acute.test(title)||civilianProtection.test(title)))return 3;
 // Direct reporting of a new strike, excluding commentary and recap headlines.
 if(story.kind==='security' && /^(?:u\.?s\.?|israel|iran|russia|ukraine|china|britain|pakistan|india|north korea)\b(?:(?:, | and )(?:israel|iran|us|uk|britain))? \b(?:strikes?|bombs?|launch(?:es)? (?:air|missile|drone )?strikes?) (?:on |in )?[a-z]/i.test(title))return 3;
 if(diplomacy.test(title))return 2;
 if(story.kind==='cyber'&&cyber.test(title)&&cyberImpact.test(title)&&consequential.test(title))return 2;
 if(['diplomacy','policy','security','humanitarian'].includes(story.kind)&&decision.test(title)&&consequential.test(title))return 2;
 return 0;
}
export function priorityBriefing(stories,now=Date.now()){
 const seen=new Set();
 return (Array.isArray(stories)?stories:[]).map(story=>({story,priority:frontPagePriority(story,now)}))
  .filter(({story,priority})=>{if(!priority||seen.has(story.url))return false;seen.add(story.url);return true;})
  .sort((a,b)=>b.priority-a.priority||Date.parse(b.story.published)-Date.parse(a.story.published));
}
export function extraPriorityLabel(entries){
 const n=entries.length;
 return n+' more '+(entries.every(x=>x.priority===3)?'urgent':'priority')+' '+(n===1?'story':'stories');
}
