// Use coordinates when provided. The existing hand-entered lists only store city names.
const cities=new Set(('Denver|Littleton|Lone Tree|Highlands Ranch|Centennial|Englewood|Greenwood Village|Aurora|Lakewood|Arvada|Boulder|Castle Rock|Castle Pines|Monument|Palmer Lake|Larkspur|Parker|Franktown|Golden|Wheat Ridge|Broomfield|Fort Collins|Loveland|Longmont|Thornton|Westminster|Northglenn|Brighton|Commerce City|Morrison|Evergreen|Idaho Springs|Louisville|Lafayette|Erie|Superior|Greeley|Windsor|Woodland Park|Black Forest|Elizabeth|Kiowa|Sedalia|Roxborough Park|Cherry Hills Village|Sheridan|Glendale|Edgewater|Federal Heights|Dillon|Frisco|Vail|Breckenridge|Silverthorne|Keystone|Winter Park|Steamboat Springs|Avon|Aspen|Glenwood Springs|Grand Junction|Estes Park|Nederland|Black Hawk|Central City|Golden Gate|Leadville|Buena Vista|Fairplay|Bailey|Conifer|Pine|Divide|Johnstown|Berthoud|Fort Morgan|Sterling').toLowerCase().split('|'))
function coloradoPlace(p){
 if(!p?.name?.trim())return null
 const address=(p.address||'').trim()
 const match=address.match(/(?:^|,\s*)([^,]+),\s*(?:CO|Colorado)(?:\s+\d{5}(?:-\d{4})?)?(?:,\s*(?:USA|United States))?$/i)
 if(address&&!match)return null
 if(!match&&!/^(CO|Colorado)$/i.test(p.region||''))return null
 const area=(match?.[1]||p.area||'').replace(/,\s*(?:CO|Colorado)$/i,'').trim()
 if(!area||/colorado springs/i.test(area)||/,\s*[a-z]{2}$/i.test(area))return null
 return {...p,area,region:'CO'}
}
export function northPlace(p,locations={}){
 const place=coloradoPlace(p)
 if(!place)return null
 const area=place.area.toLowerCase(),lat=p.lat??p.latitude??locations[area]
 return Number.isFinite(lat)?lat>38.8339&&lat<41.01?place:null:cities.has(area)?place:null
}
const allPlaces=(lists,visits,saved)=>[...lists.flatMap(l=>l.places||[]),...visits.map(v=>({name:v.name,address:v.address,cuisine:'Omakase list'})),...Object.values(saved||{})]
export function missingTowns(lists,visits,saved){
 const names=new Set()
 for(const p of allPlaces(lists,visits,saved)){
   const town=coloradoPlace(p)?.area.toLowerCase()
   if(town&&!cities.has(town)&&p.lat==null&&p.latitude==null)names.add(town)
 }
 return [...names]
}
// Resolve only city names. Never send restaurant addresses or saved notes.
export async function townLatitude(name,signal){
 const search=new URLSearchParams({name,countryCode:'US',count:'50',language:'en'})
 const res=await fetch('https://geocoding-api.open-meteo.com/v1/search?'+search,{signal})
 if(!res.ok)return null
 const rows=(await res.json()).results||[]
 return rows.find(r=>r.admin1==='Colorado'&&r.name.toLowerCase()===name)?.latitude??null
}
export function northPicks(lists,visits,saved,locations){
 const pool=allPlaces(lists,visits,saved)
 const unique=new Map()
 for(const p of pool){
  const place=northPlace(p,locations)
  if(!place)continue
  const key=(place.name.trim()+'|'+place.area).toLowerCase()
  if(!unique.has(key))unique.set(key,place)
 }
 return [...unique.values()]
}
