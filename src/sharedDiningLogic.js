import {DINING_POOL} from './diningPicks.js';

export function diningKey(pick) { return 'restaurant:'+(pick.savedName||pick.name); }
export function diningRecord(pick) {
  return {kind:'restaurant',title:pick.name,name:pick.name,region:pick.region,address:pick.address,price:pick.price,menu:pick.menu,url:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(pick.name+' '+pick.address)};
}
export function sharedDiningRecords(rows) {
  const catalog=new Map(DINING_POOL.map(p=>[diningKey(p),p]));
  return Object.fromEntries((Array.isArray(rows)?rows:[]).flatMap(row=>{
    const pick=catalog.get(row?.restaurant_key);
    return pick?[[diningKey(pick),diningRecord(pick)]]:[];
  }));
}
export function sharedDiningPicks(saved) {
  const catalog=new Map(DINING_POOL.map(p=>[diningKey(p),p]));
  return Object.keys(saved||{}).map(key=>catalog.get(key)).filter(Boolean);
}
export function validDiningKey(key) {return DINING_POOL.some(p=>diningKey(p)===key);}
