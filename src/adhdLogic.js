// Public reading library and fictional inventory. No personal records or retailer URLs.
export const ARTICLES=[
 {topic:'Impulse spending',title:'Managing Money and ADHD: Expenses and Goals',source:'CHADD',url:'https://chadd.org/for-adults/managing-money-and-adhd-expenses-and-goals/',summary:'Notice spending patterns and make everyday money decisions easier to review.'},
 {topic:'Impulse spending',title:'Managing Money and ADHD: Minding Your Debts',source:'CHADD',url:'https://chadd.org/for-adults/managing-money-and-adhd-minding-your-debts/',summary:'Practical ways to recognize a spending trigger and create a pause before buying.'},
 {topic:'Impulse control',title:'ADHD Impulse Control Challenges',source:'ADDA',url:'https://add.org/adhd-impulse-control/',summary:'Explore small systems that put space between an impulse and a decision.'},
 {topic:'Money habits',title:'Managing Money and ADHD: Money Management Schedule',source:'CHADD',url:'https://chadd.org/for-adults/managing-money-and-adhd-money-management-schedule/',summary:'Build a manageable financial routine that can adapt to your week.'},
 {topic:'Executive function',title:'Time Management and ADHD: Day Planners',source:'CHADD',url:'https://chadd.org/for-adults/time-management-planner/',summary:'Find a planning system that makes tasks and time more visible.'},
 {topic:'Motivation',title:'ADHD and Motivation: 10 Productivity Hacks for Adults',source:'ADDA',url:'https://add.org/adhd-motivation/',summary:'Ideas for starting repetitive tasks, including working alongside someone else.'},
 {topic:'Home routines',title:'Organizing the Home and Office Space',source:'CHADD',url:'https://chadd.org/for-adults/organizing-the-home-and-office-space/',summary:'Break the feeling of overwhelm into a small, concrete organizing task.'},
 {topic:'Work',title:'Succeeding in the Workplace',source:'CHADD',url:'https://chadd.org/for-adults/succeeding-in-the-workplace/',summary:'Strategies for attention, paperwork, task initiation and deadlines at work.'},
 {topic:'Relationships',title:'Couples Living with ADHD: Manage Intense Emotions and Build Deeper Connections',source:'CHADD',url:'https://chadd.org/attention-article/couples-living-with-adhd-manage-intense-emotions-and-build-deeper-connections/',summary:'Consider ways to handle escalating conversations and reconnect as partners.'},
 {topic:'Sleep and focus',title:'Optimizing Executive Functions Through Sleep',source:'CHADD',url:'https://chadd.org/attention-article/optimizing-executive-functions-through-sleep/',summary:'A reflection on the relationship between sleep, daily functioning and energy.'},
 {topic:'Understanding ADHD',title:'ADHD in adults',source:'NHS',url:'https://www.nhs.uk/conditions/adhd-adults/',summary:'A clinical overview of common experiences, assessment and available support.'},
 {topic:'Independent living',title:'What Does It Take to Become an Adult?',source:'CHADD',url:'https://chadd.org/attention-article/what-does-it-take-to-become-an-adult/',summary:'Think about developing daily-life skills in small steps instead of all at once.'}
];
export const COMMUNITY_ARCHIVE=[
 {title:'How do keep from overspending',url:'https://www.reddit.com/r/ADHD/comments/1cprn5h/',published:'2024-05-11',topic:'Impulse spending',summary:'A community discussion about pausing before checking out and revisiting a cart later.'},
 {title:'How do you guys deal with impulse buying?',url:'https://www.reddit.com/r/ADHD/comments/1pnhad1/how_do_you_guys_deal_with_impulse_buying_i_just/',published:'2025-12-15',topic:'Impulse spending',summary:'Readers discuss ways to create friction before an unplanned purchase.'},
 {title:'How do you prompt yourself to start a task?',url:'https://www.reddit.com/r/ADHD/comments/1t9y4d3/how_do_you_prompt_yourself_to_start_a_task/',published:'2026-05-11',topic:'Task initiation',summary:'A peer discussion about getting started on chores and working alongside others.'}
];
export const localDate=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const ordinal=date=>Math.floor(Date.parse(date+'T00:00:00Z')/86400000);
const modulo=(n,l)=>((n%l)+l)%l;
const dayMs=86400000;
export function validCommunity(post,now=Date.now()){
 try{const u=new URL(post.url);const stamp=Date.parse(post.published);return u.protocol==='https:'&&!u.username&&!u.password&&['www.reddit.com','reddit.com','old.reddit.com'].includes(u.hostname)&&/^\/r\/adhd\/comments\/[a-z0-9]+\//i.test(u.pathname)&&typeof post.title==='string'&&post.title.length>4&&post.title.length<=220&&Number.isFinite(stamp)&&now-stamp>=-dayMs&&now-stamp<=14*dayMs;}catch{return false}
}
const readingRecord=(item,kind)=>({...item,source:kind==='community'?'r/ADHD':item.source,category:'ADHD',priority:'learning',manual:true,kind:'article',readingKind:kind});
export function dailyReads(date,data,now=Date.now()){
 const n=ordinal(date);const i=Number.isFinite(n)?n:0;
 const spending=ARTICLES[modulo(i,4)],skills=ARTICLES[4+modulo(i,ARTICLES.length-4)];
 const fresh=Array.isArray(data?.posts)?[...new Map(data.posts.filter(p=>validCommunity(p,now)).map(p=>[p.url,p])).values()]:[];
 const list=fresh.length?fresh:COMMUNITY_ARCHIVE;
 const peer={...list[modulo(i,list.length)],archived:!fresh.length};
 return [readingRecord(spending,'resource'),readingRecord(skills,'resource'),readingRecord(peer,'community')];
}
export const CATALOG=[
 {id:'chalk-bag',name:'Canvas chalk bag',category:'Climbing',price:2800,icon:'mountain'},
 {id:'hold-set',name:'Mini climbing hold set',category:'Climbing',price:6400,icon:'mountain'},
 {id:'art-print',name:'Impressionist art print',category:'Art',price:2400,icon:'palette'},
 {id:'notebook',name:'Linen-bound notebook',category:'Art & stationery',price:1800,icon:'book'},
 {id:'nail-kit',name:'Milky blush gel manicure set',category:'Personal care',price:3200,icon:'sparkles'},
 {id:'packing-cubes',name:'Sage travel packing cubes',category:'Travel',price:2600,icon:'luggage'},
 {id:'keyboard',name:'Low-profile mechanical keyboard',category:'Tech',price:8900,icon:'keyboard'},
 {id:'desk-lamp',name:'Warm brass desk lamp',category:'Home & design',price:4500,icon:'lamp'}
];
export const REASONS=['Useful for something coming up','Replacing something','A gift','Novelty or curiosity','Stress or a difficult day','Just browsing','Not sure yet'];
export const REVIEWS=['Still interested','Could wait','No longer want it'];
export const money=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format((Number(cents)||0)/100);
export const subtotal=items=>items.reduce((sum,x)=>sum+(Number.isInteger(x.price)&&x.price>=0?x.price:0),0);
export const initialShop=()=>({cart:[CATALOG[0],CATALOG[2],CATALOG[5]].map(x=>({...x})),orders:[]});
export function normalizeShop(raw){
 const clean=items=>(Array.isArray(items)?items:[]).filter(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&x.name.trim()&&Number.isSafeInteger(x.price)&&x.price>=0&&x.price<=100000000).map(x=>({...x,name:x.name.slice(0,100)}));
 if(!raw||!Array.isArray(raw.cart)||!Array.isArray(raw.orders))return initialShop();
 return {cart:clean(raw.cart),orders:raw.orders.filter(x=>x&&typeof x.id==='string'&&Number.isFinite(Date.parse(x.at))).map(x=>({...x,items:clean(x.items)})).filter(x=>x.items.length)};
}
export function pretendOrder(shop,reason,note,now=new Date(),id=String(now.getTime())){
 if(!shop.cart.length)return shop;
 return {cart:[],orders:[{id,at:now.toISOString(),items:shop.cart.map(x=>({...x})),reason:REASONS.includes(reason)?reason:'',note:String(note||'').trim().slice(0,500),review:''},...shop.orders]};
}
export function reviewOrder(shop,id,review){if(!REVIEWS.includes(review)&&review!=='')return shop;return {...shop,orders:shop.orders.map(x=>x.id===id?{...x,review}:x)}}
export function shopSummary(orders){return {total:orders.reduce((s,o)=>s+subtotal(o.items),0),count:orders.length,released:orders.filter(o=>o.review==='No longer want it').length}}
