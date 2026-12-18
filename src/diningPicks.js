// Curated restaurant menus and offer sources checked 2026-12-18.
// Recurring offers are snapshots, not a live feed. Dated offers expire automatically.
export const DINING_CHECKED = 'December 18, 2026';
export const DINING_REGIONS = ['Colorado Springs', 'Denver Metro'];
export const DINING_CUISINES = ['american', 'french', 'asian'];
export const DINING_LABELS = {american:'American bistro & grill', french:'French bistro', asian:'Asian dining'};

export const DINING_POOL = [
  {
    region:'Colorado Springs', type:'american', name:"MacKenzie's Chop House",
    area:'Downtown', address:'128 S Tejon St, Colorado Springs, CO', price:'Upscale',
    cuisine:'Classic American chophouse', why:'A cozy lounge for steak, small plates, and a relaxed date night.',
    menu:'https://www.mackenzieschophouse.com/menu?menu=macks-lounge---happy-hour',
    dishes:[['Steak & frittes','Bistro steak with garlic fries','$32'],['Beef & brie','Filet tips on crostini','$24'],['Bistro steak salad','Grilled tenderloin and greens','$24']],
    offers:[{title:'Happy hour', timing:'Mon–Thu 4–6 pm · Fri 3–6 pm', detail:'Small plates in the lounge or heated patio.', url:'https://www.mackenzieschophouse.com/'}]
  },
  {
    region:'Colorado Springs', type:'american', name:'The Rabbit Hole',
    area:'Downtown', address:'101 N Tejon St, Colorado Springs, CO', price:'Upscale',
    cuisine:'New American', why:'An intimate underground dining room with playful, hearty dishes.',
    menu:'https://www.rabbitholedinner.com/menu',
    dishes:[['Bison short ribs','Slow-cooked comfort food','$34'],['Wagyu filet','Steakhouse-style main','$48'],['Garlic truffle frites','A side for sharing','$14']],
    offers:[{title:'Dinner service',timing:'Daily 4–10:30 pm',detail:'No happy hour is offered; a full dinner menu is available during service.',url:'https://www.rabbitholedinner.com/faqs'}]
  },
  {
    region:'Colorado Springs', type:'french', name:'Marigold Bistro',
    area:'Cheyenne Mountain', address:'146 E Cheyenne Mountain Blvd, Colorado Springs, CO', price:'Upscale',
    cuisine:'French-inspired bistro', why:'A lovely place for a quiet dinner, a pastry, or an early evening bite.',
    menu:'https://marigoldcoloradosprings.com/colorado-springs-garden-of-the-gods-marigold-cafe-and-bakery-bistro',
    dishes:[['Maine lobster bisque','A rich starter','$10–14'],['Flat iron steak','Red wine demi and mashed potatoes','$42'],['Filet mignon','Try the optional au poivre sauce','$50']],
    offers:[{title:'Bistro happy hour',timing:'Tue–Thu 4–6 pm',detail:'$10 bite plates and specialty drinks, in the bar only.',url:'https://marigoldbistrocos.com/'}]
  },
  {
    region:'Colorado Springs', type:'french', name:'La Baguette French Bistro',
    area:'Northwest Springs', address:'4440 N Chestnut St, Colorado Springs, CO', price:'Casual to upscale',
    cuisine:'Classic French', why:'A little Parisian-style lunch or a leisurely French dinner.',
    menu:'https://labaguettefrenchbistro.com/our-menu/',
    dishes:[['Escargots de Bourgogne','Garlic butter and baguette'],['Croque monsieur','Ham, cheese, and béchamel, daytime'],['Beef bourguignon','Traditional French beef stew']],
    offers:[{title:'Lunch date',timing:'Daily breakfast & lunch',detail:'No current happy hour or discount confirmed. Dinner is offered Tuesday through Saturday.',url:'https://labaguettefrenchbistro.com/'}]
  },
  {
    region:'Colorado Springs',type:'asian',name:'Sushi Aiki',savedName:'Aiki Japanese BBQ',
    area:'Powers',address:'4359 Integrity Center Point, Colorado Springs, CO',price:'Casual',
    cuisine:'Japanese sushi',why:'A casual sushi date with specialty rolls and tempting shareables.',
    menu:'https://aikijapanesebbq.com/business/367746',
    dishes:[['Bronco roll','Shrimp tempura, spicy tuna, and avocado','$13.95'],['Monkey Brain','Crispy stuffed avocado with spicy tuna','$14.95'],['Assorted sushi','Ten pieces of sushi','$23.95']],
    offers:[{title:'Online ordering rewards',timing:'$10 reward per $100 spent',detail:'The online ordering site advertises store rewards; check enrollment and redemption terms.',url:'https://aikijapanesebbq.com/business/367746'}]
  },
  {
    region:'Colorado Springs',type:'asian',name:'Sushi O Sushi',
    area:'Southwest Springs',address:'3643 Star Ranch Rd, Colorado Springs, CO',price:'Casual to midrange',
    cuisine:'Japanese sushi & bento',why:'A cozy Japanese dining room with sushi, rice bowls, and warm dishes.',
    menu:'https://www.sushiosushico.com/menu',
    dishes:[['Tuna tartare','Tuna with chili and ponzu','$16.50'],['Chirashi','Assorted fish over sushi rice','$29'],['Salmon teriyaki bento','With tempura and gyoza','$28.50']],
    offers:[]
  },
  {
    region:'Denver Metro',type:'american',name:'Guard & Grace',
    area:'Downtown Denver',address:'1801 California St, Denver, CO',price:'Premium',
    cuisine:'Contemporary American steakhouse',why:'A polished splurge for wood-fired dishes and a special evening.',
    menu:'https://www.guardandgrace.com/denver-menu',
    dishes:[['Oak-grilled octopus','White beans, chorizo, and sherry vinaigrette'],['Jumbo lump crab cake','With grapefruit and chipotle sauce'],['Kobe sliders','Happy-hour bites with duck-fat fries']],
    offers:[{title:'Happy hour',timing:'Mon–Fri 3–6 pm',detail:'Small plates in the lounge, bar, and patio.',url:'https://www.guardandgrace.com/denver-menu'},
      {title:'Holiday gift-card bonus',timing:'Through Dec 31, 2026',detail:'The restaurant advertises a $20 bonus card per $100 in TAG gift cards. Check the redemption terms.',url:'https://www.guardandgrace.com/denver',start:'2026-12-01',end:'2026-12-31'}]
  },
  {
    region:'Denver Metro',type:'american',name:'The Kitchen American Bistro',
    area:'LoDo',address:'1560 Wazee St, Denver, CO',price:'Midrange to upscale',
    cuisine:'Seasonal American bistro',why:'A lively downtown bistro with shareable plates and a seasonal menu.',
    menu:'https://www.thekitchen.com/denver-menus/',
    dishes:[['Burrata','Focaccia and pepper tapenade','$19.50'],['Pappardelle','Bolognese and parmesan','$24.50'],['Wild salmon','Black rice, bok choy, and mushrooms','$46.50']],
    offers:[{title:'Happy hour',timing:'3–5 pm on open days',detail:'An abbreviated food menu and drink specials. Closed Sundays beginning December 20.',url:'https://www.thekitchen.com/denver-menus/'}]
  },
  {
    region:'Denver Metro',type:'french',name:'Le French · DTC',
    area:'Belleview Station',address:'4901 S Newport St, Denver, CO',price:'Midrange to upscale',
    cuisine:'French-Senegalese bistro',why:'Parisian charm with Senegalese flavors and a lovely afternoon menu.',
    menu:'https://www.lefrenchdenver.com/menu/happy-hour/',
    dishes:[['French onion soup','Gruyère and toasted baguette','$13'],['Les pastels','Savory Senegalese tuna pastries','$14'],['Escargot','Garlic-parsley butter','$17']],
    offers:[{title:'Happy hour',timing:'Tue–Sat 2:30–5 pm',detail:'A separate savory menu and $10 cocktails. The suggested dishes are from the happy-hour menu.',url:'https://www.lefrenchdenver.com/menu/happy-hour/'}]
  },
  {
    region:'Denver Metro',type:'french',name:'Bistro Vendôme',
    area:'Park Hill',address:'2267 Kearney St, Denver, CO',price:'Midrange to upscale',
    cuisine:'Traditional French bistro',why:'A neighborhood French hideaway for a slower evening together.',
    menu:'https://bistrovendome.com/menus/dinner/',
    dishes:[['Steak frites','Classic steak and fries'],['Escargots','French bistro starter'],['Duck confit','Traditional slow-cooked duck']],
    offers:[{title:'Happy hour menu',timing:'Mon–Thu 4–5:30 pm listed',detail:'Socca frites $6 and Chasseur burger $14. The website lists conflicting hours, so call to confirm.',url:'https://bistrovendome.com/menus/happy-hour/'}]
  },
  {
    region:'Denver Metro',type:'asian',name:'Gyu-Kaku Japanese BBQ · Cherry Creek',
    area:'Cherry Creek',address:'100 Steele St #100, Denver, CO',price:'Midrange to premium',
    cuisine:'Japanese yakiniku',why:'An interactive dinner for two, grilling and sharing at the table.',
    menu:'https://www.gyu-kaku.com/cherrycreek/',
    dishes:[['Harami skirt steak','Miso-marinated beef'],['Prime kalbi short rib','Sweet soy marinade'],['A5 wagyu','Limited availability, check current menu']],
    offers:[{title:'Happy hour',timing:'Daily 11 am–6:30 pm',detail:'Weekday lunch menu until 4:30 pm, excluding holidays. Current prices and course menus are on the location page.',url:'https://www.gyu-kaku.com/cherrycreek/'}]
  },
  {
    region:'Denver Metro',type:'asian',name:'Sushi Den',
    area:'South Pearl Street',address:'1487 S Pearl St, Denver, CO',price:'Upscale',
    cuisine:'Japanese sushi & seafood',why:'An elegant sushi night with a rotating selection of fish from Japan.',
    menu:'https://www.sushiden.net/our-menu/',
    dishes:[['Catch of the day','Ask about the current Japanese fish selection'],['Edomae-style nigiri','Chef-prepared sushi'],['Sashimi selection','Choose from the daily fish list']],
    offers:[{title:'Weekday lunch',timing:'Mon–Fri 11:30 am–2 pm',detail:'A quieter daytime option. No current happy-hour discount confirmed; chef’s table bookings are also available.',url:'https://www.sushiden.net/'}]
  }
];
export function diningDate(now=new Date()) {
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver'}).format(now);
}
export function weeklyDiningPicks(now=new Date()) {
  const week=Math.floor((Date.parse(diningDate(now))-Date.parse('2026-12-14'))/604800000);
  return DINING_REGIONS.flatMap(region=>DINING_CUISINES.map(type=>{
    const choices=DINING_POOL.filter(p=>p.region===region&&p.type===type);
    return choices[((week%choices.length)+choices.length)%choices.length];
  }));
}
export function currentDiningOffers(pick, now=new Date()) {
  const date=diningDate(now);
  return pick.offers.filter(offer=>(!offer.start||date>=offer.start)&&(!offer.end||date<=offer.end));
}
