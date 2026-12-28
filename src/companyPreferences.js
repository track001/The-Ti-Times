export const employerKey=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[.,]/g,' ').replace(/\s+/g,' ').trim().replace(/\s+(?:inc|llc|ltd|corp|corporation)\s*$/,'')
export function readCompanies(raw){
 try{const rows=JSON.parse(raw);if(!Array.isArray(rows))return [];return [...new Map(rows.filter(s=>typeof s==='string'&&employerKey(s)&&s.length<=150).map(s=>[employerKey(s),s])).values()].slice(0,100)}catch{return []}
}
export function isLimited(company,limited){const k=employerKey(company);return !!k&&limited.some(v=>employerKey(v)===k)}
export function limitCompanies(jobs,limited,bypass=false){return bypass?jobs:jobs.filter(j=>!isLimited(j.company,limited))}
