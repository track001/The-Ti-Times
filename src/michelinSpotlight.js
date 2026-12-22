// A curated monthly rotation, based on the 2026 Colorado MICHELIN Guide.
// Dish examples are past inspector highlights, not current-menu promises.
export const MICHELIN_PICKS = [
 {name:'Kizaki',city:'Denver',cuisine:'Edomae sushi · Omakase',stars:1,
  why:'An intimate, chef-led journey through traditional Tokyo-style sushi, from seasoned rice and cured fish to modern small plates.',
  highlights:[['Marbled sesame tofu','A delicate black-and-white sesame preparation.'],['Black-throat sea perch','Rich fish, briefly seared to bring out its flavor.'],['Gizzard shad nigiri','A classic Edomae preparation with a bright vinegar finish.']],
  note:'Approximately 20 courses, chosen by the chef; the seafood and small plates change with the seasons.',
  guide:'https://guide.michelin.com/us/en/colorado/denver_1261491/restaurant/kizaki',website:'https://www.kizakiden.com/'},
 {name:'Beckon',city:'Denver',cuisine:'Seasonal contemporary · Chef’s counter',stars:1,
  why:'A close-up tasting experience centered on produce from its own farm and considered seasonal pairings.',
  highlights:[['Sunflower risotto','Sunflower seeds and grilled oyster mushroom.'],['Duck breast','A savory pairing with parsnip and black truffle.'],['Chocolate dessert','Cocoa nib, pomegranate, and spiced ice cream.']],
  note:'The tasting menus and wine or zero-proof pairings vary with the season.',
  guide:'https://guide.michelin.com/us/en/colorado/denver_1261491/restaurant/beckon',website:'https://www.beckon-denver.com/'},
 {name:'The Wolf’s Tailor',city:'Denver',cuisine:'Contemporary · Creative tasting menu',stars:2,
  why:'An inventive tasting menu informed by local agriculture, heritage grains, fermentation, and low-waste cooking.',
  highlights:[['Berkshire pork dumpling','A fragrant turmeric-and-dill broth inspired by northern Thailand.'],['Colorado bison loin','Fruit, grilled zucchini, and a dried-shrimp caramel.'],['Canapés','Small opening bites that showcase creative whole-ingredient cooking.']],
  note:'A seasonal tasting progression with optional beverage pairings.',
  guide:'https://guide.michelin.com/us/en/colorado/denver_1261491/restaurant/the-wolf-s-tailor',website:'https://www.thewolfstailor.com/'},
 {name:'Frasca Food and Wine',city:'Boulder',cuisine:'Friulian Italian · Tasting menu',stars:1,
  why:'Northeastern Italian cooking with Alpine influences, Colorado ingredients, and a celebrated wine program.',
  highlights:[['Cjalson','Half-moon spinach pasta with a pea-and-potato filling.'],['Grilled swordfish','A Mediterranean-style composition with peppers, eggplant, and artichoke.'],['Anisette ice cream','A refreshing dessert with cherries and rhubarb granita.']],
  note:'Prix fixe and tasting menus evolve with the season; contact Frasca for current options.',
  guide:'https://guide.michelin.com/us/en/colorado/boulder_1261512/restaurant/frasca-food-and-wine',website:'https://www.frascafoodandwine.com/'}
];
export function monthlyMichelinPick(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',year:'numeric',month:'numeric'}).formatToParts(now);
 const year=Number(parts.find(p=>p.type==='year').value),month=Number(parts.find(p=>p.type==='month').value);
 const offset=Math.max(0,(year-2026)*12+month-12);
 return MICHELIN_PICKS[offset%MICHELIN_PICKS.length];
}
