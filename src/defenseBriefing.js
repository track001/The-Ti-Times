// Select substantive defense cyber reporting before lower-priority space updates.
const CYBER=/\b(cyber\w*|cmmc|rmf|stigs?|zero[ -]trust|disa|defensive cyber|mission assurance|information assurance|network defense|post[ -]quantum|cloud breach|critical vulnerabilit\w*)\b/i;
const DEFENSE=/\b(space force|usspacecom|space command|space systems command|missile defense|satellite control|ground system|contract award|military space|defense acquisition|mission readiness|operational capability)\b/i;
const NOISE=/\b(\[image\s+\d|photo gallery|visit[s]?|ceremony|commission[s]?|graduation|promotion|change of command|retirement|award ceremony|opinion|podcast|webinar|event details|sponsored|press release)\b/i;
const terms=t=>new Set((t.toLowerCase().match(/[a-z0-9]{3,}/g)||[]).filter(w=>!['the','and','for','with','over','from','after','about'].includes(w)));
function theme(t){if(/\bcmmc\b/i.test(t))return 'cmmc';if(/cloud one|air force cloud breach/i.test(t))return 'cloud-one';if(/pentagon.*cyber.*strategy|cyber strategy.*pentagon/i.test(t))return 'strategy';return ''}
export function selectDefense(items,now=Date.now(),limit=6){
  const rows=items.filter(a=>a.category==='DoD · Space & Cyber').map(a=>({a,age:(now-Date.parse(a.published||a.date))/86400000,cyber:CYBER.test(a.title||''),words:terms(a.title||''),theme:theme(a.title||'')})).filter(x=>x.age>=-1&&x.age<=30&&!NOISE.test(x.a.title||'')&&(x.cyber||DEFENSE.test(x.a.title||'')));
  rows.sort((x,y)=>Number(y.cyber)-Number(x.cyber)||Number(x.age>14)-Number(y.age>14)||x.age-y.age);
  const picked=[];
  for(const row of rows){if(picked.some(old=>row.a.url===old.a.url||(row.theme&&row.theme===old.theme)||[...row.words].filter(w=>old.words.has(w)).length/Math.max(1,new Set([...row.words,...old.words]).size)>=.55))continue;picked.push(row);if(picked.length>=limit)break;}
  return picked.map(x=>x.a);
}
