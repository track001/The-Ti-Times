import {AIRLINES} from './travelDeskData.js';
// Fare choices are suggested references, never inferred confirmed entitlements.
export const FARE_TYPES=['Not confirmed','Basic / Light','Economy / Main','Premium Economy','Business / First','Other'];
export function normalizeTicket(value){
 const v=value&&typeof value==='object'?value:{};
 return {fare:FARE_TYPES.includes(v.fare)?v.fare:'Not confirmed',bags:typeof v.bags==='string'?v.bags.slice(0,240):'',requirements:typeof v.requirements==='string'?v.requirements.slice(0,240):'',confirmed:v.confirmed===true&&!!String(v.bags||'').trim()};
}
export function suggestedTicket(f, fare='Not confirmed'){
 const code=String(f?.number||'').slice(0,2).toUpperCase(),a=AIRLINES.find(x=>x.code===code);
 const basic=fare==='Basic / Light';
 let bags='',requirements='';
 switch(code){
 case 'DL':bags='1 carry-on + 1 personal item; confirm checked bags on receipt.';requirements='Standard checked bag usually 23 kg / 50 lb, 157 cm total. Confirm international/through-ticket allowance.';break;
 case 'AF':bags=basic?'Personal item; cabin bag and checked bag depend on fare.':'Small bag; 0–1 cabin bag (combined 12 kg); check receipt for checked bags.';requirements='Codeshare: verify actual operating carrier and the allowance on your e-ticket.';break;
 case 'AZ':bags=basic?'Confirm whether Basic (accessory only) or Light (8 kg cabin bag + accessory).':'Cabin bag up to 8 kg + accessory; checked bags depend on fare.';requirements='Cabin dimensions 55 × 40 × 23 cm; confirm operating airline.';break;
 case 'XZ':bags='1 small underseat bag (40 × 30 × 20 cm); overhead/checked bags only if included or purchased.';requirements='Overhead option 10 kg, 55 × 40 × 20 cm; verify each separate ticket.';break;
 case 'UA':bags=basic?'Personal item; carry-on and checked allowance depend on route.':'Check route-specific cabin and checked bag allowance on receipt.';requirements='Basic Economy and connecting partner restrictions may differ.';break;
 case 'SQ':bags='1 cabin bag up to 7 kg; checked weight or pieces depend on route and fare.';requirements='Non-US economy Lite/Value 25 kg, Standard/Flexi 30 kg when applicable; US routes use piece rules.';break;
 default:bags='Confirm personal item, carry-on, and checked-bag allowance on the ticket.';requirements='Check operating carrier and terminal/connection requirements.';
 }
 return {bags,requirements,source:a?.bag||a?.site||'',airline:a?.name||f?.airline||code};
}
