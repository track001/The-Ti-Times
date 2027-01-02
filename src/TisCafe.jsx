import React,{useState,useSyncExternalStore} from 'react';
import {accountStorage,getAccountSnapshot,subscribeAccount,signIn} from './accountStorage.js';
import './tisCafe.css';

const recipes=[
{id:'vanilla-caramel',name:'Vanilla Caramel Breve',type:'Hot',inspo:"Scooter's inspired",milk:'Half-and-half',grams:150,items:['14 g freshly ground Lavazza espresso','28–32 g espresso in the cup','Torani vanilla syrup: 15 mL / 1 tbsp / ~2 pumps','Torani caramel syrup: 5–10 mL / 1–2 tsp / ~1 pump'],steps:['Pull a double shot into your mug.','Stir in vanilla and caramel.','Steam 150 g cold half-and-half to about 140°F.','Swirl and pour into the espresso.'],tip:'For a stronger coffee flavor, start with 120 g half-and-half.'},
{id:'brown-sugar',name:'Brown Sugar Cinnamon Breve',type:'Hot',inspo:'For mornings when I want cinnamon',milk:'Half-and-half',grams:120,items:['14 g ground coffee','28–32 g espresso','2 tsp brown sugar','Pinch of cinnamon'],steps:['Pull espresso over brown sugar and cinnamon.','Stir until dissolved.','Steam 120 g half-and-half and pour.'],tip:'Taste before adding more sugar.'},
{id:'maple',name:'Maple Brown Sugar Breve',type:'Hot',inspo:'My first café experiment',milk:'Half-and-half',grams:150,items:['14 g ground coffee','28–32 g espresso','1 tsp maple syrup','1 tsp brown sugar','Optional Torani vanilla syrup: 5 mL / 1 tsp / ~⅔ pump'],steps:['Add brown sugar and maple syrup to the catcher.','Pull a double shot over them and stir.','Steam half-and-half and pour.'],tip:'Use less cream next time if the espresso gets lost.'},
{id:'cortado',name:'Vanilla Caramel Cortado',type:'Hot',inspo:'A little more espresso in every sip',milk:'Half-and-half',grams:60,items:['14 g ground coffee','28–32 g espresso','Torani vanilla syrup: 5 mL / 1 tsp / ~⅔ pump','Torani caramel syrup: 5 mL / 1 tsp / ~⅔ pump'],steps:['Pull a double shot.','Stir in syrup.','Steam 60 g half-and-half in a suitably sized vessel and pour.'],tip:'I like this one when I want the espresso to come through. Try a sip before adding the caramel.'},
{id:'iced-vanilla',name:'Iced Vanilla Caramel Breve',type:'Iced',inspo:"My usual Scooter's order",milk:'Half-and-half',grams:150,items:['14 g ground coffee','28–32 g espresso','Torani vanilla syrup: 15 mL / 1 tbsp / ~2 pumps','Torani caramel syrup: 5–10 mL / 1–2 tsp / ~1 pump','Ice'],steps:['Pull espresso into a heat-safe cup and stir in syrups.','Fill a serving glass with ice.','Add cold half-and-half, espresso, and stir.'],tip:'I’d start with 120 g of cream and save the last 30 g until I’ve tasted it over ice.',needs:['ice']},
{id:'shaken',name:'Brown Sugar Oatmilk Shaken Espresso',type:'Iced',inspo:'Starbucks inspired',milk:'Oat milk',grams:75,items:['14 g ground coffee','28–32 g espresso','2 tsp brown sugar','Pinch of cinnamon','Ice'],steps:['Dissolve brown sugar and cinnamon in espresso.','Add plenty of ice to a suitable shaker; add espresso and shake until chilled (do not seal hot liquid without ice).','Pour over ice and top with 75 g oat milk.'],tip:'I like to pour the oat milk slowly over the ice so I can see the layers before stirring.',needs:['ice','oat']},
{id:'syrup',name:'Brown Sugar Syrup',type:'Prep',inspo:'Make ahead',milk:null,grams:0,items:['¼ cup brown sugar','¼ cup water','½ tsp vanilla extract','Optional cinnamon'],steps:['Gently heat sugar and water until dissolved.','Stir in vanilla and optional cinnamon.','Cool and refrigerate in a clean sealed container; use within one week.'],tip:'Write the date on the jar while the syrup cools. A teaspoon makes it easy to repeat a favorite drink.'}
];
const lessons=[
['Grind & dose','Try the third dot from the fine end as a starting point. Weigh the grounds and start with 14 g if it fits your double basket. The cup slider controls how long the grinder runs.'],
['Pull a double','Warm the empty portafilter with a water-only rinse, dry the basket, distribute grounds, tamp level and gently, then lock in. Tare the catcher on the scale. Press 2X Espresso and press it again near 28 g if needed.'],
['Dial it in','Start with a 1:2 brew ratio. A 14 g dose gives 28 g espresso. Timing of 25–35 seconds is a reference, not a rule for pressurized baskets. If fast and thin, try one notch finer; if barely dripping, go coarser. Taste before changing another variable.'],
['Steam half-and-half','Use cold half-and-half in a stainless steel pitcher with room to expand. Press Steam, wait for the steady light, purge the wand briefly into another cup, close the dial, then immerse the tip and reopen. Keep the upper ring above the liquid. Close at about 140°F before removing your cup. Never steam for more than 120 seconds; wipe and purge afterward.'],
['Sweetness & pumps','I like vanilla and caramel together, but it’s easy to overdo the sweetness. Start with a teaspoon of vanilla. Split the drink in two and add a little caramel to just one half.'],
['Clean & reset','Wait for flow to stop and pressure to release before removing the portafilter. Discard grounds in trash/compost, rinse basket, flush briefly, empty tray as needed. Cool the wand before removing its sleeve and cleaning it. Keep coffee grounds away from Howie.']
];
const palette={k:'#302821',s:'#a59e90',w:'#f5e7d2',c:'#9a6749',b:'#5f3a29',p:'#d49aaa',g:'#879b76',l:'#e6c089',d:'#4a4741',a:'#b9d5cb'};
Object.assign(palette,{r:'#b44754',n:'#305377'})
Object.assign(palette,{m:'#97bfa9',t:'#d08b55',u:'#f9deab',v:'#7390a1',h:'#fee8da'})
const sprites={
 sheep:['...www......','..whwww.w...','.wwwwwwwwkk.','wwhwwwwksddk','.wwwwwwkdkdk','.wwwwwwkdddk','..wwwwwwkkk.','..k.k..k.k..','..s.s..s.s..'],
 latte:['...w...w....','..w...w.....','...w...w....','.uuuuuuuu...','.wctwtctw...','.wwwwwwwwww.','.wppwppwp.w.','.wpppppwpww.','..wpwppw....','...wwww.....','.llllllllll.'],
 spice:['...w..w.....','....w..w....','...c....c...','..uuccuuu...','.wccuccucw..','.rrrrrrrrrr.','.rttttttr.r.','.rrurrurr.r.','.rrrrrrrrrr.','..rrrrrr....','..llllll....'],
 maple:['....w.w.....','...w...w....','....w.w.....','..lltttll...','..mtututm...','..mmmmmmmmm.','..mgmmmgm.m.','..mgmmmgmmm.','..mgmmmgm...','..mmmmmmm...','...ggggg....'],
 short:['....w.......','.....w......','...w........','....w.......','..aaaaaaaa..','..awwwwwwa..','..alllllla..','..acccccca..','...abbbba...','...aaaaaa...','.vvvvvvvvvv.'],
 icedLatte:['........rr..','.......rr...','..aaaaaaaa..','..ahhacaha..','..alwhhcwa..','..atllltla..','..altttlua..','..auuuulua..','...auuuua...','...awwwwa...','...aaaaaa...'],
 shake:['..lllllll...','.lwwwwwwwl..','.aaaaaaaaa..','..awchhca...','..actchta...','..abbbcba...','..acbbbca...','..atcccta...','..aultlua...','..auuuuua...','..aaaaaaa...'],
 jar:['...llllll...','...tttttt...','...aaaaaa...','..awttttca..','..atccccca..','..acuuuuca..','..acurruca..','..acuuuuca..','..acccccba..','..abbbbbba..','..aaaaaaaa..'],

 heart:['.pp.pp.','prrprrp','prrrrrp','.prrrp.','..prp..','...p...'],
 cream:['..kkkkkk..','..kwwwwk..','.kssssssk.','kwwwwwwwsk','kaaaaaaask','kwwwwwwwsk','kwppwppwsk','kwpppppwsk','kwwpppwwsk','kwwwpwwwsk','kaaaaaaask','kkkkkkkkkk'],
 vanilla:['...kkkkkkk','...kks...k','....k.....','...kkk....','...kck....','...klk....','...klk....','..kwlck...','.kwlllck..','.knnnnnk..','.knrrrnk..','.knwwwnk..','.knnnnnk..','.kwlllck..','.kccccck..','.kkkkkkk..'],

 grinder:['....kkkkkk....','...kwssswk...','...kwcccwk...','....kccck....','...kkkkkk....','..kssssssk...','..kskksssk...','..kkkkkkkk...','..kwbbbbwk...','..kwbbbbwk...','..kwbbbbwk...','..kkkkkkkk...'],
 machine:['.kkkkkkkkkkkk.','kddddddddddddk','kdssdsdsdsdddk','kddddddddddddk','kkkkkkkkkkkkkk','..k..ssss..k.s','..k..kkkk..k.s','..k...bb...k.s','..k..wwww..k.s','..k..cccc..k..','..k..wwww..k..','.kssssssssssk.','kkkkkkkkkkkkkk'],
 scale:['..kkkkkkkkkk..','.kssssssssssk.','.kddddddddddk.','.kddddddddddk.','.kkkkkkkkkkkk.','.kdaaaaadssdk.','.kkkkkkkkkkkk.'],
 beans:['...kkkkkkk....','..kwssssswk...','..kwssssswk...','.kkdddddddk...','.kdddddddddk..','.kdsssssdddk..','.kdsssssdddk..','.kddcccccddk..','.kddcbbbcddk..','.kddcccccddk..','.kkkkkkkkkkk..'],
 hot:['........','..w..w..','...w..w.','........','.kkkkkk.','kwccccc k'.replace(' ',''),'kwcccckk','kwccccwk','.kkkkkk.','kkkkkkkk'],
 iced:['..a..a..','.kkkkkk.','.kwaaak.','.kaccak.','.kcccck.','.kcbbck.','.kbbbbk.','..kkkk..']
};
function drinkArt(r){
 const group=r.type==='Prep'?['jar']:r.type==='Iced'?['icedLatte','shake']:['latte','spice','maple','short']
 const named={'vanilla-caramel':'latte','brown-sugar':'spice',maple:'maple',cortado:'short','iced-vanilla':'icedLatte',shaken:'shake',syrup:'jar'}
 return named[r.id]||group[Array.from(r.name).reduce((n,ch)=>n+ch.codePointAt(0),0)%group.length]
}
function Pixel({name}){return <span aria-hidden="true" className={'tc-pixel tc-'+name}>{sprites[name].map((line,y)=><span className="tc-pixel-row" key={y}>{[...line].map((ch,x)=><i key={x} style={{background:palette[ch]||'transparent'}}/>)}</span>)}</span>}
function read(key,fallback){try{return JSON.parse(accountStorage.getItem(key))??fallback}catch{return fallback}}
const keyFor=id=>'ti-cafe-recipe-'+id;
const station=[
 ['grinder','Cuisinart',[
  ['What does “4 cups” mean?','That slider sets the grind time. For espresso, I’m interested in how many grams actually land in the basket.'],
  ['Where did that last gram go?','Some grounds stay in the chute. Weigh the beans going in and the grounds coming out once to see the difference.'],
  ['Why two burrs?','Beans pass between two grinding surfaces. Moving them closer together makes the grounds finer, so water usually takes longer to get through.'],
  ['One dot at a time','If a shot tastes thin and runs fast, try one dot finer. Keep the dose and the weight in the cup the same for the comparison.']]],
 ['machine','De’Longhi',[
  ['How does it heat up so quickly?','The EM350BK uses a thermoblock. Water heats up as it travels through a heated block. The cup and portafilter still start out cold, so a warm rinse helps.'],
  ['What does the double button remember?','It saves a drink volume. I still weigh the shot because the layer of foam on top, called crema, takes up space in the cup.'],
  ['A little room for the last few drops','Watch the scale after the pump stops. If a 28 g shot keeps ending at 30 g, try stopping at 26 g next time.'],
  ['Why stir a straight shot?','The first drops are more concentrated than the last ones. Stir once before tasting so the first sip gives a better idea of the whole shot.']]],
 ['scale','BAGAIL',[
  ['One cup, less math','Tare means zero. Put the cup on the scale, press tare, pour the espresso, and write down the weight. Tare again for the cream.'],
  ['What does a 1:2 ratio taste like?','Start with 14 g of grounds and stop at 28 g of espresso. Next time try 32 g with the same grind. Which one tastes better before adding milk?'],
  ['Why did the number jump?','A cup touching the machine can shift some of its weight off the scale. Leave a little space around the cup and check that the scale sits flat.'],
  ['A shortcut for the next latte','Weigh the half-and-half once in a clear glass. Remember where it lands relative to the pattern on the glass for mornings when the scale is still in the cupboard.']]],
 ['beans','100% Arabica',[
  ['What does Arabica tell me?','It’s the coffee species. Two bags can both say 100% Arabica and taste completely different depending on where the beans grew and how they were roasted.'],
  ['Why does the kitchen smell better after grinding?','Grinding exposes more of the bean to air. Smell the whole beans, then the fresh grounds. What can I pick out now that I missed before?'],
  ['A date worth writing down','Write the opening date on the bag. If the same recipe starts running faster a couple of weeks later, the age of the beans is one thing to check.'],
  ['Where to keep the bag','A closed cupboard away from the stove keeps light and heat off the beans. Fold the bag shut before turning on the steam wand.']]],
 ['cream','Half & Half',[
  ['What makes it a breve?','Half-and-half takes the place of milk. I like the creaminess, but I still want to taste the espresso. I’d start with 120 g and add a splash if needed.'],
  ['Why start cold?','Cold half-and-half gives me a little more time to work air into it before it gets hot. Leave room in the pitcher for the foam.'],
  ['Why swirl the pitcher?','The foam starts separating as it sits. A gentle swirl just before pouring brings it back together and makes the last sip creamier.'],
  ['An easy side-by-side taste test','Stir a double shot and split it evenly. Add 60 g of half-and-half to one cup and 75 g to the other. That’s the 120 g versus 150 g decision in one shot.']]],
 ['vanilla','Torani Vanilla',[
  ['How much is one pump?','I use the scale to figure out how much vanilla goes into my usual order. Measurements has a spot to turn grams per pump into teaspoons.'],
  ['Why does the last sip taste so sweet?','Syrup can settle under the ice. Stir it into the warm espresso before adding ice and half-and-half.'],
  ['Vanilla or caramel?','My usual order has both. If it tastes too sweet, I’d cut the caramel in half first and leave the vanilla alone.'],
  ['A shortcut for half a pump','If three pumps weigh 24 g, one weighs 8 g and half weighs 4 g. It’s easier to stop at 4 g on the scale than guess halfway down the pump.']]]
]
const parts=[
 ['Portafilter','The long handle with a round metal cup. It locks the basket into the machine so hot water can flow through the coffee.','Wait until brewing has stopped and pressure has released. Unlock slowly, tip the spent coffee into the trash, and rinse the holder and spouts. Dry before refilling.','Wipe loose grounds off the rim before you lock it in. A clean rim helps the seal sit flat.'],
 ['Filter Baskets','The removable metal cups that sit inside the portafilter. The deeper double basket holds more grounds. A pressurized basket adds resistance through a small outlet.','Once cool, lift the basket out, rinse both sides, and check the holes against a light. Follow the manual for a blockage.','Dry the inside before grinding into it. Wet patches make the first grounds stick. If the handle feels unusually hard to lock, stop and check the dose.'],
 ['Scoop & Tamper','The scoop transfers grounds. The flat end of a tamper presses them into an even bed called a puck.','Brush off dry grounds. Wipe the base clean and dry it before the next shot.','Weigh the dose, spread it evenly, and press straight down on a steady surface. Check that the edge looks level all the way around.'],
 ['Group Head & Shower Screen','Look up where the handle locks in. The screen spreads water over the puck. The rubber ring around it helps seal the basket.','With the handle out and a cup below, briefly run water in coffee mode. Switch off, unplug, and let the machine cool before wiping the rim.','Flush before residue dries. If coffee leaks around the edge, check the rim and basket fill before changing the grind.'],
 ['Steam Wand, Sleeve & Nozzle','The metal arm heats the milk. The nozzle releases steam, and the sleeve helps draw in air for foam.','Close the steam dial before lowering the pitcher. Aim the tip safely into a deep empty cup, briefly purge, and turn it off. Keep hands clear of steam. Wipe milk away with a dedicated damp cloth. Once off, unplugged, and cool, rinse removable milk parts and refit as directed in the manual.','Purge means letting steam out briefly. Before steaming, it clears condensed water. Afterward, it clears milk residue. Never let milk dry on the wand.'],
 ['Pitcher & Thermometer','A pitcher lets milk circulate and gives foam room to expand. A thermometer helps you repeat the temperature you liked.','Rinse the pitcher right after pouring, then wash with dish soap. Clean the probe according to its instructions. Keep the display dry.','Start with cold milk. Keep the thermometer tip away from the metal wall. Swirl the pitcher before pouring so foam and liquid stay together.'],
 ['Drip Tray & Water Tank','The tray catches drips and flush water. The rear tank supplies fresh water for coffee and steam.','Empty and rinse the tray at the end of the session. Refresh the tank daily. Switch off and unplug before hand-cleaning the machine.','Empty the tray before a big cleanup. Descaling removes mineral deposits inside the machine. Follow the EM350BK instructions when the alert comes on.']
]
const counterCare=[
 ['Burr Grinder','Two grinding surfaces break beans into particles. The top bin is the hopper. The bottom bin catches the grounds.','Unplug first. Brush loose grounds from the outlet into the bin. Wipe the base with a barely damp cloth. Keep water out of the burrs and motor.','Weigh what came out. A little coffee can stay in the chute, so the dose in your basket can differ from the beans you put in.'],
 ['Espresso Machine','The De’Longhi EM350BK heats water and pushes it through the coffee. Use the handle and basket for espresso and the wand for milk.','Clear the basket and flush the group after brewing. Clean the wand every time you steam milk.','Warm the cup with hot water, then empty it before you weigh the espresso. A cold mug cools a small shot quickly.'],
 ['Coffee Scale','The BAGAIL measures weight. Tare resets the display to zero with your cup already on the platform.','Lift it off the drip tray before flushing. Wipe spills with a lightly damp cloth and dry the scale. Keep water out of the buttons and charging port.','Dose is the weight of the dry coffee. Yield is what lands in the cup. A 14 g dose and 28 g yield give a 1 to 2 ratio.'],
 ['Arabica Beans','Arabica is a coffee species. The roast, age, and grind also affect how these Lavazza beans taste.','Close the bag after weighing. Store it in a cool, dark cupboard away from steam.','Grind just before you brew. Write the date you opened the bag on the label so you can compare flavor over time.'],
 ['Half-and-Half','A blend of milk and cream. It gives a breve its fuller texture.','Return the carton to the fridge promptly. Pour only what you need and discard leftover steamed dairy.','If you can barely taste the espresso, try 120 g instead of 150 g before changing the grind.'],
 ['Vanilla Syrup & Pump','A full press gives me a repeatable starting point. I let the pump come all the way back up between presses.','Wipe sticky drips off the spout with a clean damp cloth. Follow the pump instructions for washing and let it dry before reassembly.','Mix the syrup into warm espresso before pouring over ice. It dissolves more evenly and leaves less at the bottom.']
]
function ToolNote({entry:[title,what,clean,tip]}){
 return <details className="tc-note"><summary>{title}</summary><p>{what}</p><h4>After Use</h4><p>{clean}</p><h4>Barista Tip</h4><p>{tip}</p></details>
}
function BenchGuide(){
 const [checked,set]=useState([])
 const tasks=['After steaming, close the dial, purge safely, and wipe the wand.','Rinse the pitcher before milk dries. Refrigerate the carton.','Wait for pressure to release. Empty and rinse the basket and portafilter.','Move the scale, then flush the group into a cup.','Switch off, unplug, and let equipment cool. Wash removable milk parts if used.','Empty the tray, brush the grinder outlet, and wipe the scale and counter.']
 return <section className="tc-guide">
 <details><summary>Espresso Parts &amp; Attachments</summary>{parts.map(e=><ToolNote key={e[0]} entry={e}/>)}</details>
 <details><summary>On the Counter</summary>{counterCare.map(e=><ToolNote key={e[0]} entry={e}/>)}</details>
 <details><summary>After Each Drink · {checked.length}/{tasks.length}</summary>
 <p>Skip milk steps for a plain espresso.</p>
 {tasks.map((t,i)=><label key={t}><input type="checkbox" checked={checked.includes(i)} onChange={()=>set(old=>old.includes(i)?old.filter(n=>n!==i):[...old,i])}/>{t}</label>)}
 <button className="tc-secondary" onClick={()=>set([])}>Reset Checklist</button></details>
 <details><summary>How Does It Taste?</summary>
 {[
 ['Sharp or sour','Stir the shot first. If it still tastes sour and ran fast, try one notch finer. If the timing seemed fine, try 30 g out instead of 28 g at the same grind.'],
 ['Bitter or drying','If the shot dripped slowly, try one notch coarser. If the flow looked fine, stop a couple of grams earlier and taste again.'],
 ['Weak over ice','Taste the espresso before adding dairy. If it tastes good on its own, use less cream and pour over plenty of solid ice just before drinking.'],
 ['Foam separates','Swirl the pitcher right away and pour promptly. If there are big bubbles, tap the pitcher gently on a folded towel first.'],
 ['Hard to tell','Change one thing per cup. Save dose, yield, time, and grind under My Tasting Notes, then add one sentence about the flavor.']
 ].map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}
 </details>
 <details><summary>Equipment Manuals</summary><p><a href="https://www.delonghi.com/en-us/s/EM350BK" target="_blank" rel="noreferrer">De’Longhi Classic EM350BK</a></p><p><a href="https://images.salsify.com/images/d901d296ef1fde917a6049c2e380b4786ec24146/DBM-8.pdf" target="_blank" rel="noreferrer">Cuisinart Supreme Grind DBM-8 (PDF)</a></p></details>
 </section>
}
function Counter(){
 const [pick,choose]=useState(null)
 const [positions,move]=useState({})
 function next(i){
  const [sprite,,notes]=station[i]
  const key='ti-cafe-note-'+sprite
  let previous=positions[i]??-1
  if(positions[i]==null)try{const n=Number(sessionStorage.getItem(key)??-1);if(Number.isInteger(n)&&n>=0&&n<notes.length)previous=n}catch{}
  const index=(previous+1)%notes.length
  try{sessionStorage.setItem(key,String(index))}catch{}
  move(old=>({...old,[i]:index}))
  choose(i)
 }
 const selected=station[pick], note=selected?.[2][positions[pick]]
 return <header className="tc-hero">
 <h2>Ti’s Café <Pixel name="heart"/></h2>
 <p className="tc-question">Espresso Notes</p>
 <div className="tc-counter" role="group" aria-label="My coffee counter">
 {station.map(([sprite,label],i)=><button type="button" className="tc-tool" key={sprite} aria-label={label} title={label} aria-pressed={pick===i} onClick={()=>next(i)}><Pixel name={sprite}/>{i===1&&<span aria-hidden="true" className="tc-steam">▪<br/>▪</span>}</button>)}</div>
 <div role="status" className="tc-tip">{!note?<p>Tap anything on the counter. Tap it again for another note.</p>:<><small>{selected[1]} · {positions[pick]+1} of {selected[2].length}</small><strong>{note[0]}</strong><p>{note[1]}</p></>}</div>
 {note&&<div key={pick} className="tc-guide"><div className="tc-note-buttons"><button onClick={()=>next(pick)}>Next Note</button><button onClick={()=>choose(null)}>Close</button></div><ToolNote entry={counterCare[pick]}/>{pick===1&&<details><summary>Espresso Parts &amp; Attachments</summary>{parts.map(e=><ToolNote key={e[0]} entry={e}/>)}</details>}</div>}</header>
}
const bookKey='ti-cafe-book-v1'
const lines=s=>s.split('\n').map(x=>x.trim()).filter(Boolean)
function Editor({draft,setDraft,save,busy}){
 const field=k=>({value:draft[k],onChange:e=>setDraft({...draft,[k]:e.target.value})})
 return <form className="tc-learning" onSubmit={e=>{e.preventDefault();save()}}>
 <h3>{draft.id?'Edit My Recipe':'New Recipe'}</h3>
 <fieldset disabled={busy}>
 <label>Drink Name<input required maxLength={80} placeholder="Sunday morning breve" {...field('name')}/></label>
 <label>Serve It<select {...field('type')}><option>Hot</option><option>Iced</option><option>Prep</option></select></label>
 <label>Ingredients · One Per Line<textarea rows={5} required maxLength={2500} {...field('items')}/></label>
 <label>Steps · One Per Line<textarea rows={4} required maxLength={3000} {...field('steps')}/></label>
 <label>Little Things to Remember<textarea rows={2} maxLength={500} placeholder="How sweet? Whose favorite?" {...field('tip')}/></label>
 <button className="tc-action" disabled={['name','items','steps'].some(k=>!draft[k].trim())}>{busy?'Saving…':'Save Recipe'}</button>
 <button type="button" className="tc-secondary" onClick={()=>setDraft(null)}>Cancel</button>
 </fieldset></form>
}
function Recipe({recipe,owner,canSave,ready,write,onRate}){
 const [data,setData]=useState(()=>read(keyFor(recipe.id),{rating:0,notes:'',dose:'14',yield:'28',seconds:'',grind:'3'}));
 const [status,setStatus]=useState('');
 const [saving,setSaving]=useState(false);
 const update=(key,value)=>{setData(d=>({...d,[key]:value}));setStatus('Unsaved changes')};
 async function save(){setSaving(true);const ok=await accountStorage.setItem(keyFor(recipe.id),JSON.stringify(data));setSaving(false);if(ok)onRate(data.rating);setStatus(ok?'Saved to your account.':'Unable to save. Your notes are still here; try again.')}
 return <article className="tc-detail"><div className="tc-detail-head"><Pixel name={drinkArt(recipe)}/><div><h3>{recipe.name}</h3><p>{recipe.inspo}</p></div></div>
 {!ready&&<p className="tc-notice">You’re missing an ingredient; check your pantry before making this.</p>}
 {canSave&&<button className="tc-secondary" onClick={()=>write(recipe)}>{recipe.custom?'Edit Recipe':'Make My Own Version'}</button>}<h4>Ingredients</h4><ul>{recipe.items.map(v=><li key={v}>{v}</li>)}{recipe.milk&&<li><strong>{recipe.grams} g {recipe.milk.toLowerCase()}</strong> (about {Math.round(recipe.grams/30*10)/10} fl oz)</li>}</ul>
 <h4>How to Make It</h4><ol>{recipe.steps.map(v=><li key={v}>{v}</li>)}</ol>{recipe.tip&&<div className="tc-tip">{recipe.tip}{/espresso gets lost/i.test(recipe.tip)&&<div className="lost-lane" aria-hidden="true"><div className="lost-sheep"><Pixel name="sheep"/><b>?</b><b>?</b></div></div>}</div>}
 <div className="tc-journal"><h4>My Tasting Notes</h4>{canSave?<><div className="tc-stars" role="group" aria-label="Rate this recipe out of five">{[1,2,3,4,5].map(n=><button key={n} type="button" aria-label={'Rate '+n+' of 5'} aria-pressed={data.rating===n} onClick={()=>update('rating',n)}>{n<=data.rating?'★':'☆'}</button>)}<span>{data.rating?data.rating+'/5':'Not rated'}</span></div>
 {recipe.type!=='Prep'&&<div className="tc-fields">{[['dose','Ground coffee (g)'],['yield','Espresso out (g)'],['seconds','Time (s)'],['grind','Grind dot (from fine)']].map(([k,label])=><label key={k}>{label}<input inputMode="decimal" type="text" maxLength={12} value={data[k]??''} onChange={e=>update(k,e.target.value)}/></label>)}</div>}
 <label>What worked? What should I change next time?<textarea rows="4" maxLength={5000} value={data.notes||''} placeholder="More caramel? Finer grind? Less cream?" onChange={e=>update('notes',e.target.value)}/></label><button className="tc-action" onClick={save} disabled={saving}>{saving?'Saving…':'Save Tasting Notes'}</button><small role="status">{status}</small></>:<><p>Sign in to keep your ratings and notes private and available across devices.</p><button className="tc-action" onClick={()=>signIn(false,{returnToTab:true})}>Sign In</button></>}</div></article>
}
export default function TisCafe(){
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot);const owner=auth.user?.id||'guest',canSave=auth.state==='signed-in'&&!auth.diningOnly;
 return <CafeBody key={owner+':'+canSave} owner={owner} canSave={canSave}/>;
}
function CafeBody({owner,canSave}){
 const [book,keep]=useState(()=>canSave?read(bookKey,[]):[]),[draft,setDraft]=useState(null),[busy,lock]=useState(false)
 const recipesHere=[...book,...recipes]
 function write(r){
  setMessage('')
  setDraft({id:r?.custom?r.id:null,name:r?r.name+(r.custom?'':' (My Version)'):'',type:r?.type||'Hot',items:r?[...r.items,...(r.milk?[r.grams+' g '+r.milk]:[])].join('\n'):'',steps:r?.steps.join('\n')||'',tip:r?.tip||''})
  requestAnimationFrame(()=>document.querySelector('.tc-cafe form')?.scrollIntoView({block:'start'}))
 }
 async function saveRecipe(){
  if(busy)return
  const r={...draft,name:draft.name.trim(),custom:true,id:draft.id||'mine-'+crypto.randomUUID(),inspo:'From my recipe book',items:lines(draft.items),steps:lines(draft.steps)}
  const next=[r,...book.filter(x=>x.id!==r.id)]
  lock(true)
  try{
   if(!await accountStorage.setItem(bookKey,JSON.stringify(next)))throw Error()
   keep(next);setDraft(null);setFilter('Mine');setSelected(r.id);setMessage('Saved to My Recipes.');setPage('Menu')
  }catch{setMessage('Couldn’t save. Your draft is still here. Please try again.')}
  finally{lock(false)}
 }
 const [page,setPage]=useState('Menu'),[filter,setFilter]=useState('All'),[selected,setSelected]=useState('vanilla-caramel');
 const [pantry,setPantry]=useState(()=>read('ti-cafe-pantry',{ice:false,oat:false}));
 const [done,setDone]=useState(()=>read('ti-cafe-lessons',[]));
 const [message,setMessage]=useState(''),[amount,setAmount]=useState('5'),[unit,setUnit]=useState('oz'),[density,setDensity]=useState('1.02'),[pump,setPump]=useState('');
 const [ratings,setRatings]=useState(()=>Object.fromEntries(recipesHere.map(r=>[r.id,read(keyFor(r.id),{}).rating||0])));
 const ready=r=>(r.needs||[]).every(k=>pantry[k]);
 const chosen=recipesHere.find(r=>r.id===selected)||recipes[0];
 const filtered=recipesHere.filter(r=>filter==='All'||filter==='Mine'&&r.custom||filter==='Ready Now'&&ready(r)||filter===r.type);
 const changePantry=async k=>{const next={...pantry,[k]:!pantry[k]};setPantry(next);if(canSave)setMessage(await accountStorage.setItem('ti-cafe-pantry',JSON.stringify(next))?'Pantry saved.':'Could not sync pantry. Try again.');};
 const toggleLesson=async n=>{const next=done.includes(n)?done.filter(x=>x!==n):[...done,n];setDone(next);if(canSave)setMessage(await accountStorage.setItem('ti-cafe-lessons',JSON.stringify(next))?'Progress saved.':'Could not sync progress. Try again.');};
 const ml=Number(amount)*({oz:29.5735,tsp:5,tbsp:15,ml:1}[unit]||1);
 return <section id="ti-coffee" className="tc-cafe" aria-label="Ti’s Café"><Counter/>
 <nav className="tc-tabs" aria-label="Café sections">{['Menu','Measurements','Barista Academy'].map(p=><button key={p} aria-pressed={p===page} onClick={()=>{if(busy)return;setPage(p);setMessage('');setRatings(Object.fromEntries(recipesHere.map(r=>[r.id,read(keyFor(r.id),{}).rating||0])))}}>{p}</button>)}</nav>
 {page==='Menu'&&<><details className="tc-pantry"><summary>In My Kitchen</summary><label><input type="checkbox" checked={pantry.ice} onChange={()=>changePantry('ice')}/> Ice</label><label><input type="checkbox" checked={pantry.oat} onChange={()=>changePantry('oat')}/> Oat milk</label></details><small role="status">{message}</small><div className="tc-filters">{['All','Ready Now','Hot','Iced','Prep',...(canSave?['Mine']:[])].map(f=><button key={f} aria-pressed={filter===f} onClick={()=>{setFilter(f);const next=recipesHere.filter(r=>f==='All'||f==='Mine'&&r.custom||f==='Ready Now'&&ready(r)||f===r.type);if(next.length&&!next.some(r=>r.id===selected))setSelected(next[0].id);setRatings(Object.fromEntries(recipesHere.map(r=>[r.id,read(keyFor(r.id),{}).rating||0])))}}>{f==='Mine'?'My Recipes':f}</button>)}{canSave&&<button disabled={!!draft} className="tc-new" onClick={()=>write(null)}>+ New Recipe</button>}</div>
 {draft?<Editor {...{draft,setDraft,busy}} save={saveRecipe}/>:filtered.length===0?<p className="tc-learning">Your recipe book is ready. Start with New Recipe or make your own version of a drink on the menu.</p>:<div className="tc-menu"><div className="tc-menu-list">{filtered.map(r=><button key={r.id} className="tc-menu-card" aria-pressed={r.id===selected} onClick={()=>{setSelected(r.id);if(window.innerWidth<=680)requestAnimationFrame(()=>document.querySelector(".tc-detail")?.scrollIntoView({block:"start"}));setRatings(Object.fromEntries(recipesHere.map(v=>[v.id,read(keyFor(v.id),{}).rating||0])))}}><Pixel name={drinkArt(r)}/><span><strong>{r.name}</strong><small>{r.type}{r.custom?' · My Recipes':ready(r)?'':' · To Try'}</small>{ratings[r.id]>0&&<small>{'★'.repeat(ratings[r.id])} {ratings[r.id]}/5</small>}</span></button>)}</div><Recipe key={chosen.id+owner} recipe={chosen} owner={owner} canSave={canSave} ready={ready(chosen)} write={write} onRate={rating=>setRatings({...ratings,[chosen.id]:rating})}/></div>}</>}
 {page==='Measurements'&&<div className="tc-learning"><h3>Measuring by Weight</h3><p>I put my mug on the scale and press tare. Now I can pour straight into the mug and skip washing a measuring cup.</p><div className="tc-fields"><label>Amount<input type="number" min="0" step=".5" value={amount} onChange={e=>setAmount(e.target.value)}/></label><label>Unit<select value={unit} onChange={e=>setUnit(e.target.value)}><option value="oz">US fl oz</option><option value="tsp">Teaspoon</option><option value="tbsp">Tablespoon</option><option value="ml">mL</option></select></label><label>Ingredient<select value={density} onChange={e=>setDensity(e.target.value)}><option value="1.02">Half-and-half</option><option value="1.03">Oat milk (approx.)</option><option value="1">Water</option><option value="1.3">Syrup (approx.)</option></select></label></div><p className="tc-result">{Number.isFinite(ml)&&ml>=0?(ml*Number(density)).toFixed(1):'0'} g <small>approximately</small></p><p aria-live="polite">{{'1.02':'I weigh the half-and-half before steaming. Foam takes up more room in the pitcher, so it’s harder to judge by eye afterward.','1.03':'Give the carton a shake first. The oat solids can settle between drinks.','1':'A milliliter of water weighs about a gram. That’s why I can use the scale to measure water for syrup.','1.3':'Dissolved sugar makes syrup denser than water. A teaspoon of syrup weighs about 6.5 g compared with 5 g for water.'}[density]}</p><h4>My Torani Pump</h4><p>I use 1½ teaspoons (7.5 mL) as a rough guide for one pump in the recipes. For a closer estimate, tare a cup, add three full pumps, and divide the weight by three.</p><label>Grams per pump<input type="number" min="0" step=".1" value={pump} onChange={e=>setPump(e.target.value)}/></label>{Number(pump)>0&&<p>One pump ≈ {(Number(pump)/6.5).toFixed(2)} tsp (assuming typical syrup density).</p>}<h4>Quick Reference</h4><ul><li>1 tsp = 5 mL; 1 tbsp = 15 mL.</li><li>4 fl oz cream ≈ 120 g; 5 fl oz ≈ 150 g; 6 fl oz ≈ 180 g.</li><li>14 g grounds to 28 g espresso is a 1:2 ratio.</li></ul></div>}
 {page==='Barista Academy'&&<div className="tc-learning"><h3>Barista Academy</h3><BenchGuide/><h4>Practice Sessions</h4><p>{done.length===lessons.length?'All six practiced. Compare your last two tasting notes.':'Try one little experiment with your next cup.'}</p><p>{done.length} of {lessons.length} lessons complete</p><progress value={done.length} max={lessons.length}/>{lessons.map(([title,body],i)=><details key={title}><summary>{title}{done.includes(i)?' ✓':''}</summary><p>{body}</p><p className="tc-tip">{['Weigh the grounds that came out. Did you get back what you put in?','Stop at 28 g. How much more drips into the cup?','Make the same drink one notch finer tomorrow. Which cup did you prefer?','Swirl the pitcher. Does the cream look glossy or bubbly?','Which cup still tastes like coffee? Write down the amounts before finishing it.','Leave a clean cup on the counter for tomorrow morning.'][i]}</p><label><input type="checkbox" checked={done.includes(i)} onChange={()=>toggleLesson(i)}/> Mark as practiced</label></details>)}<small role="status">{message}</small><p>Equipment: De’Longhi Classic Black Edition EM350BK · Cuisinart Supreme Grind · BAGAIL scale · Lavazza Espresso 100% Arabica.</p>{!canSave&&<p>Sign in to save academy progress across devices.</p>}</div>}
 </section>
}
