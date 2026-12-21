export const MAX_FILE=25*1024*1024;
export const MAX_PAGES=50;
export const checkFile=(file,max=MAX_FILE)=>{if(!file||file.size===0)throw Error('Choose a nonempty file.');if(file.size>max)throw Error('File exceeds the '+Math.round(max/1048576)+' MB limit.');return file};
export const safeName=(name='document')=>name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,100)||'document';
export const stem=(name='document')=>safeName(name).replace(/\.[^.]+$/,'')||'document';
export function downloadFile(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=safeName(name);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
export function download(data,name,type='application/octet-stream'){const blob=data instanceof Blob?data:new Blob([data],{type});downloadFile(blob,name);window.dispatchEvent(new CustomEvent('toolbelt-export',{detail:{blob,name:safeName(name)}}))}
export function parsePages(value,count){const pages=new Set();for(const part of value.split(',')){const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);if(!m)throw Error('Use page numbers or ranges, such as 1, 3-5.');const a=Number(m[1]),b=Number(m[2]||m[1]);if(a<1||b>count||a>b)throw Error('Page range is outside the document.');for(let n=a;n<=b;n++)pages.add(n-1)}return [...pages]}
export function password(length,alphabet){if(!Number.isInteger(length)||length<8||length>128||alphabet.length<2)throw Error('Choose 8 to 128 characters and at least one character set.');const cutoff=256-256%alphabet.length;let out='';while(out.length<length){for(const b of crypto.getRandomValues(new Uint8Array(128))){if(b<cutoff)out+=alphabet[b%alphabet.length];if(out.length===length)break}}return out}
export const UNITS={Length:{m:1,km:1000,cm:.01,mm:.001,in:.0254,ft:.3048,yd:.9144,mi:1609.344},Mass:{kg:1,g:.001,lb:.45359237,oz:.028349523125},Volume:{L:1,mL:.001,'US gal':3.785411784,'US cup':.2365882365,'US fl oz':.0295735295625},Speed:{'m/s':1,'km/h':1/3.6,mph:.44704,knot:.5144444444},Temperature:{C:1,F:1,K:1},Data:{B:1,KB:1000,MB:1e6,GB:1e9,KiB:1024,MiB:1048576,GiB:1073741824},Pressure:{Pa:1,kPa:1000,bar:1e5,psi:6894.757293168,atm:101325},Energy:{J:1,kJ:1000,Wh:3600,kWh:3600000}};
export function convertUnits(category,amount,from,to){if(!Number.isFinite(amount)||!(from in UNITS[category])||!(to in UNITS[category]))throw Error('Enter a valid number and units.');if(category==='Temperature'){const c=from==='F'?(amount-32)*5/9:from==='K'?amount-273.15:amount;if(c< -273.15)throw Error('Temperature below absolute zero.');return to==='F'?c*9/5+32:to==='K'?c+273.15:c}return amount*UNITS[category][from]/UNITS[category][to]}
export function safeHttps(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port?u.href:null}catch{return null}}
export function findRecipe(value){let recipe=null;function visit(v,depth=0){if(!v||recipe||depth>12)return;if(Array.isArray(v)){v.slice(0,500).forEach(x=>visit(x,depth+1));return}if(typeof v==='object'){if([v['@type']].flat().some(x=>typeof x==='string'&&x.split('/').at(-1)==='Recipe')){recipe=v;return}for(const key of ['@graph','mainEntity','itemListElement'])visit(v[key],depth+1)}}visit(value);return recipe}
export function recipeSteps(v){if(typeof v==='string')return [v];if(Array.isArray(v))return v.flatMap(recipeSteps);if(v&&typeof v==='object')return v.itemListElement?recipeSteps(v.itemListElement):recipeSteps(v.text||v.name||'');return []}
export function cleanRecipe(recipe,clean=s=>String(s??'')){if(!recipe)return null;const ing=Array.isArray(recipe.recipeIngredient)?recipe.recipeIngredient:[recipe.recipeIngredient].filter(Boolean);return {name:clean(recipe.name||'Recipe').slice(0,250),yield:clean([recipe.recipeYield].flat().filter(Boolean).join(', ')).slice(0,200),time:clean(recipe.totalTime||recipe.cookTime||'').slice(0,100),ingredients:ing.slice(0,100).map(x=>clean(x).slice(0,500)).filter(Boolean),steps:recipeSteps(recipe.recipeInstructions).slice(0,100).map(x=>clean(x).slice(0,2000)).filter(Boolean)}}
export function jobMatches(job,query,location){const text=[job.title,job.company,job.location,job.track,job.workplace].filter(Boolean).join(' ').toLowerCase();return query.toLowerCase().trim().split(/\s+/).every(q=>text.includes(q))&&location.toLowerCase().trim().split(/\s+/).every(q=>text.includes(q))}
export function normalizeJobs(rows){const map=new Map();for(const row of rows){const url=safeHttps(row.url);if(!url||!row.title)continue;const u=new URL(url);u.hash='';for(const k of [...u.searchParams.keys()])if(k.startsWith('utm_'))u.searchParams.delete(k);const id=u.href;const old=map.get(id);map.set(id,{...old,...row,url:id})}return [...map.values()]}
export const TV_CHANNELS=[
 {name:'France 24 English',country:'France',language:'English',url:'https://live.france24.com/hls/live/2037218/F24_EN_HI_HLS/master_2300.m3u8',source:'https://www.france24.com/en/live'},
 {name:'France 24 Arabic',country:'France',language:'Arabic',url:'https://live.france24.com/hls/live/2037222/F24_AR_HI_HLS/master_2300.m3u8',source:'https://www.france24.com/ar/live'},
 {name:'DW English',country:'Germany',language:'English',url:'https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/master.m3u8',alternates:['https://amg01644-amg01644c1-amgplt0343.playout.now3.amagi.tv/ts-eu-w1-n2/playlist/amg01644-amg01644c1-amgplt0343/playlist.m3u8','https://dwamdstream102.akamaized.net/hls/live/2015525-b/dwstream102/master.m3u8'],source:'https://www.dw.com/en/live-tv/s-100825'},
 {name:'DW Español',country:'Germany',language:'Spanish',url:'https://dwamdstream104.akamaized.net/hls/live/2015530/dwstream104/master.m3u8',source:'https://www.dw.com/es/tv-en-vivo/s-100817'},
 {name:'DW Arabic',country:'Germany',language:'Arabic',url:'https://dwamdstream103.akamaized.net/hls/live/2015526/dwstream103/master.m3u8',source:'https://www.dw.com/ar/live-tv/s-100826'},
 {name:'NHK World Japan',country:'Japan',language:'English',url:'https://masterpl.hls.nhkworld.jp/hls/w/live/smarttv.m3u8',source:'https://www3.nhk.or.jp/nhkworld/en/live/'},
 {name:'Al Jazeera English',country:'Qatar',language:'English',url:'https://live-hls-apps-aje-fa.getaj.net/AJE/index.m3u8',source:'https://www.aljazeera.com/live'}
];

// Provide a compilable single-file document for the official Overleaf import form.
export function latexDocument(expression,display=true){
 const original=String(expression??'');
 // Do not add a second document preamble if a complete document was pasted.
 if(/\\documentclass\b/.test(original)&&/\\begin\s*\{document\}/.test(original))return original;
 const math=display?'\\[\n'+original+'\n\\]':'\\('+original+'\\)';
 return '\\documentclass[11pt]{article}\n\\usepackage{amsmath,amssymb}\n\\usepackage[margin=1in]{geometry}\n\\begin{document}\n'+math+'\n\\end{document}\n';
}
