import GoogleMark from './GoogleMark.jsx';
import React,{useEffect,useState,useSyncExternalStore} from 'react';
import {Brain,BookOpen,Star,ShoppingBag,Check,Mountain,Palette,Sparkles,Luggage,Keyboard,Lamp,Plus,X,Shirt,Footprints,Box,CookingPot,GlassWater,PawPrint,Leaf,Briefcase,Cpu,Coffee,House} from 'lucide-react';
import DailyCheckIn from './DailyCheckIn.jsx';
import ADHDMicroLessons from './ADHDMicroLessons.jsx';
import NeurodiversityTools from './NeurodiversityTools.jsx';
import RechargeCheckIn from './RechargeCheckIn.jsx';
import {subscribeAccount,getAccountSnapshot,signIn} from './accountStorage.js';
import {sameDeskURL} from './deskLinks.js';
import {displayTitle} from './editorialTypography.js';
import {SHOP_CATEGORIES,SHOP_PAGE_SIZE,shopItems,REASONS,REVIEWS,localDate,dailyReads,money,subtotal,initialShop,normalizeShop,pretendOrder,reviewOrder,shopSummary} from './adhdLogic.js';
import {weeklyRecipes,recipeBookmark} from './weeklyRecipes.js';
import './adhd.css';
const ICONS={mountain:Mountain,palette:Palette,book:BookOpen,sparkles:Sparkles,luggage:Luggage,keyboard:Keyboard,lamp:Lamp,shirt:Shirt,shoes:Footprints,cube:Box,cookware:CookingPot,glass:GlassWater,paw:PawPrint,leaf:Leaf,briefcase:Briefcase,tech:Cpu,bowl:Coffee,home:House,bag:ShoppingBag};
function readShop(key){if(!key)return initialShop();try{return normalizeShop(JSON.parse(localStorage.getItem(key)||'null'))}catch{return initialShop()}}
function PretendShop({userId}){
 const key=userId?'newspaper-private-pretend-shop:'+userId:null;
 const [shop,setShop]=useState(()=>readShop(key)),[reason,setReason]=useState(''),[note,setNote]=useState(''),[custom,setCustom]=useState(''),[price,setPrice]=useState(''),[status,setStatus]=useState(''),[receipt,setReceipt]=useState(null);
 const [category,setCategory]=useState('All interests'),[page,setPage]=useState(0);
 const items=shopItems(category),pages=Math.max(1,Math.ceil(items.length/SHOP_PAGE_SIZE)),visible=items.slice(page*SHOP_PAGE_SIZE,(page+1)*SHOP_PAGE_SIZE);
 const summary=shopSummary(shop.orders);
 const update=next=>{setShop(next);if(!key)return true;try{localStorage.setItem(key,JSON.stringify(next));return true}catch{setStatus('Browser storage is unavailable. Changes will last until you leave this page.');return false}};
 const add=item=>{if(shop.cart.some(x=>x.id===item.id))return;update({...shop,cart:[...shop.cart,item]});setReceipt(null)};
 const checkout=()=>{if(!shop.cart.length)return;const next=pretendOrder(shop,reason,note,new Date(),crypto.randomUUID?.()||String(Date.now()));const ok=update(next);setReceipt(next.orders[0]);setNote('');setReason('');if(ok)setStatus('Pretend order recorded. No money was spent.')};
 const customAdd=e=>{e.preventDefault();const n=Number(price);if(!custom.trim()||price===''||!Number.isFinite(n)||n<0||n>1e6)return;add({id:'custom-'+(crypto.randomUUID?.()||Date.now()),name:custom.trim().slice(0,100),category:'Your item',icon:'bag',price:Math.round(n*100)});setCustom('');setPrice('')};
 return <section className="adhd-shop adhd-panel" aria-label="Pretend shopping cart">
 <div className="adhd-heading"><div><h3><ShoppingBag size={19}/> The pretend shop</h3><p>Enjoy choosing and checking out without buying anything. All items and prices here are fictional.</p></div><span className="adhd-zero">$0 charged</span></div>
 <div className="adhd-shop-layout"><div className="adhd-catalog"><div className="adhd-catalog-heading"><h4>Browse your interests</h4><label><span className="adhd-filter-label">Category</span><select aria-label="Shop category" value={category} onChange={e=>{setCategory(e.target.value);setPage(0)}}><option>All interests</option>{SHOP_CATEGORIES.map(name=><option key={name}>{name}</option>)}</select></label></div><div className="adhd-products">{visible.map(item=>{const Icon=ICONS[item.icon]||ShoppingBag,added=shop.cart.some(x=>x.id===item.id);return <article key={item.id} className="adhd-product"><div className={'adhd-product-art art-'+item.icon}><Icon size={26} strokeWidth={1.2} aria-hidden="true"/></div><div><small>{item.category}</small><strong>{item.name}</strong><span>{money(item.price)}</span></div><button type="button" className="adhd-add" aria-label={(added?'Remove ':'Add ')+item.name+(added?' from pretend cart':' to pretend cart')} aria-pressed={added} onClick={()=>added?update({...shop,cart:shop.cart.filter(x=>x.id!==item.id)}):add(item)}>{added?<Check size={16}/>:<Plus size={16}/>}</button></article>})}</div>
 <div className="adhd-catalog-pages"><small>{page*SHOP_PAGE_SIZE+1}–{Math.min((page+1)*SHOP_PAGE_SIZE,items.length)} of {items.length} items</small>{pages>1&&<div><button type="button" disabled={page===0} onClick={()=>setPage(p=>p-1)}>Previous</button><button type="button" disabled={page>=pages-1} onClick={()=>setPage(p=>p+1)}>Next</button></div>}</div>
 <details className="adhd-extra"><summary>Add something you're tempted to buy</summary><form className="adhd-custom" onSubmit={customAdd}><label>Item<input value={custom} onChange={e=>setCustom(e.target.value)} placeholder="What caught your eye?" maxLength={100} required/></label><label>Estimated price ($)<input type="number" min="0" max="1000000" step=".01" value={price} onChange={e=>setPrice(e.target.value)} required/></label><button type="submit" disabled={!custom.trim()||price===''}>Add to cart</button></form></details></div>
 <div className="adhd-cart"><h4>My cart <span>{shop.cart.length}</span></h4>{shop.cart.length?shop.cart.map(item=><div className="adhd-cart-line" key={item.id}><span>{item.name}</span><strong>{money(item.price)}</strong><button aria-label={'Remove '+item.name} type="button" onClick={()=>update({...shop,cart:shop.cart.filter(x=>x.id!==item.id)})}><X size={15}/></button></div>):<p className="adhd-muted">Your cart is empty.</p>}
 <div className="adhd-total"><span>Imagined subtotal</span><strong>{money(subtotal(shop.cart))}</strong></div><label>What drew me to these? <select value={reason} onChange={e=>setReason(e.target.value)}><option value="">Select a reason (optional)</option>{REASONS.map(x=><option key={x}>{x}</option>)}</select></label><label>Note (optional)<input value={note} maxLength={500} onChange={e=>setNote(e.target.value)} placeholder="Something I need, want or feel"/></label><button className="adhd-checkout" type="button" disabled={!shop.cart.length} onClick={checkout}><ShoppingBag size={17}/> Place pretend order</button><small>No actual checkout, payment or shopping links.</small>
 {receipt&&<div className="adhd-receipt" role="status"><Check size={19}/><div><b>Pretend order complete</b><p>{receipt.items.length} items · {money(subtotal(receipt.items))} imagined · $0 paid. Revisit it later in your order history.</p></div></div>}</div></div>
 <details className="adhd-extra adhd-history"><summary>Shopping reflection & history <span>{summary.count} orders</span></summary><div className="adhd-history-stats"><div><strong>{money(summary.total)}</strong><small>Total imagined</small></div><div><strong>{summary.count}</strong><small>Pretend orders</small></div><div><strong>{summary.released}</strong><small>No longer wanted</small></div></div><p className="adhd-muted">Imagined totals are not verified savings. Revisit a cart on a different day and see whether you still want it.</p>
 {shop.orders.length?shop.orders.map(order=><article key={order.id} className="adhd-order"><div className="adhd-heading"><strong>{new Date(order.at).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})}</strong><b>{money(subtotal(order.items))} imagined</b></div><p>{order.items.map(x=>x.name).join(' · ')}</p>{order.reason&&<small>Reason: {order.reason}</small>}{order.note&&<p>{order.note}</p>}<label>Looking back <select value={order.review||''} onChange={e=>update(reviewOrder(shop,order.id,e.target.value))}><option value="">Not reviewed</option>{REVIEWS.map(x=><option key={x}>{x}</option>)}</select></label></article>):<p>No pretend orders yet.</p>}
 {shop.orders.length>0&&<button type="button" onClick={()=>{if(window.confirm('Clear your pretend order history on this device?')){update({...shop,orders:[]});setReceipt(null)}}}>Clear order history</button>}</details>
 <p className="adhd-muted" role="status">{status|| (userId?'Your cart and reflections stay in this browser, separate from your cloud account. Anyone with access to this device may be able to read them.':'Guest session only. Sign in to keep cart and order history on this device.')}</p>
 </section>
}
function WeeklyKitchen({date,saved,onSave}){
 const {label,recipes}=weeklyRecipes(date);
 return <section className="adhd-panel adhd-kitchen" aria-label="Weekly recipes">
  <div className="adhd-heading"><div><h3><CookingPot size={19}/> This week in the kitchen</h3><p>Two approachable dishes to try. Star your favorites to find them in My Desk under Recipes.</p></div><small className="adhd-week">{label}</small></div>
  <div className="adhd-recipe-grid">{recipes.map(recipe=>{
   const starred=saved.some(item=>sameDeskURL(item.url,recipe.url));
   return <article className="adhd-read adhd-recipe" key={recipe.url}>
    <div className="adhd-heading"><small>{recipe.cuisine} · {recipe.time} · Serves {recipe.serves}</small><button type="button" aria-label={(starred?'Remove saved recipe: ':'Save recipe: ')+recipe.title} aria-pressed={starred} onClick={()=>onSave(recipeBookmark(recipe))}><Star size={17} fill={starred?'currentColor':'none'}/></button></div>
    <h4 className="adhd-recipe-title">{recipe.title}</h4><p>{recipe.description}</p>
    <p><strong>Key ingredients:</strong> {recipe.ingredients.join(', ')}</p>
    <p><strong>Serving idea:</strong> {recipe.serveWith}</p>
    <div className="adhd-source-link"><a href={recipe.url} target="_blank" rel="noreferrer">View full recipe</a><small>{recipe.source}</small></div>
   </article>
  })}</div>
 </section>
}
export default function ADHD({saved,onSave}){
 const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot),[data,setData]=useState(null),[status,setStatus]=useState('checking'),[date,setDate]=useState(localDate);
 useEffect(()=>{let active=true;const refresh=()=>{setDate(localDate());fetch(import.meta.env.BASE_URL+'data/adhd-community.json',{cache:'no-store',signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error('Unavailable');return r.json()}).then(x=>{if(active){setData(x);setStatus(x.status||'unavailable')}}).catch(()=>{if(active)setStatus('unavailable')})};refresh();const t=setInterval(refresh,300000);const visible=()=>{if(document.visibilityState==='visible')refresh()};document.addEventListener('visibilitychange',visible);return()=>{active=false;clearInterval(t);document.removeEventListener('visibilitychange',visible)}},[]);
 const reads=dailyReads(date,data),peer=reads[2];
 return <section className="adhd-page" aria-label="Neurodiversity"><div className="adhd-page-heading"><Brain size={24} strokeWidth={1.5}/><div><h2>Neurodiversity</h2><p>ADHD, autism, AuDHD, and related mental health topics, including OCD.</p></div></div>
 <ADHDMicroLessons key={date} date={date} saved={saved} onSave={onSave}/>
 <NeurodiversityTools saved={saved} onSave={onSave}/>
 <RechargeCheckIn key={auth.user?.id||'guest'}/>
 <section className="adhd-panel adhd-reads adhd-coffee"><div className="adhd-heading"><div><h3><BookOpen size={19}/> Over coffee</h3><p>ADHD and OCD, everyday life, and community perspectives.</p></div><a href="https://www.reddit.com/r/ADHD/" target="_blank" rel="noreferrer">r/ADHD</a></div>
 <div className="adhd-reads-grid">{reads.map((item,index)=>{const starred=saved.some(x=>sameDeskURL(x.url,item.url));return <article className={'adhd-read'+(index===0?' adhd-lead-read':'')} key={item.url}>
  <div className="adhd-heading"><small>{item.readingKind==='community'?(item.archived?'Community archive':'Community discussion'):item.topic} · {item.source}</small><button type="button" aria-label={starred?'Remove saved article':'Save article'} aria-pressed={starred} onClick={()=>onSave(item)}><Star size={17} fill={starred?'currentColor':'none'}/></button></div>
  <a className="adhd-read-title" href={item.url} target="_blank" rel="noreferrer">{displayTitle(item.headline||item.title)}</a><p>{item.summary||'A discussion from the ADHD community about everyday strategies.'}</p>
  {item.tip&&<div className="adhd-coffee-tip"><strong>Something to keep in mind</strong><p>{item.tip}</p></div>}
  {item.readingKind==='community'?<small>Personal experiences, not clinical guidance.{item.published?' · '+item.published.slice(0,10):''}</small>:<div className="adhd-source-link"><a href={item.url} target="_blank" rel="noreferrer">Read the {item.perspective?'personal account':'original article'}</a>{item.perspective&&<small>{item.perspective}</small>}</div>}
  </article>})}</div><p className="adhd-muted">{peer.archived?(status==='checking'?'Checking for a recent community discussion.':'No recent suitable Reddit post available. An archived discussion is shown instead.'):(status==='cached'?'Recent discussion from the last available public feed.':'Recent discussion from the public subreddit feed.')} These are educational reads, not individual treatment instructions.</p></section>
 {auth.user?<DailyCheckIn key={auth.user.id} userId={auth.user.id}/>:<section className="adhd-panel adhd-signin"><div><h3>Daily check-in</h3><p>Sign in to access your existing private, device-local tracker.</p></div><button type="button" onClick={()=>signIn()}><GoogleMark/>Sign in with Google</button></section>}
 <WeeklyKitchen date={date} saved={saved} onSave={onSave}/>
 <PretendShop key={auth.user?.id||'guest'} userId={auth.user?.id}/>
 </section>
}
