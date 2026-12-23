function dateIndex(value){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error('Choose valid departure and return dates.');
 const t=Date.parse(value+'T00:00:00Z');
 if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==value)throw Error('Choose valid departure and return dates.');
 return t/86400000;
}
export function tripDuration(depart,returnDate){
 const nights=dateIndex(returnDate)-dateIndex(depart);
 if(nights<0)throw Error('Return date must be on or after departure.');
 return {days:nights+1,nights};
}
export function normalizeTrip(data){
 const location=String(data.location||'').trim();
 if(!location||location.length>120)throw Error('Enter a location, up to 120 characters.');
 const depart=String(data.depart||''),returnDate=String(data.returnDate||'');tripDuration(depart,returnDate);
 return {id:data.id,location,depart,returnDate};
}
export function tripLabel(trip){
 const {days,nights}=tripDuration(trip.depart,trip.returnDate);
 return days+' calendar '+(days===1?'day':'days')+' · '+nights+' '+(nights===1?'night':'nights');
}
