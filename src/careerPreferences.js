export const emptyProfile=()=>({roles:'',skills:'',avoid:'',exclude:'',resume:'',imported:''})
export function profileFrom(raw){
 const next=emptyProfile()
 try{const data=JSON.parse(raw);for(const key of Object.keys(next))if(typeof data?.[key]==='string')next[key]=data[key].slice(0,1800)}catch{}
 return next
}
const norm=value=>String(value||'').normalize('NFKC').toLowerCase()
 .replace(/cyber[\s-]+security/g,'cybersecurity').replace(/front[\s-]+end/g,'frontend')
 .replace(/back[\s-]+end/g,'backend').replace(/\b(?:sr|jr)\b\.?/g,v=>v.startsWith('sr')?'senior':'junior')
 .replace(/\bdigital signal processing\b/g,'dsp').replace(/\bquality assurance\b/g,'qa')
 .replace(/\bjs\b/g,'javascript')
 .replace(/[^a-z0-9+#]+/g,' ').trim()
const has=(hay,word)=>!!word&&(' '+hay+' ').includes(' '+word+' ')
export function terms(input){
 const seen=new Set()
 return String(input||'').split(/[,;\n]+/).map(t=>t.trim()).filter(t=>{
  const key=norm(t)
  if(!key||seen.has(key))return false
  seen.add(key);return true
 })
}
const catalog=('Python|JavaScript|TypeScript|Java|C++|C#|React|CSS|HTML|Node.js|Git|GitHub Actions|PowerShell|Bash|SQL|PostgreSQL|Linux|Windows Server|Docker|Kubernetes|Azure|AWS|GCP|Terraform|CI/CD|REST APIs|Agile|Scrum|Jira|Confluence|Figma|LaTeX|Technical writing|Technical documentation|Testing|Test automation|QA|Systems engineering|Requirements analysis|Cybersecurity|Security+|CySA+|CISSP|SOC|SIEM|Incident response|STIG|RMF|ACAS|NIST|Splunk|Wireshark|Networking|TCP/IP|VMware|vSphere|Active Directory|Digital forensics|Threat intelligence|Cloud security|Vulnerability management|Electrical engineering|DSP|MATLAB|Simulink|LabVIEW|FPGA|Verilog|SystemVerilog|VHDL|PCB|Embedded systems|Firmware|Microcontrollers|Circuit design|RF|RTL|ASIC|CAD|AutoCAD|SolidWorks|Robotics|Machine learning|Data analysis|Excel|Tableau|Power BI|Project management|Research|Teaching|Coaching|Routesetting|Climbing').split('|')
export function resumeSkills(text){
 const cleaned=norm(text.replace(/(^|[^\\])%.*$/gm,'$1').replace(/\\([#+&%])/g,'$1').replace(/\\[a-zA-Z]+\*?/g,' ').replace(/([a-z])-\s*\n([a-z])/gi,'$1$2'))
 return catalog.filter(t=>has(cleaned,norm(t)))
}
export function overleafLink(text){
 try{
  const u=new URL(text.trim())
  if(u.protocol!=='https:'||!['www.overleaf.com','overleaf.com'].includes(u.hostname)||u.username||u.password||u.port||!/^\/(?:project|read)\/[a-z0-9_-]+\/?$/i.test(u.pathname))return ''
  return u.href
 }catch{return ''}
}
export function personalize(jobs,profile,specialty=()=>'',savedOnly=false){
 if(!profile||savedOnly)return jobs
 const [roles,skills,avoid,exclude,resume]=['roles','skills','avoid','exclude','resume'].map(key=>terms(profile[key]))
 if(!(roles.length+skills.length+avoid.length+exclude.length+resume.length))return jobs
 return jobs.flatMap((job,i)=>{
  const title=norm([job.title,specialty(job),job.pathway,job.employmentType,job.stage,job.workplace].filter(Boolean).join(' '))
  if(exclude.some(t=>has(title,norm(t))))return []
  const text=norm([title,...(job.skills||[]),job.description,job.summary,job.requirements,job.snippet].filter(Boolean).join(' '))
  const down=avoid.filter(t=>has(text,norm(t)))
  const match=roles.filter(t=>has(title,norm(t)))
  const used=new Set(avoid.map(norm))
  const liked=skills.filter(t=>!used.has(norm(t))&&has(text,norm(t)))
  liked.forEach(t=>used.add(norm(t)))
  const prior=resume.filter(t=>!used.has(norm(t))&&has(text,norm(t)))
  const score=(match.length?14:0)+Math.min(12,liked.length*4)+Math.min(4,prior.length)-down.length*10
  const reason=[...match,...liked,...prior].slice(0,3).join(', ')
  return [{job,score,i,reason:[reason&&'Matches '+reason,down.length?'Less preferred: '+down.slice(0,2).join(', '):''].filter(Boolean).join(' · ')}]
 }).sort((a,b)=>b.score-a.score||a.i-b.i).map(({job,reason})=>reason?Object.defineProperty({...job},'preferenceReason',{value:reason}):job)
}
