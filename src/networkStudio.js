import {accountStorage,accountReady,getAccountSnapshot,subscribeAccount} from './accountStorage.js'

const studyKey='ti-study-path-v1', progressKey=studyKey+'-progress'
function studyRecord(key){
 try{return JSON.parse(accountStorage.getItem(key)||'null')}catch{return null}
}
function studyAccess(){
 const {user,diningOnly}=getAccountSnapshot()
 return accountReady()&&!diningOnly&&user?.id
}
function updateStudy(p,i,correct,review,now){
 const old=p.scores[i]||{}
 const credit=correct&&review&&old.due&&now>=old.due
 const reviews=(old.reviews||0)+(credit?1:0)
 const due=correct?(!old.done||credit?now+[1,3,7,14][Math.min(3,reviews)]*86400000:old.due):old.due
 return {at:i,scores:{...p.scores,[i]:{done:!!(correct||old.done),attempts:(old.attempts||0)+1,reviews,due}}}
}
function attachStudy(host){
 let current
 function refresh(){
  const id=studyAccess()
  if(current===id)return
  current=id
  host.onclick=null
  host.replaceChildren()
  if(id)mountStudy(host)
 }
 refresh()
 return subscribeAccount(refresh)
}
function mountStudy(host){
 const course=studyRecord(studyKey)
 if(!course?.owner||studyAccess()!==course.owner||!Array.isArray(course.lessons)||!course.lessons.length)return
 const lessons=course.lessons, total=lessons.length
 let p=studyRecord(progressKey)
 if(!p?.scores||!Number.isInteger(p.at)||!lessons[p.at])p={at:0,scores:{}}
 let review=false,answer=null,saving=false,failed=null
 const $=s=>host.querySelector(s)
 const btn=(cmd,title,attr='')=>`<button type="button" data-study="${cmd}" ${attr}>${esc(title)}</button>`
 function render(){
  if(studyAccess()!==course.owner){host.replaceChildren();return}
  const i=p.at
  const [title,idea,analogy,visual,depth,cue,question,choices,key,praise,hint,practice]=lessons[i]
  const done=lessons.filter((_,j)=>p.scores[j]?.done).length
  const due=lessons.map((_,j)=>j).filter(j=>p.scores[j]?.due<=Date.now())
  const recalled=lessons.filter((_,j)=>p.scores[j]?.reviews>0).length
  const good=answer===key
  const next=lessons.findIndex((_,j)=>!p.scores[j]?.done)
  const open=$('details')?.open||false
  const expanded=!review||good
  host.innerHTML=`<style>
  .study{padding:15px;margin:15px 0;border:1px solid #ffffff30;border-radius:18px;background:radial-gradient(ellipse at 10% 0,#45457655,transparent 65%),#191b2b;overflow-wrap:anywhere}
  .study>summary{font:22px Georgia;color:#ffbfcb}.study .row,.study h3,.study details{margin:10px 0}
  .study progress{width:100%;height:10px;accent-color:#7fe7d6}
  .study .picture{display:flex;align-items:center;margin:14px 0;gap:6px}
  .study .picture span{border:1px solid currentColor;border-radius:14px;padding:12px 6px;text-align:center;flex:1;min-width:0}
  .study .picture i{height:1px;width:5%;background:#c7bbff}
  .study .quiz{background:#101422;border-radius:16px;padding:14px;margin:12px 0}
  .study .quiz button{display:block;width:100%;text-align:left;margin-top:7px}
  .study a{color:#91dafa}.study select{width:100%}
  .study button{white-space:normal}
  @container(max-width:520px){.study .picture{flex-direction:column}.study .picture span{width:100%}.study .picture i{height:10px;width:1px}}
  </style><details class="study" ${open?'open':''}><summary>${esc(course.title)} · ${done}/${total}</summary>
  <small>Private study · 3 to 5 minutes</small><p>${esc(course.intro)}</p>
  <progress aria-label="Lessons passed" value="${done}" max="${total}"></progress>
  <p>${done} passed · ${recalled} recalled on a later day · ${due.length} due for review</p>
  <div class="row">${due.length?btn('due','Review one now'):''}${btn('toggle',review?'Read the lesson':'Try from memory')}${btn('lab','Open Mission Lab')}</div>
  <select aria-label="Choose a lesson">${lessons.map(([name],j)=>`<option value="${j}" ${i===j?'selected':''}>${j+1}. ${esc(name)}${p.scores[j]?.done?' · Passed':''}</option>`).join('')}</select>
  <h3 tabindex="-1">${esc(title)}</h3>
  ${expanded?`<p>${esc(idea)}</p><div class="picture">${visual.map((v,n)=>`<span style="color:${palette[n]}">${esc(v)}</span>`).join('<i></i>')}</div>
  <p><b>Picture it.</b> ${esc(analogy)}</p><details><summary>Go deeper</summary><p>${esc(depth)}</p></details>
  <p style="color:#ffd180">${esc(cue)}</p>`:'<p>Try recalling the idea first. You can reopen the lesson whenever you like.</p>'}
  <div class="quiz"><b>${esc(question)}</b>
  ${choices.map((_,j)=>{const k=(j+(review?1:0))%choices.length;return btn('a'+k,choices[k],`aria-pressed="${answer===k}" ${good?'disabled':''}`)}).join('')}
  <p role="status" tabindex="-1" style="color:${good?palette[0]:palette[4]}">${answer===null?'':esc(good?praise:hint)}</p></div>
  ${expanded?`<p><b>Teach it back.</b> ${esc(practice)}</p>`:''}
  ${done===total?'<p>You completed every knowledge check. Try explaining a new scenario without the cards.</p>':''}
  <div class="row">${i?btn('prev','Previous'):''}${next>=0&&next!==i?btn('next','Continue to lesson '+(next+1),'class="primary"'):i<total-1?btn('step','Next lesson'):''}</div>
  <p aria-live="polite" class="sync">${failed?'Progress could not be saved. '+btn('retry','Retry save'):saving?'Saving…':'Progress syncs to your account. Reviews unlock after 1, 3, 7, and then 14 days. Missed days cost nothing.'}</p>
  <details><summary>Public references</summary>${course.sources.filter(([,url])=>/^https:\/\/(www\.jcs|api\.army)\.mil\//.test(url)).map(([name,url])=>`<p><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a></p>`).join('')}</details>
  <details><summary>${esc(course.future)}</summary>${course.plan.map(v=>'<p>'+esc(v)+'</p>').join('')}</details></details>`
  for(const el of host.querySelectorAll('select,button'))if(saving||failed&&el.dataset.study!=='retry')el.disabled=true
  $('select').onchange=e=>move(+e.target.value,false)
 }
 async function persist(value){
  if(saving||studyAccess()!==course.owner)return
  saving=true;failed=null;render()
  const ok=await accountStorage.setItem(progressKey,JSON.stringify(value)).catch(()=>false)
  if(!host.isConnected||studyAccess()!==course.owner)return
  saving=false
  if(ok)p=value
  else failed=value
  render()
  $(failed?'.sync button':answer===null?'h3':'[role=status]')?.focus({preventScroll:true})
 }
 function move(at,mode){
  answer=null;review=mode
  if(at===p.at)render()
  else persist({...p,at})
 }
 host.onclick=e=>{
  e.stopPropagation()
  const cmd=e.target.closest('button')?.dataset.study
  if(!cmd||saving||studyAccess()!==course.owner)return
  if(cmd==='retry')return persist(failed)
  if(cmd==='lab'){
   const panel=host.getRootNode().querySelector('#missionPanel')
   panel.open=true;panel.scrollIntoView({block:'start'});return
  }
  if(cmd==='toggle')return move(p.at,!review)
  if(cmd==='due')return move(Math.max(0,lessons.findIndex((_,j)=>p.scores[j]?.due<=Date.now())),true)
  if(cmd==='next')return move(lessons.findIndex((_,j)=>!p.scores[j]?.done),false)
  if(cmd==='prev'||cmd==='step')return move(p.at+(cmd==='prev'?-1:1),false)
  if(/^a[0-2]$/.test(cmd)){
   answer=+cmd[1]
   persist(updateStudy(p,p.at,answer===lessons[p.at][8],review,Date.now()))
  }
 }
 render()
}

