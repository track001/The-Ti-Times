// Six weekly pairings of publicly published recipes, reviewed for straightforward prep.
const pairs=[
 [
  {title:'Japanese teriyaki chicken',source:'RecipeTin Japan',url:'https://japan.recipetineats.com/teriyaki-chicken/',cuisine:'Japanese',time:'15 min + rice',serves:'2',description:'Glossy, savory-sweet chicken thighs with crisp shredded vegetables. A simple skillet dinner for two.',ingredients:['Chicken thighs','Soy sauce','Mirin','Cooking sake','Sugar','Cabbage'],serveWith:'Steamed rice or the recipe’s shredded vegetable salad.'},
  {title:'One-pot creamy mushroom pasta',source:'Budget Bytes',url:'https://www.budgetbytes.com/one-pot-creamy-mushroom-pasta/',cuisine:'Comfort food',time:'30 min',serves:'4',description:'Rich, garlicky mushroom pasta that cooks in the same pot as its sauce. Minimal washing up.',ingredients:['Mushrooms','Pasta','Garlic','Butter','Vegetable broth','Heavy cream'],serveWith:'A simple salad or garlic bread.'}
 ],
 [
  {title:'Kimchi fried rice (kimchi bokkeumbap)',source:'Korean Bapsang',url:'https://www.koreanbapsang.com/kimchi-fried-rice-kimchi-bokkeum-bap/',cuisine:'Korean',time:'25 min with cooked rice',serves:'2',description:'A spicy, savory way to turn leftover rice and kimchi into a quick skillet meal.',ingredients:['Cooked rice','Kimchi','Scallions','Gochujang','Soy sauce','Sesame oil'],serveWith:'An egg or your favorite protein.'},
  {title:'Lemon artichoke chicken and rice',source:'Budget Bytes',url:'https://www.budgetbytes.com/one-pot-lemon-artichoke-chicken-and-rice/',cuisine:'Mediterranean-inspired',time:'30 min',serves:'4',description:'Bright lemon and artichoke give a chicken-and-rice skillet a fresh flavor.',ingredients:['Chicken breast','Lemon','Rice','Artichoke hearts','Garlic','Chicken broth'],serveWith:'A crisp cucumber or green salad.'}
 ],
 [
  {title:'Korean braised tofu (dubu jorim)',source:'Korean Bapsang',url:'https://www.koreanbapsang.com/dubu-jorim-korean-braised-tofu/',cuisine:'Korean',time:'25 min + rice',serves:'4 (side)',description:'Golden tofu in a soy, garlic and sesame sauce. Make it a low-effort meal with rice and another side.',ingredients:['Firm tofu','Soy sauce','Sesame oil','Gochugaru','Garlic','Scallions'],serveWith:'Rice, cucumber and kimchi.'},
  {title:'One-pot creamy pesto chicken pasta',source:'Budget Bytes',url:'https://www.budgetbytes.com/one-pot-creamy-pesto-chicken-pasta/',cuisine:'Italian-inspired',time:'25 min',serves:'4',description:'Basil pesto, chicken and a creamy sauce come together with penne in one pot.',ingredients:['Chicken breast','Penne','Pesto','Cream cheese','Garlic','Parmesan'],serveWith:'Cherry tomatoes or a side of roasted greens.'}
 ],
 [
  {title:'Easy oyakodon (chicken and egg rice bowl)',source:'Just One Cookbook',url:'https://www.justonecookbook.com/10-minute-meal-oyakodon/',cuisine:'Japanese',time:'15 min with cooked rice',serves:'1',description:'A comforting bowl of chicken, onion and egg served over rice. Great on a busy evening; the source has a single-serving recipe.',ingredients:['Chicken thigh','Eggs','Onion','Scallions','Cooked rice','Soy-based seasoning'],serveWith:'Miso soup or quick cucumber salad.'},
  {title:'Coconut vegetable curry',source:'Budget Bytes',url:'https://www.budgetbytes.com/coconut-vegetable-curry/',cuisine:'Curry',time:'30 min + rice',serves:'4–6',description:'A warming coconut-based vegetable and chickpea curry made with pantry-friendly curry powder.',ingredients:['Chickpeas','Coconut milk','Mixed vegetables','Curry powder','Garlic','Ginger'],serveWith:'Rice or warm flatbread.'}
 ],
 [
  {title:'Bulgogi deopbap (beef rice bowl)',source:'Korean Bapsang',url:'https://www.koreanbapsang.com/bulgogi-deopbap-bulgogi-rice-bowl/',cuisine:'Korean',time:'About 30 min + rice',serves:'4',description:'Thinly sliced beef, sweet-savory sauce, carrots and mushrooms over rice.',ingredients:['Thin-sliced beef','Rice','Mushrooms','Carrots','Soy sauce','Sesame oil'],serveWith:'Kimchi or fresh greens.'},
  {title:'Creamy garlic shrimp and potato foil packets',source:'RecipeTin Eats',url:'https://www.recipetineats.com/creamy-shrimp-cheesy-potato-foil-packet-recipe/',cuisine:'Comfort food',time:'20 min',serves:'4',description:'Creamy garlic shrimp with cheesy potatoes and asparagus, cooked in individual foil packets.',ingredients:['Shrimp','Potatoes','Asparagus','Heavy cream','Garlic','Mozzarella'],serveWith:'A simple salad.'}
 ],
 [
  {title:'Japanese mushroom and tuna pasta',source:'Just One Cookbook',url:'https://www.justonecookbook.com/japanese-style-mushroom-tuna-pasta/',cuisine:'Japanese wafu',time:'30 min',serves:'2',description:'A buttery, umami-rich spaghetti with assorted mushrooms, tuna and Japanese seasonings.',ingredients:['Spaghetti','Shiitake or other mushrooms','Canned tuna','Butter','Mentsuyu or soy sauce','Nori'],serveWith:'Miso soup or a green salad.'},
  {title:'Miso salmon',source:'Just One Cookbook',url:'https://www.justonecookbook.com/miso-salmon/',cuisine:'Japanese',time:'20 min active + 1 hr marinade',serves:'2',description:'Broiled salmon in a sweet-savory miso marinade. Quick active work, but plan ahead for the marinating time.',ingredients:['Salmon','Miso','Sake','Mirin','Soy sauce'],serveWith:'Ginger rice and vegetables.'}
 ]
];
export const RECIPE_PAIRS=pairs;
const WEEK_MS=7*86400000;
const anchor=Date.parse('2026-12-14T00:00:00Z'); // Monday of the first published edition
export function weeklyRecipes(localDay){
 const day=Date.parse(localDay+'T00:00:00Z');
 const index=Number.isFinite(day)?Math.floor((day-anchor)/WEEK_MS):0;
 const start=new Date(anchor+index*WEEK_MS),end=new Date(start.getTime()+6*86400000);
 const format=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
 return {label:format(start)+' – '+format(end),weekStart:start.toISOString().slice(0,10),recipes:pairs[((index%pairs.length)+pairs.length)%pairs.length]};
}
export function recipeBookmark(recipe,now=new Date()){
 return {title:recipe.title,url:recipe.url,source:recipe.source,category:'Recipes',priority:'learning',kind:'article',manual:true,recipe:true,savedAt:now.toISOString(),
  summary:recipe.time+' · Serves '+recipe.serves+'. '+recipe.description+' Key ingredients: '+recipe.ingredients.join(', ')+'. Serve with: '+recipe.serveWith+' Open the source for exact amounts and full directions.'};
}
