const zone='America/Denver';
export function denverDay(now=Date.now()){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 return p.year+'-'+p.month+'-'+p.day;
}
export function editionSlots(now=Date.now(),history=[]){
 const day=denverDay(now);
 const starts=[Date.parse(day+'T13:00:00Z'),Date.parse(day+'T01:00:00Z')+86400000];
 const format=new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:'numeric',minute:'2-digit',timeZoneName:'short'});
 return starts.map((at,index)=>{
   const run=index+1;const record=Array.isArray(history)?history.find(h=>h.day===day&&h.run===run&&Date.parse(h.scheduledAt)===at&&Date.parse(h.completedAt)>=at&&Date.parse(h.completedAt)<=now):null;
   return {run,at,day,time:format.format(at),status:record?'Published':now<at?'Upcoming':now-at<2*3600000?'Awaiting publication':'Not confirmed',completedAt:record?.completedAt};
 });
}
