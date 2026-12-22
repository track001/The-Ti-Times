export function militaryText(value=''){return String(value).replace(/\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*([ap])\.?m\.?\b\.?/gi,(_,h,m,a)=>String(Number(h)%12+(a.toLowerCase()==='p'?12:0)).padStart(2,'0')+':'+(m||'00'))}
export function civilianText(value=''){return String(value).replace(/\b([01]\d|2[0-3]):([0-5]\d)\b(?!\s*[ap]\.?m)/gi,(_,h,m)=>(Number(h)%12||12)+':'+m+(Number(h)>=12?' PM':' AM'))}
export function installMilitaryClockHints(){
 const selectors='time,.wx-panel,.wx-climbing,.desk-calendar,.edition-run-status,.audit-log,.shared-comp-multiline,.ft-card,[class*="sky-watch"],[class*="spotter"],[class*="current-event"]';
 const hint=e=>{const el=e.target instanceof Element?e.target:null;if(!el||!el.closest(selectors)||el.closest('input,select,textarea,option,[contenteditable],a'))return;let target=el;for(let i=0;i<3&&target;i++,target=target.parentElement){const raw=[...target.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent).join(' ').trim();const converted=civilianText(raw);if(converted!==raw){if(!target.title||target.dataset.clockHint==='true'){target.title=converted;target.dataset.clockHint='true'}return}}};
 document.addEventListener('pointerover',hint,true);document.addEventListener('focusin',hint,true);
}
