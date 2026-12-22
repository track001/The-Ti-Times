export const keyFor=p=>p.name.trim().toLowerCase()+'|'+String(p.area||'Colorado').trim().toLowerCase()
export const safeColorado=p=>p&&typeof p.name==='string'&&p.name.trim()&&p.region==='CO'
export function rollThree(places,previous=[]){
 const pool=[...new Map(places.filter(safeColorado).map(p=>[keyFor(p),p])).values()]
 for(let i=pool.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[pool[i],pool[j]]=[pool[j],pool[i]]
 }
 const seen=new Set(previous.map(keyFor))
 return pool.sort((a,b)=>Number(seen.has(keyFor(a)))-Number(seen.has(keyFor(b)))).slice(0,3)
}

const cravings=[
 [/korean bbq|hot pot/i,'Dinner with a little fire','You’re on grill duty. I’ll watch the bubbling broth. First sizzling bite goes to you.'],
 [/\bpho\b|vietnamese/i,'Soup weather','Picture a steaming bowl of pho, a squeeze of lime, and a contest to see who can slurp more quietly.'],
 [/noodles.*dumpling/i,'Why choose?','A tangle of noodles for you, a plate of dumplings for me, and a halfway swap so we both get the best bite.'],
 [/dumpling/i,'One more basket','Let’s split some dumplings. You can have the last one if you promise we’re ordering more.'],
 [/pizza/i,'A little char on the crust','Let’s go halves on toppings and eat the first slice while the cheese still stretches all the way back to the pan.'],
 [/bakery/i,'Pastry date','Pick the prettiest pastry in the case. I’ll pick the flakiest. We’ll cut both down the middle.'],
 [/espresso|french/i,'A slow café morning','Coffee, something buttery, and a little extra time to sit across from each other before the day gets busy.'],
 [/coffee/i,'The long way home','An iced vanilla breve latte for me, an Irish cream breve for you, and a walk with our drinks if the weather holds.'],
 [/tea\b|teapothecary/i,'A tiny tea tasting','Let’s each pick a flavor the other would love. One sip apiece before we reveal who ordered what.'],
 [/italian/i,'Pasta night','Let’s find a silky sauce and something crusty to mop up every last bit. Save room for two spoons and one dessert.'],
 [/korean/i,'Pass the banchan','Something hot off the grill, a bowl of rice, and a table full of little sides to try together.'],
 [/japanese/i,'A little of everything','Let’s start with something crisp, follow it with something warm, and order one dish neither of us has ever tried.'],
 [/european/i,'Dress up a little','Let’s wear the outfits we keep saving for a special occasion and give ourselves the whole evening.'],
 [/new american|cafe/i,'A date without a plan','Start with a shared plate. If we both reach for the last bite, we’ve found our next regular order.'],
 [/bowl/i,'The perfect forkful','Let’s build a bite with a little crunch, something savory, and just enough sauce. Best combination wins.'],
 [/chinese/i,'Family style for two','Something spicy, something crispy, and two bowls of rice. Everything goes in the middle.']
]
const sushi=[
 ['A sushi dare','Let’s each pick the piece we’d normally skip. One of us might discover a new favorite tonight.'],
 ['A date at the counter','Imagine a cool slice of fish over warm rice. Let’s eat each piece right away and compare favorites on the drive home.'],
 ['Let the chef pick','No scrolling through menus tonight. Let’s try the omakase and see which bite we’re still talking about tomorrow.'],
 ['One more piece','Let’s go looking for the bite that makes us stop talking, look at each other, and immediately want another.']
]
export function pitch(place,ratings=[],offset=0){
 const favorite=ratings.find(r=>r.favorite_dishes?.trim()&&r.rating>=4)
 if(favorite)return ['Worth another trip',favorite.rating+'/5 with a favorite already picked out. Let’s order '+favorite.favorite_dishes.trim()+' again and split something new alongside it.']
 if(ratings.some(r=>r.rating===5))return ['Five stars last time','One of us gave this place a perfect score. Let’s go back and see if we can make it two.']
 if(/temaki/i.test(place.name))return ['Hand roll race','Let’s go for hand rolls and take the first bite while the seaweed still crackles against the warm rice.']
 if(/poke\b/i.test(place.name))return ['Pick a poke bowl','Let’s try two different combinations and trade a forkful before either of us mixes everything together.']
 if(place.cuisine==='Omakase list'||/sushi|omakase/i.test(place.cuisine))return sushi[offset%sushi.length]
 const match=cravings.find(([pattern])=>pattern.test(place.name+' '+(place.cuisine||'')))
 if(match)return match.slice(1)
 if(place.cuisine&&place.cuisine!=='Restaurant')return [place.cuisine+' night','You pick one dish you already love. I’ll find a '+place.cuisine.toLowerCase()+' dish we’ve never tried. Both go in the middle.']
 return ['The surprise pick','Let’s ask what the kitchen loves most at '+place.name+' and split it. Winner gets added to our favorites.']
}
