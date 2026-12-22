export const combined = 'Outdoor & comps'
export const highlights = 'Competition highlights'
const routes = 'Routesetting', culture = 'Culture & media'
const competition = /\b(?:competitions?|comps?|championships?|world cups?|climbing cup|cup series|national circuit|nationals|regionals|divisionals?|qualifiers?|semi[- ]?finals?|finals?|olympics?|olympiad|ifsc|world climbing series|bouldering league|youth series|boulder bash|citizens['’]? (?:open|round)|climbing open|redpoint series|climbing invitational|bouldering invitational|boulder league|citizens comp|climbing series|climbing classic|bouldering bash|rock rodeo)\b/i
const setting = /routesett|route setting|setting team|hold shaping|climbing holds|climbing macros|climbing volumes|flathold|secret holds|kilter grips|crux forged|teknik handholds/i
const outdoor = /\b(?:ascents?|sends?|sent|sending|climbs|climbed|climbs? up|summits?|alpinism|alpine|expedition|trad|big wall|crag|hardest|flash(?:es|ed)?|onsight|freed|redpoint|boulder problem|sport route|multi[- ]?pitch|mixed route|v(?:[5-9]|[12]\d)|5\.1[2-5][abcd]?|[89][abc]|m[6-9])\b/i
const jobs = /\b(?:job board|job posting|job listing|climbing jobs|new jobs|now hiring|is hiring|we are hiring|apply now|help wanted)\b|\/jobs?\//i

export function climbingTopics(article) {
 const title = article.title || ''
 if (jobs.test(title+' '+(article.url||''))) return []
 const lane = article.lane
 const isComp = lane===highlights || competition.test(title) ||
   (/\b(?:series|event|open|cup|circuit|registration|league|invitational|showdown|results|recap|classic|fest|rumble|throwdown)\b/i.test(title) && competition.test(article.summary||''))
 const isSetting = setting.test(title) || lane===routes
 const isOutdoor = lane==='Elite ascents'||outdoor.test(title)
 const tags=[]
 if (isComp||isOutdoor) tags.push(combined)
 if (isComp) tags.push(highlights)
 if (isSetting) tags.push(routes)
 if (!tags.length || /\b(?:films?|podcasts?|documentary|screening|radio)\b/i.test(title)) tags.push(culture)
 return tags
}

export function climbingSections(articles,selected,keepResources=false) {
 const groups=new Map([combined,highlights,routes,culture].map(name=>[name,[]]))
 for(const a of articles) for(const tag of climbingTopics(a)) groups.get(tag).push(a)
 const options=[...groups].filter(([name,rows])=>rows.length || (keepResources && (name===routes||name===highlights)))
 const active=groups.get(selected)?.length || (keepResources && [routes,highlights].includes(selected))
   ? selected : options.find(([,rows])=>rows.length)?.[0] || combined
 return {active, options, articles:groups.get(active)}
}

// Use location fields only. The discipline "Boulder" and notes are not venue evidence.
const towns = /^(?:Denver|Boulder|Colorado Springs|Fort Collins|Greeley|Longmont|Golden|Castle Rock|Loveland|Lakewood|Englewood|Thornton|Arvada|Broomfield|Centennial|Aurora|Grand Junction|Durango|Pueblo|Louisville|Lafayette|Littleton|Northglenn|Westminster|Wheat Ridge|Gunnison|Montrose|Salida|Frisco|Vail|Aspen|Ouray|Steamboat Springs|Carbondale|Parker|Erie|Lone Tree|Monument|Cañon City|Canon City|Leadville|Glenwood Springs)$/i
export function inColorado(row) {
 const source = row.reviewed?.original
 const place = source?.event || source || {}
 const locations = [row.location,row.address,row.state,place.location,place.address,place.state]
   .filter(Boolean).map(v=>String(v).trim())
 for (const value of locations) {
   if (/(?:^|[,\s])(?:CO|Colorado)(?:\s+\d{5}(?:-\d{4})?)?(?:[,\s]+(?:USA|United States))?$/i.test(value)) return true
   if (/,\s*[a-z]{2}(?:\s+\d{5})?(?:,\s*USA)?$/i.test(value)) return false
 }
 if (locations.some(value=>towns.test(value) || /^(?:Colorado Springs|Front Range),? (?:USA|United States)$/i.test(value))) return true
 if (locations.length) return false
 return /^(?:Greeley Climbing Collective|Springs Climbing Center|CityROCK Colorado Springs|Movement (?:Boulder|Englewood|Baker|RiNo|Centennial)|The Spot (?:Boulder|Denver|Golden|Louisville|Thornton))$/i.test((row.venue||'').trim())
}
