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
  const previewUpdatedAt=Number.isFinite(Date.parse(d.previewUpdatedAt))?new Date(d.previewUpdatedAt).toISOString():'';
  return {version:1,url,items,previewUpdatedAt,previewSource:d.previewSource==='screenshot'?'screenshot':'manual',notes:typeof d.notes==='string'?d.notes.slice(0,4000):''};
 }catch{return {version:1,url:'',items:[],previewUpdatedAt:'',previewSource:''}}
}
