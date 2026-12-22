export function safeLink(value){
  try{
    const u=new URL(value)
    return u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=2048?u.href:''
  }catch{return ''}
}
export function suggestName(value){
  const link=safeLink(value)
  if(!link)return ''
  const u=new URL(link)
  try{
    const place=u.pathname.match(/\/maps\/place\/([^/]+)/i)
    if(place)return decodeURIComponent(place[1].replace(/\+/g,' ')).split(',')[0].slice(0,100)
    if(/(^|\.)(google\.com|goo\.gl|maps\.app|apple\.com|bit\.ly)$/.test(u.hostname))return ''
    return u.hostname.replace(/^www\./,'').split('.')[0].replace(/bbq$/i,' BBQ').replace(/[-_ ]+/g,' ').replace(/\b[a-z]/g,c=>c.toUpperCase()).trim()
  }catch{return ''}
}
export function placeMap(p){
  return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.name+', '+(p.address||p.area+', CO'))
}
export function addPlace(row,data){
  const website=safeLink(data.link),name=data.name.trim(),area=row.list_key==='local'?'Colorado Springs':'Denver'
  if(!website||!name||/[|\r\n]/.test(name))throw Error('Confirm a restaurant name and an https:// link.')
  const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
  if(row.places.some(p=>normalize(p.name)===normalize(name)&&p.area===area))throw Error('That restaurant is already on this list.')
  const street=data.street.trim()
  if(/[|\r\n]/.test(street+data.hours))throw Error('Remove the vertical bar from the address or hours.')
  return [{name,area,region:'CO',website,address:street?street+', '+area+', CO':'',hours:data.hours.trim()},...row.places]
}
