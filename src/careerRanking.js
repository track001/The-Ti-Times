export const regions=[['COS','Colorado Springs'],['DEN','Denver Metro'],['WA','Seattle / Bellevue'],['IL','Chicago Metro'],['REMOTE','Remote · United States']];
export const tracks=['All specialties','Technical documentation','Cybersecurity / InfoSec','Systems / Test','Software / Front-end','IT / Infrastructure'];
export function specialty(job){if(job.track)return job.track;const t=job.title||'';return /routesett|climb|gym coach/i.test(t)?'Climbing industry':/technical writ|documentation|technical editor/i.test(t)?'Technical documentation':/cyber|infosec|information security|information assurance|isse|isso|rmf|security analyst/i.test(t)?'Cybersecurity / InfoSec':/software|front[ -]?end|web dev|application dev|programmer|computer scientist/i.test(t)?'Software / Front-end':/systems eng|test|qa|verification|mission analyst|integration/i.test(t)?'Systems / Test':'IT / Infrastructure'}
const tierOrder={recommended:0,verify:1,stretch:2,watch:3};
const dayStamp=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver'}).format(new Date());
export function fit(job){
 const score=Number(job.score)||0,cat=specialty(job),cl=(job.clearance||[]).join(' ');
 const years=(job.experience||[]).map(x=>Number(String(x).match(/\d+/)?.[0])).filter(Number.isFinite);
 const required=Number.isInteger(job.requiredYears)?job.requiredYears:years.length?Math.max(...years):null;
 const early=/\b(entry.level|junior|associate|early career|engineer i|analyst i|developer i)\b/i.test(job.title||'');
 let band=job.fitBand;
 if(!band){
   const stretch=(!early&&/\b(senior|sr\.?|principal|staff|lead|manager|director)\b/i.test(job.title))||/\bpolygraph\b/i.test(cl)||(required!==null&&(required>=4||(cat==='Software / Front-end'&&required>=3)));
   band=stretch?'stretch':job.leadType==='directory'||job.leadType==='indexed'||required===null?'verify':score>=78?'recommended':'verify';
 }
 const label={recommended:'Recommended · review & apply',verify:'Check fit / listing',stretch:'Stretch opportunity',watch:'Industry watch'}[band]||'Review fit';
 return {band,score:Math.min(score,band==='stretch'?64:band==='verify'?75:96),label,color:band==='recommended'?'#8ccdb3':band==='stretch'||band==='verify'?'#d8ad73':'#a9b8d9'};
}
const urgency=(job,today)=>job.deadline?Math.max(0,8-Math.ceil((Date.parse(job.deadline)-Date.parse(today))/86400000)):0;
export const inRegion=(j,r)=>j.state===r||j.states?.includes(r)||(j.state==='CO'&&(r==='COS'?/Colorado Springs|Peterson|Schriever|Fort Carson|Monument|Fountain/i.test(j.location):r==='DEN'&&/Denver|Boulder|Broomfield|Castle Rock|Centennial|Aurora|Littleton|Englewood/i.test(j.location)));
const listingRank=(j)=>j.leadType==='directory'?2:j.leadType==='indexed'?1:0;
export const rankJobs=(jobs,{climbing=false}={})=>{
 const seen=new Set(),today=dayStamp();
 return (jobs||[])
 .filter(j=>j.title&&j.url&&(specialty(j)==='Climbing industry')===climbing&&j.leadType!=='directory'&&(!j.deadline||j.deadline>=today)&&
 (climbing||(!(j.fitCautions||[]).some(f=>/Senior or leadership|Recent-graduate eligibility/i.test(f))&&!(Number.isInteger(j.requiredYears)&&(j.requiredYears>=5||(specialty(j)==='Software / Front-end'&&j.requiredYears>=3))))))
 .map(j=>({...j,state:j.state==='REMOTE'||(/\bremote\b|home.based|fully virtual/i.test(j.workplace||j.location||'')&&!/hybrid|no remote|on.site/i.test(j.workplace||j.location||''))?'REMOTE':j.state}))
 .sort((a,b)=>(tierOrder[fit(a).band]??3)-(tierOrder[fit(b).band]??3)||((b.profileScore??fit(b).score)-4*listingRank(b)+urgency(b,today)*.5)-((a.profileScore??fit(a).score)-4*listingRank(a)+urgency(a,today)*.5)||String(b.posted||b.checked||'').localeCompare(String(a.posted||a.checked||''))||a.title.localeCompare(b.title))
 .filter(j=>{const key=[j.company,j.title,j.state].join('|').toLowerCase();if(seen.has(j.url)||seen.has(key))return false;seen.add(j.url);seen.add(key);return true});
};
export function priorityJobs(jobs){
 const candidates=rankJobs(jobs).filter(j=>fit(j).band!=='stretch');
 const local=candidates.filter(j=>inRegion(j,'COS'));
 const pool=[...local,...candidates.filter(j=>!inRegion(j,'COS'))],out=[],companies=new Set();
 for(const j of pool){if(companies.has(j.company))continue;out.push(j);companies.add(j.company);if(out.length===3)return out}
 for(const j of pool){if(!out.some(x=>x.url===j.url))out.push(j);if(out.length===3)break}
 return out;
}
