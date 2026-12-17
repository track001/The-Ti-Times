const rad=x=>x*Math.PI/180,deg=x=>x*180/Math.PI,R=3440.065; // Earth radius in nautical miles
export function distanceNm(a,b){const d=rad(b.lat-a.lat),l=rad(b.lon-a.lon),h=Math.sin(d/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(l/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(Math.max(0,h))))}
export function bearing(a,b){const p=rad(a.lat),q=rad(b.lat),l=rad(b.lon-a.lon);return (deg(Math.atan2(Math.sin(l)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(l)))+360)%360}
export function projectPosition(a,heading,dist){const p=rad(a.lat),l=rad(a.lon),h=rad(heading),d=dist/R;const q=Math.asin(Math.sin(p)*Math.cos(d)+Math.cos(p)*Math.sin(d)*Math.cos(h));const m=l+Math.atan2(Math.sin(h)*Math.sin(d)*Math.cos(p),Math.cos(d)-Math.sin(p)*Math.sin(q));return {lat:deg(q),lon:(deg(m)+540)%360-180}}
const compass=['N','NE','E','SE','S','SW','W','NW'];
export const direction=(a,b)=>compass[Math.round(bearing(a,b)/45)%8];
export function coarseArea(location){return {lat:Math.round(location.lat*10)/10,lon:Math.round(location.lon*10)/10}}
export function aircraftPass(ac,center,now=Date.now()){
 const distance=distanceNm(center,ac);
 if(!Number.isFinite(distance)||!Number.isFinite(ac.observed)||ac.observed>now+30000||now-ac.observed>150000)return null;
 const age=Math.max(0,(now-ac.observed)/60000);
 const hasTrack=Number.isFinite(ac.track)&&ac.track>=0&&ac.track<360&&Number.isFinite(ac.speed)&&ac.speed>=70;
 let closest=distance,minutes=null,projected=null;
 if(hasTrack){
  const course=bearing(ac,center),angle=rad(((course-ac.track+540)%360)-180);
  const along=distance*Math.cos(angle);
  closest=Math.abs(distance*Math.sin(angle));
  minutes=along/(ac.speed/60)-age;
  projected=projectPosition(ac,ac.track,ac.speed/60*5);
 }
 let status='Nearby';
 if(distance<=4.3)status='Nearly overhead';
 else if(minutes!==null&&minutes>=0&&minutes<=15&&closest<=4.3)status='Passing nearby soon';
 else if(minutes!==null&&minutes<0&&minutes>=-10&&closest<=4.3)status='May have just passed';
 return {...ac,distanceNm:distance,closestNm:closest,minutes,status,projected,direction:direction(center,ac)};
}
export function sortPasses(rows,center,now){const priority={'Nearly overhead':0,'Passing nearby soon':1,'May have just passed':2,Nearby:3};return rows.map(a=>aircraftPass(a,center,now)).filter(Boolean).sort((a,b)=>priority[a.status]-priority[b.status]||a.distanceNm-b.distanceNm)}
export const miles=nm=>Math.round(nm*1.15078);
export function addObservedTrail(previous,rows,now=Date.now()){
 const next={};for(const ac of rows){if(!ac.callsign||!Number.isFinite(ac.observed)||now-ac.observed>150000)continue;const points=(previous[ac.callsign]||[]).filter(x=>now-x.observed<=15*60000);if(!points.length||ac.observed>points.at(-1).observed+3000)points.push({lat:ac.lat,lon:ac.lon,observed:ac.observed});next[ac.callsign]=points.slice(-16)}
 return next;
}
