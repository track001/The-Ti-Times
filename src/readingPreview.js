// Keep up to four complete sentences of the already-collected publisher summary.
export function readingPreview(value=''){
 const text=String(value).trim();
 if(!text)return '';
 const protectedText=text.replace(/\b(?:[A-Za-z]\.){2,}/g,m=>m.replace(/\./g,'\uE000')).replace(/\b(?:Mr|Mrs|Ms|Dr|Prof|Inc|Ltd|Corp|vs)\./gi,m=>m.replace(/\./g,'\uE000'));
 const sentences=protectedText.split(/(?<=[.!?])\s+/).map(s=>s.replace(/\uE000/g,'.')).slice(0,4);
 const words=sentences.join(' ').split(/\s+/);
 return words.length>105?words.slice(0,105).join(' ')+'…':words.join(' ');
}
