// Presentation-only deduplication. Never edit or remove underlying bookings.
const text=v=>String(v??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
const key=r=>r.kind==='Hotels'&&!r.entry.key&&r.entry.name&&r.start&&r.end
  ?[text(r.entry.name),text(r.person),r.start,r.end].join('|'):null;
const confirmation=r=>text(r.entry.confirmation);
const score=r=>Number(r.own)*20+['airport','approval','address','phone','confirmation','room','arrivalTime','exitTime','zone','notes'].filter(k=>r.entry[k]).length;
export function uniqueHotelRows(rows){
 const result=[],groups=new Map();
 for(const row of rows){
  const k=key(row);
  if(!k){result.push(row);continue}
  const list=groups.get(k)||[];
  const slot=list.find(i=>{const a=confirmation(result[i]),b=confirmation(row);return !a||!b||a===b});
  if(slot===undefined){list.push(result.length);groups.set(k,list);result.push(row);continue}
  const old=result[slot],preferred=score(old)>=score(row)?old:row,other=preferred===old?row:old;
  const entry={...other.entry,...Object.fromEntries(Object.entries(preferred.entry).filter(([,v])=>v!==null&&v!==undefined&&v!==''))};
  if((!entry.approval||entry.approval==='Stay')&&other.entry.approval)entry.approval=other.entry.approval;
  const linkedTrips=[...new Map([...(old.linkedTrips||[]),...(row.linkedTrips||[]),...(!old.own?[old.t]:[]),...(!row.own?[row.t]:[])].filter(Boolean).map(t=>[t.id,t])).values()];
  result[slot]={...preferred,entry,index:old.index+' '+row.index,linkedTrips};
 }
 return result;
}
export function isPastFlight(row,now=Date.now()){
 return row.kind==='Flights'&&Number.isFinite(Date.parse(row.entry.arrival))&&Date.parse(row.entry.arrival)<now;
}
