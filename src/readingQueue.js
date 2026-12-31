// Keep the current view responsive while persisting full reading-history snapshots in order.
export function createReadingQueue({initial={},save,changed,failed,active=()=>true}){
 let confirmed={...initial},pending=[],running=false;
 const apply=(records,{key,url,value})=>{
  const next={...records};
  delete next[url];
  if(value)next[key]=value;else delete next[key];
  return next;
 };
 const current=()=>pending.reduce(apply,confirmed);
 const publish=()=>{if(active())changed(current())};
 async function flush(){
  if(running)return;
  running=true;
  try{
   while(pending.length&&active()){
    const action=pending[0],next=apply(confirmed,action);
    let ok=false;
    try{ok=await save(next)}catch{}
    if(!active())return;
    if(ok)confirmed=next;
    pending.shift();
    publish();
    if(!ok)failed();
   }
  }finally{running=false}
 }
 return {mark(action){
  if(!active())return;
  pending.push(action);
  publish();
  void flush();
 }};
}
