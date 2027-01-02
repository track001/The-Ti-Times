// Keep the current view responsive while persisting full reading-history snapshots in order.
export function createReadingQueue({initial={},save,changed,failed,active=()=>true}){
 let confirmed={...initial},pending=[],running=false;
 const apply=(records,{key,url,value})=>{
  const next={...records};
  const old=next['~'+url];
  if(old?.startsWith('headline:'))delete next[old];
  delete next[url];delete next['~'+url];
  if(value&&key!==url&&key.startsWith('headline:'))next['~'+url]=key;
  if(value)next[key]=value;else delete next[key];
  for(const k of Object.keys(next))if(k.startsWith('~')&&!next[next[k]])delete next[k];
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
    try{ok=await save(next,action,apply)}catch{}
    if(!active())return;
    if(ok)confirmed=typeof ok==='object'?ok:next;
    pending.shift();
    publish();
    if(!ok)failed();
   }
  }finally{running=false}
 }
 let revision=0;
 return {async sync(fetchRows){
  if(running||!active())return;
  const ticket=++revision;
  try{const fresh=await fetchRows();if(ticket===revision&&active()&&!running&&fresh){confirmed=fresh;publish()}}catch{}
 },mark(action){
  revision++;
  if(!active())return;
  pending.push(action);
  publish();
  void flush();
 }};
}
