// Reviewed public-source context. Event dates are separate from publication dates.
export const chipContextAsOf='December 28, 2026';
export function isChipThread(story){
 const t=String(story?.title||'');
 return /\bmegaspeed\b/i.test(t)||(/\b(?:nvidia|jensen huang|alice huang|ai.chips?|chip exports?|export controls?|semiconductors?)\b/i.test(t)&&/\b(?:china|congress|export controls?|export curbs?|smuggl\w*|diversion|hearing\w*|espionage|spy|spying|overwatch|chip security|331)\b/i.test(t));
}
export const chipContext={
 connection:'Congress investigated suspected diversion of advanced Nvidia chips to China despite U.S. export restrictions. Nvidia CEO Jensen Huang acknowledged a relationship with Alice Huang, a former executive of Megaspeed, a Singapore-based cloud computing company and Nvidia customer. Intelligence suspicions and the chip diversion inquiry raised security and corporate oversight concerns. Lawmakers questioned Nvidia and the Commerce Department, then advanced stronger controls with bipartisan support.',
 distinction:'U.S. officials suspect Alice Huang of intelligence links; Beijing denies this. Espionage and knowing participation in smuggling by Jensen Huang have not been established by the cited reporting. Singapore’s December 28 charges followed the congressional vote, rather than causing it.',
 impacts:[
 ['National security','Chip tracking and stronger enforcement aim to limit diversion of advanced computing technology to restricted destinations.'],
 ['Nvidia and customers','More verification, restrictions, and compliance costs could constrain sales to China and complicate global supply chains.'],
 ['Trade and competition','Allied equipment suppliers may face tighter rules, while China could retaliate or accelerate domestic alternatives.']
 ],
 milestones:[
 {date:'Oct 7, 2022',anchor:'2022-10-07',title:'The original restrictions',body:'The U.S. began restricting advanced computing and chipmaking technology bound for China, citing military and national security concerns.',source:'U.S. Commerce (BIS)',url:'https://www.bis.gov/press-release/commerce-implements-new-export-controls-advanced-computing-semiconductor-manufacturing-items-peoples'},
 {date:'Jan–May 2024',anchor:'2024-05-31',title:'Alleged unlawful transfers',body:'Singapore prosecutors allege transactions involving Megaspeed and Nvidia-equipped servers occurred during this period. The U.S. has investigated Megaspeed since 2024.',source:'Reuters · Dec 28, 2026',url:'https://www.reuters.com/world/asia-pacific/singapore-prosecutors-say-they-have-informed-megaspeed-intent-press-charges-2026-12-28/'},
 {date:'Oct 2025',anchor:'2025-10-31',title:'Nvidia stops further sales to Megaspeed',body:'Nvidia’s lawyer later told lawmakers that a customer-facility inspection could not be completed and sales were blocked. The issue predated the 2026 scandal.',source:'Reuters · Dec 17, 2026',url:'https://www.investing.com/news/stock-market-news/how-nvidia-ceo-jensen-huang-got-entangled-in-china-chip-and-spy-scandal-5093314'},
 {date:'Oct–Nov 2026',anchor:'2026-11-12',title:'Counterintelligence concerns become public',body:'Reports of U.S. intelligence suspicions about Alice Huang, a former Megaspeed executive, and her relationship with Jensen Huang triggered scrutiny. He resigned on November 12.',source:'Reuters · Nov 14, 2026',url:'https://www.reuters.com/world/china/ex-nvidia-ceo-misled-top-lawyer-affair-with-chinese-businesswoman-sources-say-2026-11-14/'},
 {date:'Nov 23, 2026',anchor:'2026-11-23',title:'Huang returns as CEO',body:'Nvidia’s board reinstated him after its review and government input. The company’s decision did not end congressional scrutiny.',source:'Nvidia investor relations',url:'https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Board-Reinstates-Jensen-Huang-as-President-CEO-and-Board-Director/'},
 {date:'Dec 10, 2026',anchor:'2026-12-10',title:'Huang addresses Congress',body:'In his opening statement to the House Intelligence Committee, Huang acknowledged the affair and security lapses, and outlined changes to Nvidia’s compliance and security organization.',source:'Huang’s opening statement',url:'https://www.courthousenews.com/wp-content/uploads/2026/12/jensen-huang-house-intel-cmte-opening-statement.pdf'},
 {date:'Dec 17, 2026',anchor:'2026-12-17',title:'Congress presses Commerce',body:'Senators from both parties questioned Secretary Howard Lutnick over chip diversion and enforcement. The inquiry sharpened the policy debate over restricting exports.',source:'Reuters · Dec 17',url:'https://www.reuters.com/legal/government/senators-press-commerce-secretary-over-nvidia-chip-smuggling-2026-12-17/'},
 {date:'Dec 20–21, 2026',anchor:'2026-12-21',title:'Congress passes S. 6088',body:'Following Senate unanimous consent, the House approved the Export Controls Modernization Act by 331–0. AP connects the vote to concerns raised by the Nvidia hearings.',source:'Congressional Record · Dec 21',url:'https://www.govinfo.gov/content/pkg/CREC-2026-12-21/pdf/CREC-2026-12-21.pdf#page=132',also:{label:'AP · legislative context',url:'https://apnews.com/article/c9e2cf6aa5d50855eb8328f43faa74f7'}},
 {date:'Dec 27, 2026',anchor:'2026-12-27',title:'Trump declines to sign',body:'The President said he would allow the bill to take effect without signing it. AP reports the law is expected on January 1, 2027.',source:'Associated Press · Dec 27',url:'https://www.wflx.com/2026/12/27/trump-says-he-wont-sign-chips-export-control-bill-it-can-become-law-without-him/'},
 {date:'Dec 28, 2026',anchor:'2026-12-28',title:'Megaspeed formally charged',body:'Singapore filed criminal charges concerning alleged transfers involving more than $160 million in Nvidia-equipped servers. These are allegations, not convictions, and this filing came after the vote.',source:'Reuters · Dec 28',url:'https://www.reuters.com/world/asia-pacific/singapore-prosecutors-say-they-have-informed-megaspeed-intent-press-charges-2026-12-28/'}
 ],
 next:'Jan 1, 2027: expected date the legislation becomes law, according to AP. Follow implementation rules, company disclosures, and court proceedings separately.',
 nextSource:'https://apnews.com/article/46ae492ad0c609810f270a41f8b913cd'
};
export function elapsedLabel(value,now=Date.now()){
 const date=new Date(value),current=new Date(now);
 if(!Number.isFinite(date.getTime())||!Number.isFinite(current.getTime()))return '';
 const day=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
 const n=Math.round((day(current)-day(date))/86400000);
 if(n<0)return 'Upcoming';if(n===0)return 'Today';if(n===1)return 'Yesterday';
 if(n<31)return n+' days ago';if(n<365){const m=Math.max(1,Math.floor(n/30));return m+' '+(m===1?'month':'months')+' ago'}
 const y=Math.floor(n/365);return y+' '+(y===1?'year':'years')+' ago';
}
