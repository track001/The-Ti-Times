export const fields={
 Contact:['name','group','phone','email','address','relationship','organization','start','end','source','notes'],
 Residence:['name','address','start','end','source','notes'],
 Employment:['name','role','address','start','end','website','supervisor','phone','email','supervisorAddress','source','notes'],
 Clearance:['name','start','dateAccuracy','status','organization','source','notes']
};
export const contactGroups=['Family','Partner','Sisters’ partners','Close friends','Coworkers','Supervisors','References','Other'];
export const labels={name:'Name / label',start:'From / received (YYYY-MM or date)',end:'To (YYYY-MM, date, or present)',supervisorAddress:'Supervisor last known address',dateAccuracy:'Date confidence',group:'Contact group',source:'Source / verification'};
const norm=v=>String(v||'').trim().toLowerCase().replace(/\s+/g,' ');
export function cleanRecord(r,id=()=>crypto.randomUUID()){
 if(!r||!Object.hasOwn(fields,r.type)||!String(r.name||'').trim())return null;
 return {id:id(),type:r.type,...Object.fromEntries(fields[r.type].map(k=>[k,String(r[k]??'').slice(0,4000)]))};
}
export function recordGroup(r){
 if(r.group)return r.group;const s=norm(r.relationship);
 if(/sister.*(boyfriend|husband|partner)/.test(s))return 'Sisters’ partners';
 if(/supervisor|manager|lead|mentor/.test(s))return 'Supervisors';
 if(/coworker|colleague|teammate/.test(s))return 'Coworkers';
 if(/reference|verifier/.test(s))return 'References';
 if(/friend/.test(s))return 'Close friends';
 if(/^(boyfriend|partner|girlfriend)$/.test(s))return 'Partner';
 if(/sister|parent|family|mother|father/.test(s))return 'Family';
 return 'Other';
}
function same(a,b){
 if(a.type!==b.type)return false;
 if(a.type==='Residence')return !!norm(a.address)&&norm(a.address)===norm(b.address)&&norm(a.start)===norm(b.start);
 if(norm(a.name)!==norm(b.name))return false;
 if(a.type==='Employment')return norm(a.role)===norm(b.role)&&norm(a.start)===norm(b.start);
 return true;
}
export function mergeRecords(existing,incoming){
 const rows=existing.map(r=>({...r}));let added=0,filled=0,skipped=0,conflicts=0;
 for(const item of incoming){const r=cleanRecord(item);if(!r){skipped++;continue}const old=rows.find(x=>same(x,r));if(!old){rows.push(r);added++;continue}
 let changed=false;for(const k of fields[r.type]){if(!String(old[k]??'').trim()&&String(r[k]??'').trim()){old[k]=r[k];changed=true}else if(String(r[k]??'').trim()&&norm(old[k])!==norm(r[k])){conflicts++}}if(changed)filled++;else skipped++;
 }return {rows,added,filled,skipped,conflicts};
}
export function missingFields(r){
 return ({Contact:['phone','email','address'],Residence:['address','start','end'],Employment:['start','end','address','supervisor','phone','email'],Clearance:['start','dateAccuracy','status','source']}[r.type]||[]).filter(k=>!String(r[k]??'').trim()||/^(unknown|i don't know)$/i.test(r[k]));
}
