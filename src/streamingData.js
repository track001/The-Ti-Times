export const providers=[
 ['Netflix','Subscription','Movies, series, animation','https://www.netflix.com/browse','netflix.svg'],
 ['Hulu','Subscription','Movies, series, animation, live (eligible plan)','https://www.hulu.com/','hulu.svg'],
 ['Prime Video','Subscription / rentals','Movies, series, animation','https://www.primevideo.com/','primevideo.svg'],
 ['Peacock','Subscription','Movies, series, sports, live','https://www.peacocktv.com/','peacock.svg'],
 ['Disney+','Subscription','Cartoon, movies, series','https://www.disneyplus.com/','https://lumiere-a.akamaihd.net/v1/images/disney_logo_march_2024_050fef2e.png?region=0%2C0%2C1920%2C1080'],
 ['YouTube','Free / rentals','Cartoon, movies, live, climbing','https://www.youtube.com/','youtube.svg'],
 ['The Roku Channel','Free with ads','Movies, series, live','https://therokuchannel.roku.com/','roku.svg'],
 ['Tubi','Free with ads','Movies, series, cartoon','https://tubitv.com/','tubi.svg'],
 ['Pluto TV','Free with ads','Movies, series, live','https://pluto.tv/','plutotv.svg'],
 ['Plex','Free with ads','Movies, series, live','https://watch.plex.tv/','plex.svg'],
 ['Internet Archive','Free archive','Classic films, television, public-domain media','https://archive.org/details/feature_films','internetarchive.svg'],
 ['Red Bull TV','Free / availability varies','Live, sports, climbing','https://www.redbull.tv/','redbull.svg'],
 ['beIN SPORTS','TV provider / subscription','Live, sports, climbing','https://www.beinsports.com/en-us','beinsports.svg'],
 ['Olympics.com','Free account / rights vary','Sports, climbing','https://www.olympics.com/en/','olympics.svg']
].map(([platform,access,tags,url,logo])=>({platform,title:platform,access,tags,url,logo,type:'Platform'}));
export const videos=[
 {title:'My Brother the Pig',platform:'YouTube',type:'Movie',access:'Free official publisher upload',tags:'Family, comedy, fantasy, adventure',description:'When magic turns Kathy’s little brother into a pig, she and their nanny head to Mexico to try to reverse the spell.',video:'WfrO3fLP8zc',url:'https://www.youtube.com/watch?v=WfrO3fLP8zc',source:'FilmRise Movies'},
 {title:'The Family Holiday',platform:'YouTube',type:'Movie',access:'Free official publisher upload',tags:'Family, comedy, romance, Christmas',description:'A con artist must convince others he has settled down with a family before he can inherit a fortune.',video:'tdPYVVpFIHs',url:'https://www.youtube.com/watch?v=tdPYVVpFIHs',source:'FilmRise Movies'},
 {title:'Gravity Falls · Tourist Trapped',platform:'YouTube',type:'Cartoon',access:'Free official full episode',tags:'Adventure, animation, comedy, mystery',description:'Twins Dipper and Mabel spend their summer at a strange tourist attraction and discover that their new town has unexpected secrets.',video:'o2E2wLm_LlY',url:'https://www.youtube.com/watch?v=o2E2wLm_LlY',source:'Disney Channel Animation',alternate:'https://www.youtube.com/watch?v=eE1L08hNdW8'},
 {title:'Phineas and Ferb · Rollercoaster',platform:'YouTube',type:'Cartoon',access:'Free official full episode',tags:'Animation, comedy, family',description:'The brothers build an extravagant backyard rollercoaster, while Candace tries to catch them in the act.',video:'fLWBx37eKBM',url:'https://www.youtube.com/watch?v=fLWBx37eKBM',source:'Disney Channel Animation',alternate:'https://www.youtube.com/watch?v=_HviSyC7zSU'},
 {title:'YouTube free movies',platform:'YouTube',type:'Movie catalog',access:'Free with ads where labeled',tags:'Comedy, drama, family, animation, adventure',description:'Browse the official storefront and select Free with ads. The lineup rotates by location and account; titles marked rent or buy are not free.',url:'https://www.youtube.com/feed/storefront?bp=ogUCKAY%3D',source:'YouTube Movies & TV'},
 {title:'Public-domain and rights-cleared classic films',platform:'Internet Archive',type:'Movie catalog',access:'Free archive',tags:'Silent comedy, classic cinema, documentary',description:'Explore archived films and television. Choose items with a public-domain or reuse-rights statement; availability and rights vary by item.',url:'https://archive.org/details/feature_films',source:'Internet Archive'},
 {title:'Bay Baes: Quinn and Michael Learn to Comp Climb',platform:'YouTube',type:'Climbing',access:'Publisher video link',tags:'Tension Climbing, competition, bouldering',description:'Quinn and Michael explore competition climbing. Shared video; publication and playback not independently verified.',video:'aqaxWaEgu9c',url:'https://www.youtube.com/watch?v=aqaxWaEgu9c',source:'Tension Climbing'},
 {title:'BOARD LORDS: Episode 10',platform:'YouTube',type:'Climbing',access:'Free publisher video',tags:'Tension Climbing, bouldering, board climbing',description:'Daniel Woods, Matt Fultz, and David Fitzgerald tackle hard Tension Board 2 problems.',video:'EiDRMWvjTD0',url:'https://www.youtube.com/watch?v=EiDRMWvjTD0',source:'Tension Climbing'},
 {title:'World Climbing',platform:'YouTube',type:'Climbing',access:'Free where broadcast rights permit',tags:'World cup, live, Boulder, Lead, Speed, Para',description:'Official international competition streams, highlights, and replays. Open the Live tab for current or scheduled broadcasts.',url:'https://www.youtube.com/@worldclimbing/streams',source:'World Climbing'},
 {title:'USA Climbing',platform:'YouTube',type:'Climbing',access:'Free where published',tags:'Elite Series, live, domestic, competition',description:'Check USA Climbing’s official channel for domestic competitions and replays.',url:'https://www.youtube.com/@USAClimbingofficial/streams',source:'USA Climbing'},
 {title:'BetaBreakerz',platform:'YouTube',type:'Climbing',access:'Free where published',tags:'Open competition, Battle of Brawn, livestream',description:'Open competition coverage and routesetting conversations. Check the channel’s Live tab.',url:'https://www.youtube.com/c/BetaBreakerz/streams',source:'BetaBreakerz'},
 {title:'Tension Climbing',platform:'YouTube',type:'Climbing',access:'Free publisher channel',tags:'Board Lords, Bay Baes, bouldering',description:'New board climbing, training, and competition videos.',url:'https://www.youtube.com/@tensionclimbing/videos',source:'Tension Climbing'},
 {title:'Pro Climbing League · Berlin',platform:'Red Bull TV',type:'Climbing',access:'Free / region may vary',tags:'PCL, knockout, live, competition',description:'Upcoming head-to-head climbing event in Berlin; broadcast time not yet confirmed here.',url:'https://www.redbull.tv/en_US/page/rrn:content:event-profiles:a02b96dd-cb41-4956-b4ae-0f60efe05f62/pro-climbing-league-berlin',source:'Red Bull TV'}
];
export const boardLordsRelease={date:'2026-12-25',title:'Board Lords',source:'https://www.instagram.com/tensionclimbing/',channel:'https://www.youtube.com/@tensionclimbing/videos'};
export function nextCompetition(today=todayMountain()){return events.filter(e=>e.end>=today).sort((a,b)=>a.start.localeCompare(b.start))[0]}
export const events=[
 ['2027-01-23','2027-01-23','Pro Climbing League Berlin','Berlin, Germany','Head-to-head bouldering','Pro Climbing League',null,'https://www.proclimbing.com/events?event=berlin-2027','https://www.redbull.tv/en_US/page/rrn:content:event-profiles:a02b96dd-cb41-4956-b4ae-0f60efe05f62/pro-climbing-league-berlin'],
 ['2027-02-13','2027-02-13','Pro Climbing League Paris','Paris, France','Head-to-head bouldering','Pro Climbing League',null,'https://www.proclimbing.com/events?event=paris-2027','https://www.redbull.tv/'],
 ['2027-02-27','2027-02-28','Para Climbing National Championships','Cypress, Texas','Para climbing','USA Climbing'],
 ['2027-02-03','2027-02-07','YETI Climbing National Championships','Austin, Texas','Elite national championships','USA Climbing',null,'https://usaclimbing.org/elite-series/2027-yeti-national-championships/'],
 ['2027-03-10','2027-03-14','National Team Trials','Los Angeles / Lakewood, California','Boulder, Lead, Speed','USA Climbing'],
 ['2027-04-09','2027-04-11','World Climbing Series Tokyo','Tokyo, Japan','Boulder','World Climbing'],
 ['2027-04-16','2027-04-18','World Climbing Series Keqiao','Keqiao, China','Boulder','World Climbing'],
 ['2027-04-23','2027-04-25','World Climbing Series Shanghai','Shanghai, China','Lead, Speed','World Climbing'],
 ['2027-04-30','2027-05-02','World Climbing Series Wujiang','Wujiang, China','Speed','World Climbing'],
 ['2027-05-07','2027-05-09','World Climbing Series Gunsan','Gunsan, South Korea','Speed','World Climbing'],
 ['2027-05-28','2027-05-30','World Climbing Series Bern','Bern, Switzerland','Boulder','World Climbing'],
 ['2027-06-04','2027-06-06','World Climbing Series Manchester','Manchester, United Kingdom','Lead, Speed','World Climbing'],
 ['2027-06-09','2027-06-13','World Climbing Series Innsbruck','Innsbruck, Austria','Boulder, Lead','World Climbing'],
 ['2027-07-09','2027-07-11','World Climbing Series Chamonix','Chamonix, France','Lead, Speed','World Climbing'],
 ['2027-07-16','2027-07-17','World Climbing Series Madrid','Comunidad de Madrid, Spain','Lead','World Climbing'],
 ['2027-09-03','2027-09-04','World Climbing Series Koper','Koper, Slovenia','Lead','World Climbing'],
 ['2027-09-07','2027-09-12','World Climbing Series Los Angeles','Los Angeles, USA','Boulder, Speed','World Climbing'],
 ['2027-09-24','2027-09-26','World Climbing Series Paris','Paris, France','Boulder','World Climbing'],
 ['2026-02-28','2026-03-01','World Climbing Oceania Series New South Wales','Gladesville, Australia','Boulder','World Climbing','https://www.worldclimbing.com/events/world-climbing-oceania-series-new-south-wales-2026/results/index']
].map(([start,end,title,location,discipline,organizer,results,official,watch])=>({start,end,title,location,discipline,organizer,results,official:official||(organizer==='World Climbing'?'https://www.worldclimbing.com/calendar':'https://usaclimbing.org/elite-series/'),watch:watch||(organizer==='World Climbing'?'https://www.youtube.com/@worldclimbing/streams':'https://www.youtube.com/@USAClimbingofficial/streams')}));
export const todayMountain=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export function eventState(e,today=todayMountain()){return e.end<today?'Past':e.start>today?'Upcoming':'Event dates underway · live broadcast unconfirmed'}
export function filteredCatalog(rows,query,platform,type){return rows.filter(r=>!/(?:^|[, ])horror(?:$|[, ])/i.test(r.tags||'')&&(platform==='All'||r.platform===platform)&&(type==='All'||r.type===type||(type==='Live'&&/\blive\b/i.test(r.tags||''))||(type==='Movies'&&(r.type==='Movie'||r.type==='Movie catalog'||/\b(?:movies|films)\b/i.test(r.tags||'')))||(type==='TV shows'&&(r.type==='Cartoon'||/\b(?:series|television)\b/i.test(r.tags||'')))||(type==='Cartoon'&&r.type==='Platform'&&/\b(?:cartoon|animation)\b/i.test(r.tags||'')))&&[r.title,r.platform,r.type,r.tags,r.access,r.description,r.source].join(' ').toLowerCase().includes(query.trim().toLowerCase()))}
export function videoId(v){return typeof v==='string'&&/^[A-Za-z0-9_-]{11}$/.test(v)?v:null}
