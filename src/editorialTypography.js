// Display-only cleanup; never modify source records, URLs, or user notes.
const entities={amp:'&',quot:'"',apos:"'",nbsp:' ',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“',ndash:'–',mdash:' · ',hellip:'…',lt:'<',gt:'>'};
export function displayTitle(value){
 if(typeof value!=='string')return value;
 let s=value;
 for(let i=0;i<2;i++)s=s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(all,k)=>{if(k[0]==='#'){const n=k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):Number(k.slice(1));return Number.isInteger(n)&&n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):all}return entities[k.toLowerCase()]??all});
 return s.replace(/<\/?(?:a|span|strong|b|em|i|p|div|br|h[1-6]|font)(?:\s+[^<>]*)?\s*\/?>/gi,' ').replace(/[ \t]*\u2014[ \t]*/g,' · ').replace(/\s+/g,' ').trim();
}
export function displayProse(value){return typeof value==='string'?value.replace(/[ \t]*\u2014[ \t]*/g,', '):value;}
