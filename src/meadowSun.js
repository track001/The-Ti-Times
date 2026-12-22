// Local civil date, including UTC offsets that change with daylight saving time.
export function localSun(now,loc,weather){
 const zone=loc.zone
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23',minute:'2-digit'})
 const fields=d=>Object.fromEntries(parts.formatToParts(d).map(({type,value})=>[type,value]))
 const {year,month,day,hour,minute}=fields(now)
 const date=year+'-'+month+'-'+day,minutes=Number(hour)*60+Number(minute)
 const midnight=Date.UTC(+year,month-1,+day)
 // Solar transit and declination from the Sun's apparent ecliptic longitude.
 const rad=Math.PI/180, sin=x=>Math.sin(x*rad), cos=x=>Math.cos(x*rad)
 const days=midnight/86400000-10957-loc.lon/360
 const mean=280.46+.9856474*days,anomaly=357.528+.9856003*days
 const lambda=mean+1.915*sin(anomaly)+.02*sin(2*anomaly),tilt=23.439-.0000004*days
 const dec=Math.asin(sin(tilt)*sin(lambda))/rad
 const ra=Math.atan2(cos(tilt)*sin(lambda),cos(lambda))/rad
 const noon=720-4*(loc.lon+((mean-ra+180)%360-180))
 const wall=m=>{const p=fields(new Date(midnight+Math.round(m)*60000));return Number(p.hour)*60+Number(p.minute)}
 const arc=alt=>4*Math.acos(Math.max(-1,Math.min(1,(sin(alt)-sin(loc.lat)*sin(dec))/(cos(loc.lat)*cos(dec)))))/rad
 const half=arc(-.833),civil=arc(-6)
 const event=(key,fallback)=>{
   const stamp=weather?.daily?.[key]?.find(t=>t?.startsWith(date+'T'))
   return stamp?Number(stamp.slice(11,13))*60+Number(stamp.slice(14,16)):wall(fallback)
 }
 const rise=event('sunrise',noon-half),set=event('sunset',noon+half)
 const dawn=wall(noon-civil),dusk=wall(noon+civil)
 const delta=t=>((minutes-t+2160)%1440)-720
 const daySpan=(set-rise+1440)%1440,elapsed=(minutes-rise+1440)%1440
 const up=half===720||(half>0&&elapsed<daySpan)
 const light=half===720?'day':half===0?'night':delta(dawn)>=0&&civil<720&&delta(rise)<40?'sunrise':delta(set)>=-45&&delta(dusk)<0&&civil<720?'sunset':up?'day':'night'
 const progress=up?elapsed/Math.max(1,daySpan):light==='night'?((minutes-set+1440)%1440)/(1440-daySpan):light==='sunrise'?0:1
 const depth=light==='sunrise'?1-Math.max(0,delta(rise))/40:light==='sunset'?1+Math.min(0,delta(set))/45:0
 const fmt=m=>((Math.floor(m/60)+11)%12+1)+':'+String(m%60).padStart(2,'0')+(m<720?' AM':' PM')
 const times=half===720?'Midnight sun':half===0?'Polar night':[
   civil<720&&'First light '+fmt(dawn),'Sunrise '+fmt(rise),'Sunset '+fmt(set),civil<720&&'Dusk '+fmt(dusk)
 ].filter(Boolean).join(' · ')
 return {date,month:+month,minute:minutes,rise,set,dawn,dusk,light,progress,depth,up,times}
}
