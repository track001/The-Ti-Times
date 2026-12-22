export const COLORS={'Church':'#e6c59d','Feed':'#e6b0bc','Current Events':'#f2ad84','DoD · Space & Cyber':'#e0ad80','Cyber & Tech':'#a5c9df','AI & Emerging Technology':'#b8b5e7','Space & Aviation':'#8fb9dc','Climbing':'#a5c6a0','Entertainment':'#edb0cc','Streaming':'#edb0cc','Whiteboard':'#e9a8b8','Piano':'#e9a8b8','Art Gallery':'#d7bd90','Finance':'#b7cc9a','Restaurants of the Week':'#e7b8b6','Learning':'#b8b5e7','Daily Games':'#edb0cc','Wellbeing':'#dbc1d4','Career':'#e7b8a3','Systems Engineering':'#a3c7d5','Technical Overview':'#a3c7d5','Weather':'#a8c6e0','Flight Tracker':'#e9a8b8'};
export const TOPIC_GROUPS=[
 ['News & research',['Current Events','Cyber & Tech','AI & Emerging Technology','DoD · Space & Cyber','Space & Aviation','Finance']],
 ['Interests & daily life',['Climbing','Art Gallery','Restaurants of the Week','Entertainment','Daily Games','Streaming','Wellbeing','Church']],
 ['Learning & work',['Learning','Systems Engineering','Career','Whiteboard','Piano']],
 ['Tools & project',['Weather','Flight Tracker','Technical Overview']]
];
export function primaryTopics(width,sunday=false){
 const normal=width>=1150?['Feed','Cyber & Tech','Climbing','Career','Learning','Wellbeing','Flight Tracker']:width>=880?['Feed','Career','Learning','Wellbeing','Flight Tracker']:width>=580?['Feed','Career','Learning','Wellbeing']:['Feed','Career','Wellbeing'];
 // Keep the same number of primary buttons to protect touch widths.
 return sunday?['Feed','Church',...normal.slice(1).filter(name=>name!=='Career')]:normal;
}
export function groupedRemaining(primary){return TOPIC_GROUPS.map(([label,names])=>[label,names.filter(n=>!primary.includes(n))]).filter(([,names])=>names.length)}

export const SHORT_LABELS={'Flight Tracker':'Flights','Current Events':'News','Space & Aviation':'Aviation','Cyber & Tech':'Cyber & Tech','Art Gallery':'Gallery','AI & Emerging Technology':'AI & Tech','DoD · Space & Cyber':'DoD Cyber','Restaurants of the Week':'Cooking & Dining','Systems Engineering':'Systems Eng.','Technical Overview':'Tech Overview'};
