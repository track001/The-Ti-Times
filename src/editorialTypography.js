// Display-only cleanup; never modify source records, URLs, or user notes.
const entities={amp:'&',quot:'"',apos:"'",nbsp:' ',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“',ndash:'–',mdash:' · ',hellip:'…',lt:'<',gt:'>',copy:'©',reg:'®',trade:'™',bull:'•',middot:'·',deg:'°',times:'×',divide:'÷',minus:'−',micro:'µ',euro:'€',pound:'£',yen:'¥',laquo:'«',raquo:'»',eacute:'é',Eacute:'É',aacute:'á',ouml:'ö',uuml:'ü',ntilde:'ñ',ccedil:'ç',agrave:'à',egrave:'è',acirc:'â',ecirc:'ê',auml:'ä',szlig:'ß',oacute:'ó',iacute:'í',uacute:'ú'};
export function displayTitle(value){
 if(typeof value!=='string')return value;
 let s=decodeEditorialEntities(value);
 return s.replace(/<\/?(?:a|span|strong|b|em|i|p|div|br|h[1-6]|font)(?:\s+[^<>]*)?\s*\/?>/gi,' ').replace(/[ \t]*\u2014[ \t]*/g,' · ').replace(/\s+/g,' ').trim();
}
function decodeEditorialEntities(value){
 let s=value;
 for(let i=0;i<4;i++)s=s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(all,k)=>{if(k[0]==='#'){const n=k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):Number(k.slice(1));return Number.isInteger(n)&&n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):all}return Object.hasOwn(entities,k)?entities[k]:Object.hasOwn(entities,k.toLowerCase())?entities[k.toLowerCase()]:all});
 return s;
}
export function displayProse(value){return typeof value==='string'?decodeEditorialEntities(value).replace(/<\/?(?:a|span|strong|b|em|i|p|div|br|h[1-6]|font|li|ul|ol|blockquote)(?:\s+[^<>]*)?\s*\/?>/gi,' ').replace(/[ \t]*\u2014[ \t]*/g,', ').replace(/\s+/g,' ').trim():value;}
