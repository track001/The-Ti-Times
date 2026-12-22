// Private to this browser. Only public, fictional examples go into the exercises.
const lessons = [
 ['Networks','Read a network map','A line shows a connection. A packet may use only a few of those connections. Start at the source, find the destination, and check which devices share a subnet.','Two PCs share a switch and VLAN on the same subnet. Which device can forward the frame between them?','The switch','The default gateway',0,'The switch uses the destination MAC address. The gateway is needed for a different IP network.'],
 ['Security+','One name, two addresses','DNS can return an A record for IPv4 and an AAAA record for IPv6. A dual-stack client can use either family when the network supports it.','An A record works but the AAAA address times out. What should you check next?','Replace the DNS name','Compare the two network paths',1,'Resolving a name and reaching the returned address are separate steps. Check IPv6 routing and firewall policy.'],
 ['Continuity','When the expert leaves','Only one administrator knows why a monthly import must finish before a restart. A checklist that says “restart at midnight” loses the reason.','Which handoff catches a missing dependency?','A teammate rehearses in a sandbox and explains each check','The author reads the checklist again',0,'Have the teammate name the prerequisite, success signal, rollback step, and owner. Record where they needed help.'],
 ['CySA+','A spike in failed sign-ins','At 09:00 a service password changes. At 09:01 a scheduled job starts failing every minute from one known host.','What would test the simplest explanation?','Declare a breach from the count alone','Compare job history, source, and change record',1,'The pattern fits a stale credential. Check for unexpected successes and other sources before closing the alert.'],
 ['Quantum','What would a bank have to replace?','A bank needs to keep messages private and verify who signed them. Future quantum computers could put some public-key systems at risk. That is different from erasing account balances.','Which step helps a bank prepare today?','Inventory certificates, software, vendors, and long-lived data','Assume every account will disappear',0,'Map dependencies and test migration to approved post-quantum standards. The timing of a capable machine is uncertain.'],
 ['Bible history','Where would you find Tobit?','A canon is a collection a community recognizes as Scripture. Catholic Bibles include Tobit in the Old Testament. Most Protestant editions omit it or print it separately in the Apocrypha.','Why might two tables of contents differ?','All the missing books were removed in one event','Traditions recognize different collections',1,'Compare the opening of Tobit with your NIV table of contents. “Apocrypha” can mean different collections depending on the edition.'],
 ['Networks','Carry IPv6 across an IPv4 link','Imagine two modern offices connected by an older IPv4 network. One gateway wraps an IPv6 packet in an IPv4 header. The far gateway removes that wrapper.','Which address family does the middle router use for forwarding?','IPv4','IPv6',0,'It reads the outer header. Encapsulation alone provides no confidentiality. Try the tunnel map above.'],
 ['Resilience','When DNS goes quiet','Three applications stop loading at once. Their servers still pass local health checks. All three use one resolver.','Which test gives useful evidence first?','Restore all three databases','Compare name resolution with service health',1,'A shared dependency can produce several symptoms. Check resolver responses and the scope of failures before changing anything.'],
 ['AI & judgment','Check a confident diagram','An AI-generated diagram shows one firewall. The inventory lists two. Neither source tells you whether the second device is active, standby, or retired.','What belongs on the drawing for now?','A marked uncertainty and a verification task','An assumed active pair',0,'Check approved configuration records and ask the owner. Date the diagram and distinguish observations from assumptions.'],
 ['CySA+','Which alert comes first?','Two machines have the same finding. One supports a public service and shows unusual activity. The other is isolated in a lab.','Which deserves attention first on these facts?','The machine with the older hostname','The public service',1,'Combine exposure, business impact, and evidence of activity. Document why priorities change as more evidence arrives.'],
 ['Security+','Recovery has two clocks','A team can tolerate four hours offline but only fifteen minutes of lost transactions. Recovery time objective (RTO) concerns downtime. Recovery point objective (RPO) concerns data loss measured in time.','Which target is fifteen minutes?','RPO','RTO',0,'A restore can be fast and still lose too much data. Test both the restore duration and the age of recovered records.'],
 ['Threat planning','What comes after AI?','Forecasts are uncertain. Imagine a trusted software provider suddenly stops delivering updates. Which services depend on it, and what warning would you see first?','Which signal can the team actually monitor?','A prediction about the next big threat','Time since the last verified update',1,'Give the signal an owner and threshold. Rehearse a fallback and identify which critical service needs it first.'],
 ['Networks','Where does the packet go next?','A laptop is 192.0.2.10/24. Its gateway is 192.0.2.1. In this example, a /24 means the first three octets identify the network.','Which destination needs the gateway?','192.0.2.90','198.51.100.7',1,'The second address is outside 192.0.2.0/24. On the local Ethernet link the laptop addresses the frame to the gateway.'],
 ['Bible history','One collection, several names','Tobit and Judith are examples of books Catholics call deuterocanonical. A collection titled The Lost Books of the Bible can include much later writings about Jesus and the apostles.','What should you compare before buying a collection?','The contents, dates, and translation notes','Only the number of books',0,'Start with one text. Ask when it was written, how it was transmitted, and which traditions read it as Scripture.']
]
const maps=[
 [['Laptop','Switch','Router','Server','Printer'],[0,1,2,3],['Start at the laptop. The server is on a different subnet.','The switch forwards the frame toward the gateway. The printer shares the switch but is not on this path.','The router checks the destination network and forwards the packet to the server’s subnet.','The server receives the packet. The return path may differ.']],
 [['Office A','Gateway A','IPv4 core','Gateway B','Office B'],[0,1,2,3,4],['Start with an IPv6 packet bound for Office B.','Gateway A adds an outer IPv4 header.','The core routes the outer IPv4 packet between gateways.','Gateway B removes the outer header.','Office B receives the original IPv6 packet.']]
]
const css=`
:host{display:block;margin:16px 0 26px;color:#f7f4ff;font:15px/1.52 system-ui}
*[hidden]{display:none!important}*{box-sizing:border-box}section{background:radial-gradient(ellipse at 90% 0,#423347,transparent 60%),#151925;padding:clamp(14px,3vw,26px);border:1px solid #ffffff29;border-radius:22px}
header,nav,footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:space-between}
h2,h3{font-family:Georgia,serif;line-height:1.18;font-weight:normal;margin:6px 0}h2{font-size:27px}h3{font-size:23px}
small,summary,a{color:#f4b5c7}small{letter-spacing:.07em;font-size:12px}p{max-width:72ch;margin:10px 0;color:#e1e3ef}
button,select{background:#242938;color:inherit;border:1px solid #ffffff35;border-radius:14px;font:inherit;font-size:14px;padding:9px 13px;cursor:pointer;max-width:100%}
button:hover,button[aria-pressed=true],select:hover{border-color:#ffc4d4;box-shadow:0 0 14px #ed8daf26}
button:focus-visible,summary:focus-visible,select:focus-visible{outline:2px solid #95ebe4;outline-offset:3px}
details,article{border-top:1px solid #ffffff26;padding-top:14px;margin-top:16px}summary{cursor:pointer;font-weight:600}
figure{margin:14px 0;background:#101522;border-radius:16px;padding:12px}
.board{position:relative;width:100%;height:175px}svg{width:100%;height:100%;position:absolute;inset:0}
.board button{position:absolute;transform:translate(-50%,-50%);width:24%;max-width:120px;line-height:1.15;font-size:clamp(12px,2vw,15px);padding:6px 1px;min-height:42px}
.board .lit,.correct{color:#a5f5e4;border-color:#6bd8c6;background:#163637}
.board .here{box-shadow:0 0 19px #79dfcc49;border:2px solid #a5f5e4}
nav{justify-content:flex-start}figcaption{min-height:3em;margin-bottom:10px}.hint{color:#a5f5e4}.miss{color:#ffd69c}
.answers{display:grid;gap:7px;margin:12px 0}.answers button{text-align:left}footer{margin-top:12px}
@media(max-width:480px){figure{margin-inline:-6px;padding:8px}.board button{width:28%}button{padding:9px}figcaption{min-height:5em}}
`
class TiPractice extends HTMLElement {
 constructor(){super();this.root=this.attachShadow({mode:'open'})}
 disconnectedCallback(){clearInterval(this.timer);clearInterval(this.roll)}
 connectedCallback(){
 const root=this.root, key='ti-practice-v1'
 const scope=this.getAttribute('scope')||'all'
 const accepts=l=>scope==='all'||(scope==='network'?l[0]==='Networks':scope==='quantum'?l[0]==='Quantum':scope==='christian'?l[0]==='Bible history':!['Networks','Quantum','Bible history'].includes(l[0]))
 const eligible=lessons.map((l,i)=>accepts(l)?i:null).filter(i=>i!==null)
 const isNetwork=scope==='all'||scope==='network'
 let saved={}
 try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
 const date=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Denver'})
 let today=date(), daily=()=>eligible[((Math.floor((Date.parse(today)-Date.UTC(2020,0,1))/86400000)%eligible.length)+eligible.length)%eligible.length]
 let index=daily(),answer=null,mode=0,step=0,draw=false,path=[],feedback='',playing=false
 root.innerHTML=`<style>${css}</style><section>
 <header ${isNetwork?'':'hidden'}><div><small>DAILY PRACTICE · 3–5 MIN</small><h2>Follow a packet</h2></div>
 <select aria-label="Network scenario"><option>Office network</option><option>IPv6 tunnel</option></select></header>
 <figure ${isNetwork?'':'hidden'}><div class="board"></div><figcaption aria-live="polite"></figcaption>
 <nav><button id="play">Play</button><button id="next">Step</button><button id="reset">Reset</button><button id="draw">Draw the path</button></nav></figure>
 <article><header><small id="topic"></small><select id="chooser" aria-label="Choose a lesson">${eligible.map(i=>'<option value="'+i+'">'+lessons[i][1]+'</option>').join('')}</select></header>
 <div id="lesson"></div>
 <footer><nav><button id="today">Today</button><button id="more">Next lesson</button><button id="review">Review misses</button></nav><small id="score"></small></footer>
 <p id="note" role="status"></p></article>
 <details ${scope==='all'||scope==='cyber'?'':'hidden'}><summary>CySA+ dates, vouchers, and offers</summary>
 <p>Study for V4 · CS0-004. Launched June 23, 2026. English V3 · CS0-003 retires December 22, 2026. No confirmed V4 retirement date in the sources checked December 22, 2026.</p>
 <p>Start with network paths and logs, then practice prioritizing alerts and explaining your decisions. Match the code on your study materials and voucher to your exam.</p>
 <p>No verified public discount as of that check. Compare the US voucher and retake bundle at checkout. Check the redemption deadline and the last testing date before paying. These dates and offers are a snapshot.</p>
 <a href="https://www.comptia.org/en-us/certifications/cybersecurity-analyst/v4/" target="_blank" rel="noopener">CompTIA V4 objectives and pricing</a> · <a href="https://store.comptia.org/" target="_blank" rel="noopener">Store</a> · <a href="https://boarditguy.com/guides/comptia-exam-retirement-dates/" target="_blank" rel="noopener">Exam dates</a></details>
 <details ${scope==='all'?'':'hidden'}><summary>Reading room</summary><p>For the tunnel diagram, see <a href="https://www.rfc-editor.org/rfc/rfc4213#section-3">RFC 4213, section 3</a>. For banking and technology transitions, see <a href="https://www.nist.gov/pqc">NIST’s post-quantum project</a>.</p>
 <p>For Bible history, compare <a href="https://bible.usccb.org/bible/tobit/0">the introduction to Tobit</a> with <a href="https://www.cambridge.org/core/books/abs/cambridge-companion-to-the-hebrew-bibleold-testament/deuterocanonicalapocryphal-books/F176926C06208BD4042A470F22A78D21">Cambridge’s overview of the collections</a>.</p></details></section>`
 const el=s=>root.querySelector(s)
 const stop=()=>{clearInterval(this.timer);playing=false}
 function board(){
 const [names,route,explain]=maps[mode], points=[[15,20],[50,20],[84,50],[50,80],[15,80]]
 const active=draw?path:route.slice(0,step+1)
 const links=draw?active.slice(1).map((n,i)=>[active[i],n]):mode?[[0,1],[1,2],[2,3],[3,4]]:[[0,1],[1,2],[2,3],[1,4]]
 const line=([a,b])=>{
 const on=active.includes(a)&&active.includes(b)
 return `<line x1="${points[a][0]}" y1="${points[a][1]}" x2="${points[b][0]}" y2="${points[b][1]}" stroke="${on?'#84dfcd':'#81879c'}" stroke-width="${on?3:1.5}" vector-effect="non-scaling-stroke" stroke-dasharray="${on?'none':'4 3'}"/>`
 }
 const here=active.at(-1),prev=active.at(-2)
 const focus=root.activeElement?.dataset.node
 el('.board').innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+links.map(line).join('')+'</svg>'+names.map((n,i)=>`<button data-node="${i}" style="left:${points[i][0]}%;top:${points[i][1]}%" class="${active.includes(i)?'lit':''} ${i===here?'here':''}">${active.includes(i)?active.indexOf(i)+1+'. ':''}${n}</button>`).join('')
 if(focus)el('[data-node="'+focus+'"]').focus({preventScroll:true})
 if(prev!=null&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const dot=document.createElement('span')
 dot.style.cssText='position:absolute;width:11px;height:11px;border-radius:50%;background:#ffe3a2;transform:translate(-50%,-50%);pointer-events:none;box-shadow:0 0 10px #ffe3a2'
 el('.board').append(dot)
 dot.animate([prev,here].map(i=>({left:points[i][0]+'%',top:points[i][1]+'%'})),650).onfinish=()=>dot.remove()
 }
 el('figcaption').textContent=draw?(feedback||'Connect '+names[0]+' to '+names[route.at(-1)]+'. Tap each device in order, including both ends.'):'Hop '+(step+1)+' of '+route.length+' · '+explain[step]
 el('#play').textContent=playing?'Pause':'Play'
 el('#play').hidden=draw
 el('#next').textContent=draw?'Undo':'Step'
 el('#draw').textContent=draw?'Show example':'Draw the path'
 }
 const reset=()=>{stop();step=0;path=[];feedback='';board()}
 el('select').onchange=e=>{mode=e.target.selectedIndex;reset()}
 el('#draw').onclick=()=>{draw=!draw;reset()}
 el('#reset').onclick=reset
 el('.board').onclick=e=>{
 if(e.target.dataset.node==null)return
 const i=Number(e.target.dataset.node),route=maps[mode][1]
 stop()
 if(!draw){if(route.includes(i))step=route.indexOf(i);board();if(!route.includes(i))el('figcaption').textContent='The printer is on a branch. It does not forward traffic to the server.';return}
 if(path.length===route.length)return
 if(i===route[path.length]){
 path.push(i)
 feedback=path.length===route.length?'Connected. '+path.map(j=>maps[mode][0][j]).join(' / '):maps[mode][2][path.length-1]+' Choose the next device.'
 }else feedback=path.length?'Check the last connection. '+maps[mode][2][path.length-1]:'Start at '+maps[mode][0][0]+'.'
 board()
 }
 const advance=()=>{step=(step+1)%maps[mode][1].length;if(step===maps[mode][1].length-1)stop();board()}
 el('#next').onclick=()=>{stop();if(draw){path.pop();feedback='';board()}else advance()}
 el('#play').onclick=()=>{if(playing){stop();board();return}if(step===maps[mode][1].length-1)step=0;playing=true;board();this.timer=setInterval(advance,3600)}
 function lesson(){
 const [topic,title,body,q,a,b,right,why]=lessons[index]
 el('#chooser').value=index
 el('#topic').textContent=(index===daily()?'TODAY · ':'')+topic
 el('#lesson').innerHTML=`<h3>${title}</h3><p>${body}</p><strong>${q}</strong><div class="answers">${[a,b].map((v,i)=>`<button data-answer="${i}" class="${answer===null?'':right===i?'correct':'miss'}">${v}</button>`).join('')}</div><div role="status"></div>`
 el('#score').textContent=eligible.filter(i=>saved[i]===true).length+' / '+eligible.length+' correct · this browser'
 if(answer!==null){
 el('[data-answer="'+answer+'"]').focus({preventScroll:true})
 el('#lesson [role=status]').textContent=(answer===right?'Correct. ':'Good practice. Answer: '+[a,b][right]+'. ')+why
 }
 }
 function pick(i){index=i;answer=null;el('#note').textContent='';lesson()}
 el('#lesson').onclick=e=>{if(e.target.dataset.answer==null)return;answer=Number(e.target.dataset.answer);saved[index]=answer===lessons[index][6];try{localStorage.setItem(key,JSON.stringify(saved))}catch{el('#note').textContent='Progress is temporary.'}lesson()}
 el('#chooser').onchange=e=>pick(Number(e.target.value))
 el('#more').onclick=()=>pick(eligible[(eligible.indexOf(index)+1)%eligible.length])
 el('#today').onclick=()=>pick(daily())
 el('#review').onclick=()=>{const i=eligible.find(j=>saved[j]===false);if(i===undefined)el('#note').textContent='No missed questions to review.';else pick(i)}
 this.roll=setInterval(()=>{if(today!==date()){const follow=index===daily();today=date();if(follow)pick(daily());else lesson()}},60000)
 board();lesson()
 }
}
if(!customElements.get('ti-practice'))customElements.define('ti-practice',TiPractice)
