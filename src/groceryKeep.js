// The shared Keep link is stored only in the signed-in user's private desk.
export function parseKeepListURL(value){
 const text=String(value||'').trim();if(!text||text.length>500)throw Error('Paste the URL of your opened Google Keep list.');
 let url;try{url=new URL(text)}catch{throw Error('Paste the full HTTPS Google Keep list URL.')}
 const match=url.hash.match(/^#(LIST|NOTE)\/([A-Za-z0-9_-]{8,200})$/);
 if(url.protocol!=='https:'||url.hostname!=='keep.google.com'||url.port||url.username||url.password||url.search||!/^\/(?:u\/\d+\/?|)$/.test(url.pathname)||!match)throw Error('Open the actual note in Google Keep and paste its address, including the note ID.');
 // Strip the account-slot index because other collaborators may use a different Google account slot.
 return 'https://keep.google.com/#'+match[1]+'/'+match[2];
}
export function parseSnapshot(text){
 const items=String(text||'').split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!/^(?:[-*]\s*)?(?:\[x\]|☑|✅|✓)\s*/i.test(s)).map(s=>s.replace(/^(?:[-*•]\s*)?(?:\[ \]|☐)?\s*/,'').trim()).filter(Boolean);
 if(items.length>100||items.some(s=>s.length>300))throw Error('Use up to 100 items with at most 300 characters each.');
 return items;
}
export function readGroceryPanel(raw){
 try{
  const d=typeof raw==='string'?JSON.parse(raw):raw;
  if(!d||d.version!==1)return {version:1,url:'',items:[],previewUpdatedAt:'',previewSource:''};
  const url=d.url?parseKeepListURL(d.url):'';
  const items=Array.isArray(d.items)?parseSnapshot(d.items.join('\n')):[];
  const completed=Array.isArray(d.completed)?parseSnapshot(d.completed.join('\n')):[];
  const previewUpdatedAt=Number.isFinite(Date.parse(d.previewUpdatedAt))?new Date(d.previewUpdatedAt).toISOString():'';
  return {version:1,url,items,completed,updatedAt:Number.isFinite(Date.parse(d.updatedAt))?new Date(d.updatedAt).toISOString():'',previewUpdatedAt,previewSource:d.previewSource==='screenshot'?'screenshot':'manual',notes:typeof d.notes==='string'?d.notes.slice(0,4000):''};
 }catch{return {version:1,url:'',items:[],previewUpdatedAt:'',previewSource:''}}
}

// The native shared grocery list uses the same versioned record as the optional Keep import.
export function changeGroceryItem(data,action,value=''){
 const items=[...(data.items||[])],completed=[...(data.completed||[])];
 const item=String(value).trim();const same=(a,b)=>a.toLocaleLowerCase()===b.toLocaleLowerCase();
 if(action==='clear-completed')return {...data,items,completed:[],updatedAt:new Date().toISOString()};
 if(!item||item.length>300||/[\r\n]/.test(item))throw Error('Enter one grocery item, up to 300 characters.');
 const i=items.findIndex(x=>same(x,item)),j=completed.findIndex(x=>same(x,item));
 if(action==='add'||action==='restore'){
  if(i>=0)throw Error('That item is already on the shopping list.');
  if(action==='restore'&&j<0)throw Error('That item is no longer in completed items.');
  if(items.length>=100)throw Error('The shopping list has reached 100 items.');
  if(j>=0)completed.splice(j,1);items.push(item);
 }else if(action==='complete'){
  if(i<0)throw Error('That item is no longer on the shopping list.');
  if(completed.length>=100&&j<0)throw Error('Clear completed items before checking off more.');
  if(j<0)completed.push(items[i]);items.splice(i,1);
 }else throw Error('Unknown list action.');
 return {...data,items,completed,updatedAt:new Date().toISOString()};
}
