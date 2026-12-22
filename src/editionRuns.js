const zone='America/Denver';
export function denverDay(now=Date.now()){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 return p.year+'-'+p.month+'-'+p.day;
}
export function editionSlots(now=Date.now(),history=[]){
 const day=denverDay(now);
 const starts=[Date.parse(day+'T13:00:00Z'),Date.parse(day+'T01:00:00Z')+86400000];
 const format=new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:'2-digit',hourCycle:'h23',minute:'2-digit',timeZoneName:'short'});
 return starts.map((at,index)=>{
   const run=index+1;const record=Array.isArray(history)?history.find(h=>h.day===day&&h.run===run&&Date.parse(h.scheduledAt)===at&&Date.parse(h.completedAt)>=at&&Date.parse(h.completedAt)<=now):null;
   return {run,at,day,time:format.format(at),status:record?'Published':now<at?'Upcoming':now-at<2*3600000?'Awaiting publication':'Not confirmed',completedAt:record?.completedAt};
 });
}

// Collection schedules are fixed at 01:00 and 13:00 UTC in both repositories.
export function nextEditionRun(now=Date.now()){
 const current=new Date(now); const floor=Date.UTC(current.getUTCFullYear(),current.getUTCMonth(),current.getUTCDate());
 return [floor+3600000,floor+13*3600000,floor+25*3600000].find(at=>at>now);
}
export function editionRunTime(value){
 if(value===null||value===undefined||value==='')return 'Not available';
 const at=typeof value==='number'?value:Date.parse(value);
 if(!Number.isFinite(at))return 'Not available';
 return new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',month:'short',day:'numeric',hour:'2-digit',hourCycle:'h23',minute:'2-digit',timeZoneName:'short'}).format(at);
}

// The main feed includes the civilian equivalent alongside the 24-hour clock.
export function runClock12(value){
 const at=typeof value==='number'?value:Date.parse(value);
 if(!Number.isFinite(at))return '';
 return new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:'numeric',minute:'2-digit',hour12:true}).format(at);
}
