// Keep the existing section column compatible with older reports and private replies.
const marker=' · Section: '
const deviceSuffix=/ · (mobile|desktop)$/i
export function formatFeedbackContext(page,section,device){
 const clean=(s,max)=>String(s||'').replace(/[\r\n\t]+/g,' ').replaceAll(marker,' ').trim().slice(0,max)
 const current=clean(page,90)||'Unknown page'
 const specific=clean(section,60)
 return current+(specific?marker+specific:'')+' · '+(device==='mobile'?'mobile':'desktop')
}
export function parseFeedbackContext(value){
 const raw=String(value||'').trim()
 const device=raw.match(deviceSuffix)?.[1]?.toLowerCase()||''
 const context=raw.replace(deviceSuffix,'')
 const split=context.indexOf(marker)
 return {page:(split<0?context:context.slice(0,split))||'Not recorded',section:split<0?'':context.slice(split+marker.length),device}
}
export function suggestedSection(document,page){
 const selected=[...document.querySelectorAll('main[data-topic] nav[aria-label] button[aria-pressed="true"],main[data-topic] nav[aria-label] [aria-selected="true"],main[data-topic] nav[aria-label] [aria-current="page"]')]
 const choices=[...new Set(selected.filter(el=>{
  const nav=el.closest('nav')
  return nav&&!['Newspaper sections','Admin/Dev'].includes(nav.getAttribute('aria-label'))&&!nav.classList.contains('compact-navigation')&&el.getClientRects().length
 }).map(el=>(el.getAttribute('aria-label')||el.innerText||'').trim()).filter(label=>label&&label!==page&&label.length<=60))]
 return choices.length===1?choices[0]:''
}
