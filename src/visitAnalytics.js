// Deliberately no identity, fingerprint, user session, URL or private content.
const publicTabs={
 ti:['Feed','Church','Current Events','Flight Tracker','Weather','Cyber & Tech','AI & Emerging Technology','DoD · Space & Cyber','Space & Aviation','Climbing','Learning','Daily Games','Wellbeing','Finance','Restaurants of the Week','Entertainment','Streaming','Whiteboard','Piano','Art Gallery','Career','Systems Engineering','Technical Overview'],
 solafliy:['Overview','Current Events','Digital Signal Processing','Electrical Engineering','Quantitative Finance','AI & Emerging Technology','Chess','Speedcubing','Daily Games','Whiteboard','Competition Climbing','Gaming','Streaming','Learning','The Garage','Career Opportunities','The Human Element','Restaurants of the Week','Weather','Flight Tracker','Technical Overview']
};
export const OPT_OUT='newspaper-analytics-opt-out';
export const analyticsKey=paper=>'newspaper-analytics-last:'+paper;
export function privacySignal(navigator){return navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||navigator.doNotTrack==='yes'}
export function visitDecision(last,now){const elapsed=now-last;const prior=Number.isFinite(last)&&last>0&&elapsed>=0;return {visit:!prior||elapsed>=30*60000,returning:prior&&elapsed>=30*60000&&elapsed<=90*86400000}}
export function createVisitTracker({paper,send,storage,privacy,now=Date.now,visible=()=>true}){
 let previous=null;
 return (topic,force=false)=>{
  if(!visible()||privacy()||!publicTabs[paper]?.includes(topic))return false;
  try{
   if(storage.getItem(OPT_OUT)==='1')return false;
   const current=now(),last=Number(storage.getItem(analyticsKey(paper))),decision=visitDecision(last,current);
   if(topic===previous&&!decision.visit){if(!force)storage.setItem(analyticsKey(paper),String(current));return false}
   storage.setItem(analyticsKey(paper),String(current));previous=topic;
   // Silent best-effort counts. Never retry or attach authenticated credentials.
   Promise.resolve(send({p_paper:paper,p_topic:topic,p_visit:decision.visit,p_return:decision.returning})).catch(()=>{});
   return true;
  }catch{return false}
 };
}
