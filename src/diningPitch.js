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
 [/korean bbq|hot pot/i,'The smell of garlic and sesame oil as thin slices of beef curl and brown at the edges.'],
 [/\bpho\b|vietnamese/i,'Steaming pho with fresh herbs, soft rice noodles, and a squeeze of lime.'],
 [/shanxi/i,'Thick, chewy noodles with chili oil clinging to the folds and a splash of black vinegar.'],
 [/noodles.*dumpling/i,'Long, springy noodles and soft dumplings with little pockets of broth inside.'],
 [/dumpling/i,'Pan-fried dumplings, golden and crisp underneath, with ginger and scallions in the filling.'],
 [/pizza/i,'A thin slice with little charred bubbles along the crust and mozzarella that stretches when it’s still hot.'],
 [/bakery/i,'A warm croissant with flaky, golden layers and a soft center.'],
 [/espresso/i,'The smell of fresh espresso and the crackle of a baguette with a little salted butter.'],
 [/coffee/i,'Cold espresso and vanilla, with ribbons of cream settling between the ice cubes.'],
 [/brewcha|matcha/i,'Deep green matcha swirling into cold milk, a little grassy and just barely sweet.'],
 [/tea\b|teapothecary/i,'Loose-leaf tea with fragrant steam rising from the cup.'],
 [/italian/i,'Pasta with a little bite to it, ribbons of tomato sauce, and finely grated cheese melting on top.'],
 [/korean/i,'Steaming rice with a spoonful of spicy stew and a cold, crunchy bite of kimchi.'],
 [/japanese/i,'The contrast of a delicate, crisp tempura coating and the tender shrimp underneath.'],
 [/french|vendôme/i,'A seared steak with peppery pan juices soaking into the fries underneath.'],
 [/european/i,'A deep brown pan sauce pooling around a spoonful of buttery mashed potatoes.'],
 [/modern market/i,'Roasted vegetables with caramelized edges, crisp greens, and a tangy dressing.'],
 [/bowl/i,'Warm rice under crunchy vegetables, with a little heat from the sauce in each bite.'],
 [/chinese/i,'Ginger and garlic hitting a hot wok, with just a little smoky flavor on the vegetables.'],
 [/new american|cafe/i,'Toasted bread with crisp edges and a soft center that soaks up a runny egg yolk.']
]
const sushi=[
 ['Nigiri','A cool slice of fish over warm, lightly vinegared rice.'],
 ['Salmon','Soft, buttery salmon with a little soy sauce and the sharp heat of wasabi.'],
 ['Sashimi','Chilled slices of fish with a squeeze of citrus and a little salt.']
]
export function pitch(place,ratings=[],offset=0){
 const description=place.food_note?.trim()||place.visit?.food_note?.trim()
 if(description)return ['',description]
 const favorite=ratings.find(r=>r.favorite_dishes?.trim()&&r.rating>=4)
 if(favorite)return ['Favorite from last time',favorite.favorite_dishes.trim()]
 if(/temaki/i.test(place.name))return ['Hand rolls','Crisp nori that still crackles around the warm rice before it starts to soften.']
 if(/poke\b/i.test(place.name))return ['Poke','Cool cubes of fish over rice, with toasted sesame and thin slices of green onion.']
 if(place.cuisine==='Omakase list'||/sushi|omakase/i.test(place.cuisine))return sushi[offset%sushi.length]
 const match=cravings.find(([pattern])=>pattern.test(place.name+' '+(place.cuisine||'')))
 return ['',match?.[1]||'']
}
