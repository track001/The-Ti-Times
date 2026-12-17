// Display-only editorial punctuation. Preserve original source records, identifiers, URLs, and user notes.
export function displayTitle(value){
 return typeof value==='string'?value.replace(/[ \t]*\u2014[ \t]*/g,' · '):value;
}
export function displayProse(value){
 return typeof value==='string'?value.replace(/[ \t]*\u2014[ \t]*/g,', '):value;
}