// An intentionally small, undirected forwarding model with explicit endpoint roles.
const palette=['#7fe7d6','#94b7ff','#caabff','#ff9eb0','#ffd180','#97e5a4','#8adaff']
const types=[
 ['Laptop','An endpoint where a person starts a request.','Choose it as From. Follow the first connection to a switch or access point.','Layers 2–3 · A host compares the destination with its local prefix. For a remote IPv4 network, it normally resolves the gateway’s MAC address with ARP.','Which gateway would this host use if the destination were outside its subnet?','M4 5h16v11H4z M2 19h20 M9 16v3m6-3v3'],
 ['Switch','Joins devices on a local network.','Connect several devices to it. Turn it off to see which paths share it.','Layer 2 · A switch learns source MAC addresses per VLAN and uses the destination MAC to forward Ethernet frames. Unknown unicast traffic can be flooded within a VLAN.','Do the two devices share the correct VLAN? Are both ports up?','M2 7h20v10H2z M5 11h2m2 0h2m2 0h2m2 0h2 M5 14h2'],
 ['Router','Moves packets between IP networks.','Use it as a gateway between two groups of devices. Add a second path and compare traces.','Layer 3 · A router selects a next hop using the longest matching prefix, decrements the IPv4 TTL or IPv6 hop limit, and prepares a new link-layer frame.','Does the routing table contain a path back to the sender?','M3 12h18m-4-4 4 4-4 4M7 8l-4 4 4 4M12 3v18m-3-3 3 3 3-3M9 6l3-3 3 3'],
 ['Firewall','Decides which traffic may pass.','Select Block forwarding to model a deny rule. Compare that failure with switching off the device.','Layers 3–7 · Real policies may match zones, addresses, protocol, ports, or application identity. A stateful firewall can track return traffic. This lab has one all-traffic policy.','Is the device powered on but denying transit? Look for a policy decision before replacing a cable.','M2 4h20v16H2z M2 9h20M2 15h20M8 4v5m8-5v5M12 9v6M7 15v5m10-5v5'],
 ['Server','Hosts a service for other devices.','Use it as To. Disable the service to see a request arrive without a successful response.','Layer 7 · A web service can stop listening while the operating system and network interface stay healthy. Reaching the host proves only part of the path.','Is the application running and listening on the expected port?','M4 3h16v7H4zM4 14h16v7H4zM7 6.5h1M7 17.5h1m4-11h5m-5 11h5'],
 ['Wi-Fi AP','Bridges wireless clients onto a wired network.','Place it between a laptop and a switch. Break its uplink while keeping the laptop attached.','Layer 2 · An access point bridges 802.11 traffic to the distribution network. A client can associate successfully even when the wired uplink is unavailable.','Does the client have a wireless association but no path beyond the access point?','M2 8Q12-1 22 8M5 12Q12 5 19 12M8 16Q12 12 16 16M11 20h2'],
 ['DNS','Answers questions about names, such as which address belongs to a website.','Trace to this endpoint separately from the web server. Stop DNS and compare the two results.','Application layer · A resolver answers A or AAAA queries from cache or by following referrals. A direct path to a server can work even when a lookup fails.','Can you reach the resolver? Is the service answering? The lab traces one destination at a time.','M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0 M2 12h20M12 2q-9 10 0 20 9-10 0-20']
]
const edgeKey=(a,b)=>[a,b].sort().join(':')
const device=(id,t,x,y,name=types[t][0])=>({id,t,x,y,name,color:palette[t],up:true,block:false})
const link=(a,b)=>({a,b,id:edgeKey(a,b),up:true})
function starter(){
 return {nodes:[device(1,0,10,50,'My laptop'),device(2,1,30,50),device(3,2,51,50),device(4,3,71,50),device(5,4,90,50,'Web server'),device(6,6,30,17),device(7,5,30,83)],links:[[1,2],[2,3],[3,4],[4,5],[2,6],[2,7]].map(([a,b])=>link(a,b)),from:1,to:5}
}
function trace({nodes,links,from,to}){
 const at=id=>nodes.find(n=>n.id===id)
 const between=(a,b)=>links.find(l=>l.id===edgeKey(a,b))
 const failure=(id,i)=>{
  const n=at(id)
  if(!n.up)return 'Device offline'
  if(i>0&&id!==to&&n.t===3&&n.block)return 'Forwarding denied'
  if(id===to&&[4,6].includes(n.t)&&n.block)return 'Service stopped'
 }
 function search(healthy){
  const queue=[[from]],seen=new Set([from])
  for(const path of queue){
   const id=path.at(-1)
   if(healthy===true&&failure(id,path.length-1))continue
   if(id===to)return path
   if(id!==from&&![1,2,3,5].includes(at(id).t))continue
   for(const l of links){
    if(healthy&&!l.up)continue
    const next=l.a===id?l.b:l.b===id?l.a:null
    if(next!=null&&!seen.has(next)){seen.add(next);queue.push([...path,next])}
   }
  }
 }
 if(!at(from)||!at(to)||from===to)return []
 const path=search(true)||search("links")||search(false)
 if(!path)return [{id:from,error:'No connected path. Join the two sides through a forwarding device.'}]
 const steps=[]
 for(const [i,id] of path.entries()){
  const edge=i?between(path[i-1],id):null
  if(edge&&!edge.up){steps.push({edge:edge.id,id:path[i-1],error:'Link down'});break}
  const error=failure(id,i)
  steps.push({id,error})
  if(error)break
 }
 return steps
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=t=>`<svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${types[t][5]}"/></svg>`
const storage='ti-topology-v1'
const style=`
#missionStatus{overflow-wrap:anywhere}
#missionPanel{margin:14px 0;background:#ffffff05;border:1px solid #ffffff24;border-radius:16px;padding:10px 14px;min-width:0}
#missionPanel>summary{font:21px Georgia;color:#ffbbcb}
#mission .row{margin:9px 0;overflow-wrap:anywhere}
#mission button{overflow-wrap:anywhere}
.mview{overflow:auto;max-height:440px;border-radius:15px;background:#101322;margin:12px 0}
.mgrid{display:grid;grid-template-columns:repeat(5,154px);gap:46px;width:max-content;padding:15px;position:relative}
.mgrid svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.mc{display:grid;gap:5px;text-align:left;width:100%;margin-top:12px;border-color:var(--tone);color:var(--tone);min-height:77px;background:#202337}
.mc span{font-size:12px}
.mc[aria-pressed=true]{box-shadow:0 0 16px #b998fb55;background:#373451}
.medit{background:#ffffff06;border-radius:14px;padding:12px}
.medit label{min-width:0;max-width:100%}
.medit input{flex:1 1 185px}

:host{display:block;min-width:0;margin:18px 0;color:#f4f4ff;font:14px/1.5 system-ui;container-type:inline-size;color-scheme:dark}
*{box-sizing:border-box} [hidden]{display:none!important}
section{background:radial-gradient(ellipse at 80% 0%,#41274188,transparent 45%),#141622;border-radius:24px;padding:20px;border:1px solid #ffffff20}
h2,h3,p{margin:0}h2,h3{font:normal 30px/1.2 Georgia,serif}h3{font-size:22px}small{color:#f9adbf;font-size:11px;letter-spacing:.14em;text-transform:uppercase;font-weight:650}
p,.muted{color:#c5c8df}p{margin-top:6px}summary{color:#c9b7ff;cursor:pointer;padding:8px 0}
.row,header,.run,.tools,.colors{display:flex;align-items:center;flex-wrap:wrap;gap:7px}header{justify-content:space-between;gap:12px}
button,select,input{max-width:100%;min-width:0;cursor:pointer;background:#ffffff09;color:inherit;border:1px solid #ffffff24;border-radius:12px;font:inherit;font-size:13px;padding:9px 12px;line-height:1.35}
select,option,input{background:#1d2031}input{cursor:text;width:100%}button:hover,button[aria-pressed=true]{background:#aaa2ff18;border-color:#c5baff88;box-shadow:0 0 15px #b3a1ff17}
button:disabled{opacity:.4;cursor:default}button:focus-visible,summary:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid #90eadb;outline-offset:2px}
button.primary{background:#a0efde;color:#102835;font-weight:700}button.danger,.bad{color:#ffadb9} .ok{color:#93ecd9}
.tray{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin:17px 0 12px}
.tray button{touch-action:none;display:grid;place-items:center;gap:4px;padding:10px 1px;color:var(--ink);background:linear-gradient(150deg,color-mix(in srgb,var(--ink) 10%,transparent),transparent);border-color:color-mix(in srgb,var(--ink) 23%,transparent)}
.tray button:hover{border-color:var(--ink)}.tools{margin-bottom:9px}
.hint{font-size:13px;margin-bottom:10px;min-height:20px;color:#dad8ed}
.main{display:grid;gap:14px;grid-template-columns:minmax(0,1fr) 265px}
aside{padding:15px;background:#ffffff05;border-radius:18px;border:1px solid #ffffff16;min-width:0;overflow-wrap:anywhere}
aside label{display:block;margin-top:12px;color:#d9dbee;font-size:13px}aside input{margin-top:4px}
aside .row{margin-top:10px}aside details{margin-top:10px;border-top:1px solid #ffffff1a}
.colors{gap:6px;margin-top:10px}.colors button{height:26px;width:26px;background:var(--ink);padding:0;border:3px solid #202332;border-radius:50%}.colors button[aria-pressed=true]{outline:1px solid white}
.stage{min-width:0;container-type:inline-size}
.board{isolation:isolate;position:relative;border-radius:18px;overflow:hidden;height:380px;background:radial-gradient(#aeb6ea21 .85px,transparent 1px) 0 0/17px 17px,radial-gradient(ellipse at 40% 0%,#222947,transparent 66%),radial-gradient(ellipse at 95% 95%,#371f36,transparent 60%),#0d101f;border:1px solid #ffffff18}
.wires{position:absolute;width:100%;height:100%;inset:0;overflow:visible}
.wires line{stroke:#7582ab;stroke-width:2;vector-effect:non-scaling-stroke;cursor:pointer}.wires line.hit{stroke:transparent;stroke-width:18;pointer-events:stroke}
.wires .on{stroke:#8cf3e2;stroke-width:3}.wires .off{stroke:#ff8ea8;stroke-dasharray:6 5}.wires .selected{stroke:#ffda8e;stroke-width:4}
.node{position:absolute;transform:translate(-50%,-50%);display:grid;justify-items:center;padding:0;border:0;touch-action:none;cursor:grab;user-select:none;color:var(--ink);background:none;width:18%;max-width:99px;z-index:2}
.node:hover{background:none;box-shadow:none}.node b,.ghost{display:grid;place-items:center;width:49px;height:47px;border-radius:16px;border:1px solid currentColor;background:linear-gradient(145deg,color-mix(in srgb,currentColor 20%,#101426),#151729);box-shadow:0 0 18px color-mix(in srgb,currentColor 14%,transparent)}
.node strong{position:absolute;top:calc(100% + 4px);font-size:12px;font-weight:550;color:#f6f4ff;background:#101322ee;border-radius:6px;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:1px 4px}
.node.chosen b{outline:1px solid currentColor;outline-offset:4px}.node i{position:absolute;top:-9px;left:55%;background:#30213a;color:#ffc1ca;border-radius:7px;font:600 10px system-ui;padding:2px 4px}.node.off b{border-style:dashed;color:#ff9db0}
.ghost{position:fixed;transform:translate(-50%,-50%);z-index:999;pointer-events:none}
.packet{pointer-events:none;position:absolute;transform:translate(-50%,-50%);width:14px;height:14px;border-radius:50%;box-shadow:0 0 12px 4px #ffc77999;background:#ffe198;border:2px solid #fff5db;z-index:3}
.packet.fail{background:#ff7180;box-shadow:0 0 16px #ff506b}.packet.end{background:#77f9d9;box-shadow:0 0 16px #65ffd7}
.run{margin-top:12px}.run label{display:grid;gap:4px;flex:1;min-width:95px;color:#d7d6e9;font-size:12px}.run select{width:100%}.run button{align-self:end}
.log{background:#101320;padding:12px;border-radius:14px;margin-top:10px;overflow-wrap:anywhere;min-height:70px}.log p{font-size:13px}
footer{margin-top:14px;color:#bbbfd9;font-size:12px}.empty{position:absolute;inset:40% 8% auto;text-align:center;color:#d3caee;pointer-events:none}
@container (max-width:900px){.main{grid-template-columns:1fr}.tray{grid-template-columns:repeat(4,1fr)}}
@container (max-width:560px){.board{height:485px}.node{width:30%}.node b{height:40px;width:43px;border-radius:13px}.node strong{font-size:11px}}
@container (max-width:500px){section{padding:12px}h2{font-size:25px}.tray button{font-size:11px}.run button{padding-inline:10px}.run label{min-width:42%}.tools button{padding:8px}.tray{gap:4px}aside{padding:12px}}
`
class NetworkStudio extends HTMLElement{
 constructor(){super();this.ui=this.attachShadow({mode:'open'})}
 disconnectedCallback(){this.stopStudy?.();clearTimeout(this.timer);this.observer?.disconnect()}
 connectedCallback(){
 const ui=this.ui,$=q=>ui.querySelector(q)
 ui.innerHTML=`<style>${style}</style><section aria-label="Network studio">
 <header><div><small>Learning · Interactive lab</small><h2>Network studio</h2></div>
 <div class="row"><button id="sample">Starter network</button><button id="blank">Blank canvas</button><button id="undo">Undo</button></div></header>
 <div id="personalStudy"></div>
 <p>Drag a device onto the grid or tap to add it. Select a device to explore how it works.</p>
 <div class="tray">${types.map(([name],i)=>`<button data-add="${i}" aria-label="Add ${name}" style="--ink:${palette[i]}">${icon(i)}${name}</button>`).join('')}</div>
 <div class="tools"><button id="wire">Connect</button><button id="fault">Try an outage</button><button id="fix">Repair all</button><span class="muted" id="count"></span></div>
 <div class="hint" role="status"></div><div id="missionStatus" role="status"></div>
 <div class="main"><div class="stage">
 <div class="board" aria-label="Topology canvas"></div>
 <div class="run"><label>From<select id="from"></select></label><label>To<select id="to"></select></label><button class="primary" id="send">Send packet</button><button id="step">Step</button></div>
 <div class="log" aria-live="polite"></div>
 <details><summary>Connections and link controls</summary><div class="row" id="links"></div></details>
 </div><aside></aside></div>
 <details id="missionPanel"><summary>Mission lab · Decomposition and dependency map</summary><div id="mission"></div></details>
 <footer><span id="storage"></span> Use fictional labels only. This model follows the fewest working links. It assumes compatible addressing and preconfigured forwarding. Real paths also depend on routing tables, VLANs, and policy. No real traffic is sent.</footer>
 </section>`
 const board=$('.board'),aside=$('aside'),hint=$('.hint')
 let graph=starter(),selected=1,edge=null,technical=false,wire=false,first=null,drag=null,suppress=false
 let steps=[],cursor=-1,running=false,history=[],oldWidth=0
 const node=id=>graph.nodes.find(n=>n.id===id),cable=id=>graph.links.find(l=>l.id===id)
 const label=id=>esc(node(id).name),pair=l=>label(l.a)+' and '+label(l.b)
 const compact=()=>board.clientWidth<=560
 const xy=n=>compact()?[n.y,n.x]:[n.x,n.y]
 const anchor=n=>{const [x,y]=xy(n);return 'left:'+x+'%;top:'+y+'%'}
 const clamp=(v,lo,hi)=>Math.min(hi,Math.max(v,lo))
 const position=(x,y)=>{
  const r=board.getBoundingClientRect(),px=clamp(100*(x-r.left)/r.width,compact()?16:10,compact()?84:90),py=clamp(100*(y-r.top)/r.height,10,compact()?89:85)
  return compact()?{x:py,y:px}:{x:px,y:py}
 }
 try{
  const g=JSON.parse(localStorage.getItem(storage))
  if(g&&Array.isArray(g.nodes)&&Array.isArray(g.links)&&g.nodes.every(n=>Number.isInteger(n.id)&&types[n.t]&&palette.includes(n.color)&&Number.isFinite(n.x)&&Number.isFinite(n.y)&&typeof n.name==='string')&&g.links.every(l=>g.nodes.some(n=>n.id===l.a)&&g.nodes.some(n=>n.id===l.b)&&l.id===edgeKey(l.a,l.b)))graph=g
 }catch{}
 if(graph.mission){
  const m=graph.mission
  if(!Array.isArray(m)||m[0]?.k!==0||new Set(m.map(n=>n?.id)).size!==m.length||
    !m.every(n=>Number.isSafeInteger(n?.id)&&Number.isInteger(n.k)&&n.k>=0&&n.k<=4&&typeof n.name==='string'&&Array.isArray(n.deps)&&n.deps.every(id=>m.some(x=>x?.id===id&&x.k===n.k+1))))delete graph.mission
 }
 selected=graph.nodes[0]?.id
 // Mission dependencies are stored with the topology so Undo restores both together.
 const lab=$('#mission')
 let focusId=1
 const levels=['Mission','Thread','Task','Service','Path']
 function exercise(){
  const row=(id,k,name,deps=[],extra={})=>({id,k,name,deps,...extra})
  return [
   row(1,0,'Publish the Aurora sky bulletin',[2,3]),
   row(2,1,'Prepare forecast',[4,5]),row(3,1,'Notify readers',[6]),
   row(4,2,'Locate the archive',[7]),row(5,2,'Read sky imagery',[8]),
   row(6,2,'Post the bulletin',[7,8]),
   row(7,3,'Name lookup',[9]),row(8,3,'Archive access',[10]),
   row(9,4,'Resolve archive name',[],{a:1,b:6}),row(10,4,'Reach archive',[],{a:1,b:5})
  ]
 }
 function mapMission(){
  const list=graph.mission||[]
  const find=id=>list.find(n=>n.id===id)
  const active=find(focusId)||list[0]
  const intro='<p>Fictional practice only. One mission per topology. Starting another example, mission, or network replaces the current map. Use Undo for edits, including resets.</p>'
  const start='<button data-m="example">Aurora example</button><button data-m="new">Blank mission</button>'
  const summary=$('#missionStatus')
  summary.textContent=''
  if(!active){
   lab.innerHTML=intro+'<p>Build a mission from threads, ordered tasks, supporting services, and network paths. Aurora uses the starter laptop, DNS server, and web server. You can reassign each path.</p><div class="row">'+start+'</div>'
   return
  }
  focusId=active.id
  const state=new Map(),routes=new Map()
  for(const n of [...list].sort((a,b)=>b.k-a.k)){
   if(n.k===4){
    const steps=trace({...graph,from:n.a,to:n.b})
    routes.set(n,steps)
    state.set(n,!steps.length?'Unmapped':steps.at(-1).error?'Blocked':'Ready')
   }else{
    const flags=n.deps.map(id=>state.get(find(id)))
    const decisive=n.any?'Ready':'Blocked'
    state.set(n,flags.includes(decisive)?decisive:!flags.length||flags.includes('Unmapped')?'Unmapped':n.any?'Blocked':'Ready')
   }
  }
  const color={Ready:'#7fe7d6',Blocked:'#ff9eb0',Unmapped:'#ffd180'}
  summary.style.color=color[state.get(list[0])]
  summary.textContent='Mission · '+state.get(list[0])+' · '+list.filter(n=>list[0].deps.includes(n.id)).map(n=>n.name+' ('+state.get(n)+')').join(', ')
  const related=new Set([active.id])
  function walk(n,up){
   for(const x of list)if(!related.has(x.id)&&(up?x.deps.includes(n.id):n.deps.includes(x.id))){
    related.add(x.id);walk(x,up)
   }
  }
  walk(active,true);walk(active,false)
  const btn=(action,title,id='',attrs='')=>`<button data-m="${action}" data-ref="${id}" ${attrs}>${title}</button>`
  const columns=levels.map((_,k)=>list.filter(n=>n.k===k))
  const cards=columns.map((col,k)=>`<div><small>${levels[k]}</small>${col.map(n=>btn('pick',
    `<strong>${esc(n.name)}</strong><span style="color:${color[state.get(n)]}">${state.get(n)}${k===4?'':n.any?' · Any':' · All'}</span>`,
    n.id,`class="mc" aria-pressed="${n===active}" style="--tone:${palette[k]};opacity:${related.has(n.id)?1:.63}"`)).join('')}</div>`).join('')
  const options=id=>'<option value="">Choose device</option>'+graph.nodes.map(n=>`<option value="${n.id}" ${n.id===id?'selected':''}>${label(n.id)}</option>`).join('')
  const a=active,steps=routes.get(a)
  const children=a.deps.map(find)
  const candidates=list.filter(x=>x.k===a.k+1&&!children.includes(x))
  const parents=list.filter(x=>x.deps.includes(a.id))
  const controls=steps?`
   <div class="row"><label>From<select data-end="a">${options(a.a)}</select></label><label>To<select data-end="b">${options(a.b)}</select></label>
   ${btn('trace','Show in network', '',steps.length?'':'disabled')}</div>
   <p>${steps.length?steps.map(s=>label(s.id)).join(' / '):'Choose two different devices.'} ${esc(steps.at(-1)?.error||'')}</p>`:`
   <div class="row"><label>Requires <select id="rule"><option>All</option><option ${a.any?'selected':''}>Any</option></select></label>
   ${btn('add','Add '+levels[a.k+1].toLowerCase())}
   ${candidates.length?`<select aria-label="Link existing dependency" id="reuse"><option value="">Link existing…</option>${candidates.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select>`:''}</div>
   ${children.map((x,i)=>`<div class="row">${btn('pick',(i+1)+'. '+esc(x.name),x.id)}${i?btn('earlier','Move earlier',x.id):''}${btn('unlink','Unlink',x.id)}</div>`).join('')}
   ${children.length?'':'<p>Add or link a dependency to complete this branch.</p>'}`
  const old=lab.querySelector('.mview')
  const left=old?.scrollLeft||0,top=old?.scrollTop||0
  lab.innerHTML=intro+`
   <div class="row"><strong style="color:${color[state.get(list[0])]}">Mission · ${state.get(list[0])}</strong>${start}</div>
   <p>Select a card to highlight what it supports and what it needs. Scroll across to follow the lines. Numbers below show the planned order. Availability reflects dependencies only.</p>
   <div class="mview" tabindex="0" aria-label="Mission dependency map"><div class="mgrid"><svg aria-hidden="true"></svg>${cards}</div></div>
   <div class="medit"><small>Editing ${levels[a.k]}</small>
   <div class="row"><input aria-label="Fictional label" maxlength="48" value="${esc(a.name)}">${a.k?btn('delete','Delete everywhere'):''}</div>
   ${a.k?'<div class="row">Supports '+(parents.map(x=>btn('pick',esc(x.name),x.id)).join('')||'nothing yet. Select a parent and link this card.')+'</div>':''}
   ${controls}</div>
   <details><summary>Practice drill · Which threads share a dependency?</summary>
   <p>With Aurora on the starter network, predict what happens if name lookup stops. Select the DNS server above and stop its service. Trace both threads, then use Repair all.</p>
   <details><summary>Check your reasoning</summary><p>Both threads require name lookup. The archive can still be reachable by its network path while the bulletin is blocked. Try adding an alternate lookup path under Name lookup and choose Any. Only a working substitute should count.</p></details></details>`
  const view=lab.querySelector('.mview')
  view.scrollLeft=left;view.scrollTop=top
  const input=lab.querySelector('input')
  let changed=false
  input.oninput=()=>{
   if(!changed){snapshot();changed=true}
   a.name=input.value.trim()||levels[a.k]
   lab.querySelector('.mc[aria-pressed=true] strong').textContent=a.name
   save();lines()
  }
  function lines(){
   const grid=lab.querySelector('.mgrid')
   if(!grid?.offsetWidth)return
   const card=n=>grid.querySelector('.mc[data-ref="'+n.id+'"]')
   grid.querySelector('svg').innerHTML=list.flatMap(n=>n.deps.map(id=>{
    const x=find(id),b=card(n),c=card(x)
    const l=b.offsetLeft+b.offsetWidth,r=c.offsetLeft,y=b.offsetTop+b.offsetHeight/2,z=c.offsetTop+c.offsetHeight/2
    return `<path d="M${l} ${y} C${l+24} ${y} ${r-24} ${z} ${r} ${z}" fill="none" stroke="${color[state.get(x)]}" opacity="${related.has(id)&&related.has(n.id)?1:.22}" stroke-width="2" ${state.get(x)==='Blocked'?'stroke-dasharray="4 3"':''}/>`
   })).join('')
  }
  lab.drawLines=lines
  lines()
 }
 lab.onchange=e=>{
  const a=graph.mission.find(n=>n.id===focusId),t=e.target
  if(t.id==='rule')edit(()=>a.any=t.value==='Any','Dependency rule changed.')
  if(t.id==='reuse'&&t.value)edit(()=>a.deps.push(+t.value),'Dependency linked.')
  if(t.dataset.end)edit(()=>a[t.dataset.end]=+t.value,'Path updated.')
 }
 lab.onclick=e=>{
  e.stopPropagation()
  const t=e.target.closest('[data-m]')
  if(!t)return
  const list=graph.mission||[],a=list.find(n=>n.id===focusId),id=+t.dataset.ref
  const change=fn=>edit(fn,'Mission updated. Undo restores the previous state.')
  switch(t.dataset.m){
   case 'example':case 'new':
    change(()=>{
     focusId=1
     graph.mission=t.dataset.m==='new'?[{id:1,k:0,name:'New mission',deps:[]}]:exercise()
     if(![0,1,2,3,4,6].every((type,i)=>node(i+1)?.t===type)){
      for(const n of graph.mission)if(n.k===4){delete n.a;delete n.b}
     }
    });break
   case 'pick':focusId=id;mapMission();break
   case 'add':
    change(()=>{
     focusId=Math.max(...list.map(n=>n.id))+1
     list.push({id:focusId,k:a.k+1,name:'New '+levels[a.k+1].toLowerCase(),deps:[]})
     a.deps.push(focusId)
    });lab.querySelector('input').select();break
   case 'unlink':change(()=>a.deps=a.deps.filter(i=>i!==id));break
   case 'earlier':change(()=>{const i=a.deps.indexOf(id);a.deps.splice(i,1);a.deps.splice(i-1,0,id)});break
   case 'delete':change(()=>{
    focusId=list.find(n=>n.deps.includes(a.id))?.id||1
    for(const n of list)n.deps=n.deps.filter(i=>i!==a.id)
    graph.mission=list.filter(n=>n!==a)
   });break
   case 'trace':
    graph.from=a.a;graph.to=a.b;reset();save();render('Mission path selected.')
    $('#send').click();board.scrollIntoView({block:'center'});return
  }
  const current=lab.querySelector('.mc[aria-pressed=true]')
  if(current)current.closest('.mview').scrollTo(current.offsetLeft-15,current.offsetTop-33)
 }
 $('#missionPanel').ontoggle=()=>lab.drawLines?.()

 function save(){
  try{localStorage.setItem(storage,JSON.stringify(graph));$('#storage').textContent='Autosaved in this browser. '}
  catch{$('#storage').textContent='Storage unavailable. This session only. '}
 }
 function stop(){clearTimeout(this.timer);running=false;$('#send').textContent='Send packet'}
 const halt=stop.bind(this)
 function reset(){halt();steps=[];cursor=-1}
 function snapshot(){history.push(JSON.stringify(graph));if(history.length>60)history.shift();$('#undo').disabled=false}
 function edit(fn,msg){reset();snapshot();fn();save();render(msg)}
 function clean(){edge=null;wire=false;first=null}
 function render(msg){
  mapMission()
  if(!node(selected)&&!edge)selected=graph.nodes[0]?.id
  if(!node(graph.from))graph.from=graph.nodes[0]?.id
  if(!node(graph.to))graph.to=graph.nodes.find(n=>n.id!==graph.from)?.id
  for(const id of ['from','to']){
   $('#'+id).innerHTML=graph.nodes.map(n=>`<option value="${n.id}">${label(n.id)}</option>`).join('')
   $('#'+id).value=graph[id]??''
  }
  $('#send').disabled=$('#step').disabled=!graph.from||!graph.to||graph.from===graph.to
  $('#wire').setAttribute('aria-pressed',wire)
  $('#undo').disabled=!history.length
  $('#count').textContent=graph.nodes.length+' devices · '+graph.links.length+' links'
  if(msg!=null)hint.textContent=msg
  $('#links').innerHTML=graph.links.map(l=>`<button data-link="${l.id}">${pair(l)} · ${l.up?'Up':'Down'}</button>`).join('')||'Select Connect and choose two devices.'
  draw();inspect();log()
 }
 function draw(){
  const route=steps.slice(0,cursor+1)
  const wires=graph.links.map(l=>{
   const [x,y]=xy(node(l.a)),[u,v]=xy(node(l.b))
   const used=route.some((s,i)=>i&&!s.edge&&edgeKey(route[i-1].id,s.id)===l.id)
   const coords=`x1="${x}" y1="${y}" x2="${u}" y2="${v}"`
   return `<line ${coords} class="${used?'on ':''}${l.id===edge?'selected ':''}${l.up?'':'off'}"/><line ${coords} class="hit" data-link="${l.id}"/>`
  }).join('')
  board.innerHTML=`<svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${wires}</svg>`+graph.nodes.map(n=>{
   const flag=!n.up?'Off':n.block?(n.t===3?'Deny':'Stopped'):''
   return `<button data-id="${n.id}" aria-label="${label(n.id)} ${types[n.t][0]} ${flag}" title="${label(n.id)}" class="node ${n.id===selected?'chosen':''} ${flag?'off':''}" style="${anchor(n)};--ink:${n.color}"><b>${icon(n.t)}</b><strong>${label(n.id)}</strong>${flag?'<i>'+flag+'</i>':''}</button>`
  }).join('')+(graph.nodes.length?'':'<div class="empty">Add a laptop and a server to begin.</div>')
  const pos=step=>{
   if(!step.edge)return xy(node(step.id))
   const l=cable(step.edge),a=xy(node(l.a)),b=xy(node(l.b))
   return a.map((v,i)=>(v+b[i])/2)
  }
  const point=s=>{const [x,y]=pos(s);return {left:x+'%',top:y+'%'}}
  if(cursor>=0){
   const dot=document.createElement('span')
   dot.className='packet '+(steps[cursor].error?'fail':cursor===steps.length-1?'end':'')
   Object.assign(dot.style,point(steps[cursor]));board.append(dot)
   if(cursor>0&&!matchMedia('(prefers-reduced-motion: reduce)').matches)dot.animate([point(steps[cursor-1]),point(steps[cursor])],{duration:720,easing:'ease-in-out'})
  }
 }
 function inspect(){
  const l=cable(edge),n=node(selected)
  if(l){aside.innerHTML=`<small>Selected link</small><h3>${pair(l)}</h3><p>Traffic can travel in either direction while the link is up. A dashed pink line marks an outage.</p><div class="row"><button id="cut">${l.up?'Disconnect link':'Restore link'}</button><button id="remove" class="danger">Delete link</button></div>`;return}
  if(!n){aside.innerHTML='<h3>Build a path</h3><p>Add devices from the tray. Connect them, choose your endpoints, then send a packet. Select a line to disconnect it.</p>';return}
  const [name,what,action,detail,check]=types[n.t]
  aside.innerHTML=`<small style="color:${n.color}">${n.up?'Online':'Offline'} · ${graph.links.filter(l=>l.a===n.id||l.b===n.id).length} links</small>
  <h3>${name}</h3><p>${what}</p><p>${action}</p>
  <details ${technical?'open':''}><summary>Technical view</summary><p>${detail}</p><p class="ok">${check}</p></details>
  <label>Device label<input id="label" maxlength="32" value="${label(n.id)}"></label>
  <div class="colors" aria-label="Device color">${palette.map((c,i)=>`<button data-color="${i}" style="--ink:${c}" aria-pressed="${n.color===c}" aria-label="${['Mint','Blue','Lilac','Rose','Amber','Green','Sky'][i]}"></button>`).join('')}</div>
  <div class="row"><button id="power">${n.up?'Power off':'Power on'}</button>${[3,4,6].includes(n.t)?'<button id="block">'+(n.t===3?n.block?'Allow forwarding':'Block forwarding':n.block?'Start service':'Stop service')+'</button>':''}<button id="remove" class="danger">Delete device</button></div>`
  const details=aside.querySelector('details')
  details.ontoggle=()=>{if(details.isConnected)technical=details.open}
  const field=$('#label')
  let changed=false
  field.oninput=()=>{
   if(!changed){snapshot();changed=true}
   reset();n.name=field.value.trim()||name;save();draw();log();mapMission()
   for(const select of ui.querySelectorAll('#from,#to'))for(const o of select.options)if(+o.value===n.id)o.textContent=n.name
   for(const b of ui.querySelectorAll('#links button')){const l=cable(b.dataset.link);b.innerHTML=pair(l)+' · '+(l.up?'Up':'Down')}
  }
  field.onblur=()=>{field.value=n.name;changed=false}
 }
 function log(){
  const s=steps[cursor],el=$('.log')
  if(!s){el.textContent=$('#send').disabled?'Choose two different devices.':'Send a packet to watch the path, or use Step to advance one hop at a time.';return}
  const n=node(s.id),last=cursor===steps.length-1
  const title=s.error?'Stopped · '+(s.edge?pair(cable(s.edge)):label(s.id)):last?'Delivered to '+label(s.id):cursor?'Hop '+cursor+' · '+label(s.id):'Starting at '+label(s.id)
  const reason=s.error?s.error+'. '+(s.edge?'Select the dashed link and restore it.':s.error==='Device offline'?'Select this device and power it on.':s.error==='Forwarding denied'?'Select the firewall and allow forwarding.':s.error==='Service stopped'?'The host is reachable. Start its service.':''):last?'The simulated request reached its destination.':cursor===0?'Sending to '+label(graph.to)+'.':['','Forwards the frame along the local path.','Forwards the packet toward the destination network.','Policy allows this packet through.','','Bridges the wireless and wired networks.'][n.t]
  el.innerHTML=`<strong class="${s.error?'bad':'ok'}">${title}</strong><p>${reason}</p><p>${steps.slice(0,cursor+1).filter(x=>!x.edge).map(x=>label(x.id)).join(' · ')}</p>`
 }
 const advance=()=>{
  if(cursor<0||cursor===steps.length-1){steps=trace(graph);cursor=-1}
  if(!steps.length)return
  cursor++;draw();log()
  if(cursor===steps.length-1)halt()
  else if(running)this.timer=setTimeout(advance,1450)
 }
 const add=(t,pos)=>{
  const id=Math.max(0,...graph.nodes.map(n=>n.id))+1
  if(!pos){
   const spots=[50,17,83,33,67].flatMap(y=>[10,30,50,70,90].map(x=>({x,y})))
   pos=spots.find(p=>graph.nodes.every(n=>Math.abs(n.x-p.x)>16||Math.abs(n.y-p.y)>24))||{x:50,y:50}
  }
  clean();selected=id
  const count=graph.nodes.filter(n=>n.t===t).length
  edit(()=>graph.nodes.push(device(id,t,pos.x,pos.y,types[t][0]+(count?' '+(count+1):''))),'Device added. Select Connect to join it to the network.')
 }
 const choose=id=>{
  selected=id;edge=null
  if(!wire){render('Drag to move, or use arrow keys on the selected device.');return}
  if(!first){first=id;render('Choose a second device to connect to '+node(id).name+'.');return}
  if(first===id||cable(edgeKey(first,id))){render('Choose a different device without an existing link.');return}
  const l=link(first,id);clean();edit(()=>graph.links.push(l),'Connected. Try sending a packet.')
 }
 for(const key of ['from','to'])$('#'+key).onchange=e=>{graph[key]=+e.target.value;reset();save();render('Endpoints updated.')}
 $('section').onclick=e=>{
  if(suppress&&e.detail){suppress=false;return}
  const target=e.target.closest('button,[data-link]')
  if(!target)return
  const d=target.dataset,n=node(selected),l=cable(edge)
  if(d.add!=null)return add(+d.add)
  if(d.id){choose(+d.id);board.querySelector('[data-id="'+d.id+'"]')?.focus({preventScroll:true});return}
  if(d.link){clean();edge=d.link;selected=null;render('Link selected. Change its status in the inspector.');return}
  if(d.color!=null)return edit(()=>n.color=palette[+d.color],'Color updated.')
  switch(target.id){
   case 'send':
    if(running){halt();target.textContent='Resume';return}
    running=true;target.textContent='Pause';advance();break
   case 'step': halt();advance();break
   case 'wire': wire=!wire;first=null;render(wire?'Select the first device, then the second.':'Connection mode off.');break
   case 'sample':case 'blank':
    clean();selected=null;edit(()=>graph=target.id==='sample'?starter():{nodes:[],links:[]},'Use Undo to restore your previous layout.');break
   case 'undo':if(history.length){clean();reset();graph=JSON.parse(history.pop());save();render('Last change undone.')}break
   case 'power':edit(()=>n.up=!n.up,'Power changed. Send again to check the path.');break
   case 'block':edit(()=>n.block=!n.block,'Setting changed. Send again to test it.');break
   case 'cut':edit(()=>l.up=!l.up,'Link status changed. Test for another path.');break
   case 'fix':edit(()=>{graph.links.forEach(l=>l.up=true);graph.nodes.forEach(n=>{n.up=true;n.block=false})},'Power, services, links, and forwarding restored. Deleted connections must be rebuilt.');break
   case 'remove':
    edit(()=>{if(l)graph.links=graph.links.filter(v=>v!==l)
     else{for(const path of graph.mission||[])for(const key of ['a','b'])if(path[key]===n.id)delete path[key]
      graph.nodes=graph.nodes.filter(v=>v!==n);graph.links=graph.links.filter(v=>v.a!==n.id&&v.b!==n.id)}
     clean();selected=null},'Removed. Undo restores the previous layout.');break
   case 'fault':{
    const route=trace(graph)
    if(!route.length||route.at(-1).error){hint.textContent='Start with a working path between two different devices.';break}
    const choices=route.slice(1).map((s,i)=>()=>cable(edgeKey(route[i].id,s.id)).up=false)
    route.slice(1).forEach(s=>{const v=node(s.id);choices.push(()=>v.up=false);if(v.t===3&&v.id!==graph.to||[4,6].includes(v.t))choices.push(()=>v.block=true)})
    clean();edit(choices[Math.floor(Math.random()*choices.length)],'One fault added. Send a packet, find the fault, and repair it. A backup path may still work.');break
   }
  }
 }
 $('section').onpointerdown=e=>{
  suppress=false
  const b=e.target.closest('[data-add],[data-id]')
  if(!b||e.button!==0||drag)return
  const n=node(+b.dataset.id)
  drag={id:e.pointerId,b,n,x:e.clientX,y:e.clientY,went:false}
  b.setPointerCapture(e.pointerId)
 }
 $('section').onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  if(!drag.went&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return
  if(!drag.went){
   drag.went=true;halt()
   const ghost=document.createElement('span'),t=drag.n?.t??+drag.b.dataset.add
   ghost.className='ghost';ghost.innerHTML=icon(t);ghost.style.color=drag.n?.color||palette[t]
   ui.append(ghost);drag.ghost=ghost
  }
  Object.assign(drag.ghost.style,{left:e.clientX+'px',top:e.clientY+'px'})
 }
 $('section').onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const {n,b,went,ghost}=drag;drag=null
  if(!went)return
  ghost.remove();suppress=true
  const r=board.getBoundingClientRect(),x=e.clientX,y=e.clientY
  if(x<r.left||x>r.right||y<r.top||y>r.bottom)return
  const pos=position(x,y)
  if(!n)add(+b.dataset.add,pos)
  else{clean();selected=n.id;edit(()=>Object.assign(n,pos),'Device moved.')}
 }
 $('section').onpointercancel=()=>{drag?.ghost?.remove();drag=null}
 board.onkeydown=e=>{
  const n=node(+e.target.dataset.id),dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(!n||!dir)return
  e.preventDefault()
  const r=e.target.getBoundingClientRect()
  edit(()=>Object.assign(n,position(r.left+r.width/2+dir[0]*10,r.top+r.height/2+dir[1]*10)),'Device moved.')
  board.querySelector('[data-id="'+n.id+'"]').focus({preventScroll:true})
 }
 this.stopStudy=attachStudy($('#personalStudy'))
 this.observer=new ResizeObserver(()=>{if(board.clientWidth!==oldWidth){oldWidth=board.clientWidth;draw();lab.drawLines?.()}})
 this.observer.observe(board)
 render('Select a line to inspect it. Mint tracks the packet path. Pink dashes mark a broken link.')
 save()
 }
}
if(!customElements.get('ti-network'))customElements.define('ti-network',NetworkStudio)

