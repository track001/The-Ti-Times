export const GALLERY_PAGE_SIZE=12;
export const PNG_PREFIX='data:image/png;base64,';
export const THUMB_PREFIX='data:image/jpeg;base64,';
export const MAX_PNG_LENGTH=6000000;
export const MAX_THUMB_LENGTH=200000;
export function isGalleryImage(value,prefix,max){
 return typeof value==='string'&&value.startsWith(prefix)&&value.length>=80&&value.length<=max;
}
export function galleryDate(value){
 const date=new Date(value);
 return Number.isFinite(date.getTime())?new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(date):'Date unavailable';
}
export function galleryPage(rows){
 const list=Array.isArray(rows)?rows:[];
 return {items:list.slice(0,GALLERY_PAGE_SIZE),hasMore:list.length>GALLERY_PAGE_SIZE};
}
export function gallerySnapshot(canvas,makeCanvas=()=>document.createElement('canvas')){
 const image_png=canvas.toDataURL('image/png');
 const small=makeCanvas();small.width=320;small.height=200;
 const ctx=small.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,320,200);ctx.drawImage(canvas,0,0,320,200);
 const thumbnail=small.toDataURL('image/jpeg',.78);
 if(!isGalleryImage(image_png,PNG_PREFIX,MAX_PNG_LENGTH)||!isGalleryImage(thumbnail,THUMB_PREFIX,MAX_THUMB_LENGTH))throw Error('Drawing is too large to save. Download a PNG instead.');
 return {image_png,thumbnail};
}
export function appendGalleryPage(existing,items){
 const ids=new Set(existing.map(item=>item.id));
 return [...existing,...items.filter(item=>{if(ids.has(item.id))return false;ids.add(item.id);return true})];
}
