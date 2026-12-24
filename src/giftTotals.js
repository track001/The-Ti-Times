export function giftTotals(items){
 let paid=0,planned=0,review=0;
 for(const item of items){
  const cents=value=>Number.isFinite(+value)?Math.round(Math.max(0,+value)*100):0;
  const hasPrice=item.price!=null&&String(item.price).trim()!=='';
  if(item.status==='Needs review'&&hasPrice)review+=cents(item.price);
  else if(['Purchased','Delivered','Gifted'].includes(item.status))paid+=cents(item.price);
  else if(item.status==='Want to buy'||item.status==='Needs review')planned+=cents(item.estimate||item.price);
 }
 return {spent:(paid+review)/100,review:review/100,planned:planned/100};
}
