export const COLORS={'MRT-C':'#a3c7d5','Open Library':'#d5be91',Pets:'#e5b99e',Toolbelt:'#e0b693','Church':'#e6c59d','Feed':'#e6b0bc','Current Events':'#f2ad84','DoD · Space & Cyber':'#e0ad80','Cyber & Tech':'#a5c9df','AI & Emerging Technology':'#b8b5e7','Space & Aviation':'#8fb9dc','Climbing':'#a5c6a0','Entertainment':'#e399ce','Streaming':'#ae9aee','Whiteboard':'#a1df94','Piano':'#87cafa','Art Gallery':'#d7bd90','Finance':'#b7cc9a','Restaurants of the Week':'#ed937d','Ti’s Café':'#c38e71','Learning':'#b8b5e7','Daily Games':'#72ddc9','Wellbeing':'#cba4dc','Career':'#e7b8a3','Systems Engineering':'#a3c7d5','Technical Overview':'#9ed0b2','Weather':'#88d8f9','Flight Tracker':'#afb7ff'};
export const TOPIC_GROUPS=[
 ['News & research',['Current Events','Cyber & Tech','AI & Emerging Technology','DoD · Space & Cyber','Space & Aviation','Finance']],
 ['Interests & daily life',['Climbing','Art Gallery','Restaurants of the Week','Ti’s Café','Entertainment','Daily Games','Streaming','Wellbeing','Church']],
 ['Learning & work',['Learning','Systems Engineering','Career','Whiteboard','Piano']],
 ['Tools & project',['Weather','Flight Tracker','Technical Overview']]
];
export function primaryTopics(width,sunday=false){
 const normal=width>=1150?['Feed','Cyber & Tech','Climbing','Career','Learning','Wellbeing','Flight Tracker']:width>=880?['Feed','Career','Learning','Wellbeing','Flight Tracker']:width>=580?['Feed','Career','Learning','Wellbeing']:['Feed','Career','Wellbeing'];
 // Keep the same number of primary buttons to protect touch widths.
 return sunday?['Feed','Church',...normal.slice(1).filter(name=>name!=='Career')]:normal;
}
export function groupedRemaining(primary,signedIn=false,pets=false,openLibrary=false,mrt=false){return TOPIC_GROUPS.map(([label,names])=>[label,(signedIn&&label==='Tools & project'?[...names,'Toolbelt']:signedIn&&pets&&label==='Interests & daily life'?[...names,'Pets']:signedIn&&label==='Learning & work'?[...names,...(openLibrary?['Open Library']:[]),...(mrt?['MRT-C']:[])]:names).filter(n=>!primary.includes(n))]).filter(([,names])=>names.length)}

export const SHORT_LABELS={'Flight Tracker':'Flights','Current Events':'News & Trends','Space & Aviation':'Aviation','Cyber & Tech':'Cyber & Tech','Art Gallery':'Gallery','AI & Emerging Technology':'AI & Tech','DoD · Space & Cyber':'DoD Cyber','Restaurants of the Week':'Cooking & Dining','Systems Engineering':'Systems Eng.','Technical Overview':'Tech Overview'};

export function prioritizeChurch(routes,sunday,limit=7){
 const existing=[...new Set(routes)];
 if(!sunday)return existing.slice(0,limit);
 return ['Feed','Church',...existing.filter(name=>name!=='Feed'&&name!=='Church')].slice(0,Math.max(2,limit));
}
