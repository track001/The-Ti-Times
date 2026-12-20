export const APPLICATION_STATUSES=Object.freeze(['Saved','Applied','Under Review','Interview','Offer','Rejected','Withdrawn']);
export function mountainToday(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const get=type=>parts.find(p=>p.type===type)?.value;
 return [get('year'),get('month'),get('day')].join('-');
}
export function validApplicationDate(value,today=mountainToday()){
 if(value==='')return true;
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value>today)return false;
 const date=new Date(value+'T00:00:00Z');
 return !Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===value;
}
export function applicationDetails(job={}){
 return {title:String(job.title||''),company:String(job.company||''),applicationStatus:APPLICATION_STATUSES.includes(job.applicationStatus)?job.applicationStatus:'Saved',dateApplied:String(job.dateApplied||''),requisitionId:String(job.requisitionId||''),note:String(job.note||'')};
}
export function updateApplication(job,fields,today=mountainToday()){
 const next=applicationDetails(fields);
 next.title=next.title.trim();next.company=next.company.trim();next.requisitionId=next.requisitionId.trim();next.note=next.note.trim();
 if(!APPLICATION_STATUSES.includes(fields.applicationStatus))throw new Error('Choose a valid application status.');
 if(!next.title||next.title.length>240)throw new Error('Enter a role title of up to 240 characters.');
 if(next.company.length>160||next.requisitionId.length>100||next.note.length>1000)throw new Error('One or more fields exceed the allowed length.');
 if(!validApplicationDate(next.dateApplied,today))throw new Error('Enter a valid application date that is not in the future.');
 return {...job,...next};
}
export function dateAppliedLabel(date){
 if(!date||!validApplicationDate(date,'9999-12-31'))return '';
 return new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'}).format(new Date(date+'T00:00:00Z'));
}
