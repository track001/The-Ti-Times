import {ShortQueue} from './Streaming.jsx';
import {displayTitle,displayProse} from './editorialTypography.js';
import React,{useEffect,useState} from 'react';
import {Star,ExternalLink,ChevronLeft,ChevronRight} from 'lucide-react';
import {artworkImageCandidates,savedWallpaperValue} from './artBackgrounds.js';

const seed=[
  {
    "id": "curated-0",
    "title": "Starry Night Over the Rhône",
    "artist": "Vincent van Gogh",
    "date": "1888",
    "medium": "Oil on canvas",
    "movement": "Post-Impressionism",
    "note": "The Arles river becomes a study in emotional color: warm reflections sit against a blue night sky. Notice how the short, directional strokes ripple across the water.",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/94/Starry_Night_Over_the_Rhone.jpg/1280px-Starry_Night_Over_the_Rhone.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Starry_Night_Over_the_Rhone.jpg"
  },
  {
    "id": "curated-1",
    "title": "Impression, Sunrise",
    "artist": "Claude Monet",
    "date": "1872",
    "medium": "Oil on canvas",
    "movement": "Impressionism",
    "note": "Monet painted the harbor at Le Havre as a veil of bluish mist. The title helped name Impressionism; the orange sun appears luminous against the cool tones.",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/59/Monet_-_Impression%2C_Sunrise.jpg/1280px-Monet_-_Impression%2C_Sunrise.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Monet_-_Impression%2C_Sunrise.jpg"
  },
  {
    "id": "curated-2",
    "title": "The Chap Book",
    "artist": "Henri de Toulouse-Lautrec",
    "date": "1896",
    "medium": "Color lithograph",
    "movement": "Editorial illustration",
    "note": "A Parisian bar scene was transformed into an advertisement for an American literary magazine. Broad areas of flat color and sharply cropped figures make the composition read quickly.",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Henri_de_Toulouse-Lautrec_-_Rue_Royale_-_The_Chap_Book_-_poster.jpg/1280px-Henri_de_Toulouse-Lautrec_-_Rue_Royale_-_The_Chap_Book_-_poster.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Henri_de_Toulouse-Lautrec_-_Rue_Royale_-_The_Chap_Book_-_poster.jpg"
  },
  {
    "id": "curated-3",
    "title": "Café Terrace at Night",
    "artist": "Vincent van Gogh",
    "date": "1888",
    "medium": "Oil on canvas",
    "movement": "Post-Impressionism",
    "note": "The illuminated café in Arles contrasts with a deep blue sky. Van Gogh builds depth with converging cobblestones while using complementary orange and blue for intensity.",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/Vincent_van_Gogh_-_Cafe_Terrace_at_Night_%281888%29.jpg/960px-Vincent_van_Gogh_-_Cafe_Terrace_at_Night_%281888%29.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Cafe_Terrace_at_Night_%281888%29.jpg"
  },
  {
    "id": "curated-4",
    "title": "Water Lilies",
    "artist": "Claude Monet",
    "date": "1906",
    "medium": "Oil on canvas",
    "movement": "Impressionism",
    "note": "Floating lilies and the reflected sky blur the distinction between water and air. Instead of a traditional horizon, the pond itself becomes the entire field of vision.",
    "url": "https://upload.wikimedia.org/wikipedia/commons/2/2e/Monet%27s_Water_Lilies.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Monet%27s_Water_Lilies.jpg"
  },
  {
    "id": "curated-5",
    "title": "Divan Japonais",
    "artist": "Henri de Toulouse-Lautrec",
    "date": "1892–93",
    "medium": "Color lithograph",
    "movement": "Editorial illustration",
    "note": "The cabaret advertisement uses strong silhouettes and asymmetrical cropping inspired by Japanese prints. The dark dress and hat anchor the singer and audience in the composition.",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4b/Divan_Japonais_-_Henri_de_Toulouse-Lautrec.jpg/960px-Divan_Japonais_-_Henri_de_Toulouse-Lautrec.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Divan_Japonais_-_Henri_de_Toulouse-Lautrec.jpg"
  },
  {
    "id": "curated-6",
    "title": "Almond Blossom",
    "artist": "Vincent van Gogh",
    "date": "1890",
    "medium": "Oil on canvas",
    "movement": "Post-Impressionism",
    "note": "Van Gogh painted flowering almond branches to celebrate the birth of his nephew. The close view and bright sky recall Japanese woodblock prints; notice the negative space between branches.",
    "url": "https://upload.wikimedia.org/wikipedia/commons/9/90/Van_Gogh_Almond_blossom.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Van_Gogh_Almond_blossom.jpg"
  },
  {
    "id": "curated-7",
    "title": "Cliff Walk at Pourville",
    "artist": "Claude Monet",
    "date": "1882",
    "medium": "Oil on canvas",
    "movement": "Impressionism",
    "note": "Wind, coastal grass and changing sunlight appear through loose strokes. Monet sets the small figures against the immensity of sea and sky.",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a4/Claude_Monet_-_Cliff_Walk_at_Pourville_-_Google_Art_Project.jpg/1280px-Claude_Monet_-_Cliff_Walk_at_Pourville_-_Google_Art_Project.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Cliff_Walk_at_Pourville_-_Google_Art_Project.jpg"
  },
  {
    "id": "curated-8",
    "title": "The Englishman at the Moulin Rouge",
    "artist": "Henri de Toulouse-Lautrec",
    "date": "1892",
    "medium": "Oil on cardboard",
    "movement": "Editorial illustration",
    "note": "The scene captures conversation and observation in Parisian nightlife. Simplified forms and cropped figures make the moment feel spontaneous rather than staged.",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/L_Anglais_au_Moulin_Rouge.jpg/960px-L_Anglais_au_Moulin_Rouge.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:L_Anglais_au_Moulin_Rouge.jpg"
  },
  {
    "id": "curated-9",
    "title": "Wheat Field with Cypresses",
    "artist": "Vincent van Gogh",
    "date": "1889",
    "medium": "Oil on canvas",
    "movement": "Post-Impressionism",
    "note": "Painted during Van Gogh’s time at Saint-Rémy, the landscape uses curling contours and dense strokes. Compare the dark, upright cypresses with the restless forms of the sky.",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/15/Vincent_van_Gogh_-_Wheat_Field_with_Cypresses_%28National_Gallery_version%29.jpg/1280px-Vincent_van_Gogh_-_Wheat_Field_with_Cypresses_%28National_Gallery_version%29.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Wheat_Field_with_Cypresses_%28National_Gallery_version%29.jpg"
  },
  {
    "id": "curated-10",
    "title": "The Artist’s Garden at Giverny",
    "artist": "Claude Monet",
    "date": "1900",
    "medium": "Oil on canvas",
    "movement": "Impressionism",
    "note": "Monet’s cultivated garden was both subject and laboratory. Broad sweeps of color lead the eye through the flowers while small touches suggest shifting sunlight.",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bc/Claude_Monet_The_Artist%27s_Garden_at_Giverny.jpg/1280px-Claude_Monet_The_Artist%27s_Garden_at_Giverny.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Claude_Monet_The_Artist%27s_Garden_at_Giverny.jpg"
  },
  {
    "id": "curated-11",
    "title": "The Jockey",
    "artist": "Henri de Toulouse-Lautrec",
    "date": "1899",
    "medium": "Color lithograph",
    "movement": "Editorial illustration",
    "note": "The racehorse and rider are caught in a moment of movement. Look at the spare linework and the way a sharply cropped composition implies speed beyond the page.",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a8/Henri_de_Toulouse-Lautrec%2C_The_Jockey_%28Le_jockey%29%2C_1899%2C_NGA_42185.jpg/960px-Henri_de_Toulouse-Lautrec%2C_The_Jockey_%28Le_jockey%29%2C_1899%2C_NGA_42185.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Henri_de_Toulouse-Lautrec%2C_The_Jockey_%28Le_jockey%29%2C_1899%2C_NGA_42185.jpg"
  },
  {
    "id": "curated-12",
    "title": "Irises",
    "artist": "Vincent van Gogh",
    "date": "1889",
    "medium": "Oil on canvas",
    "movement": "Post-Impressionism",
    "note": "At Saint-Rémy, Van Gogh organized the flower bed through rhythmic leaf shapes and rich blue-purple blossoms. The lone pale iris gives the dense composition a visual counterpoint.",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/ba/Vincent_van_Gogh_Irises_1889.jpg/1280px-Vincent_van_Gogh_Irises_1889.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_Irises_1889.jpg"
  },
  {
    "id": "curated-13",
    "title": "The Simpson Chain",
    "artist": "Henri de Toulouse-Lautrec",
    "date": "1896",
    "medium": "Color lithograph",
    "movement": "Editorial illustration",
    "note": "An advertisement for bicycle chains turns sporting motion into graphic design. Flat color, large lettering and silhouettes create an immediately readable commercial image.",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/La_Cha%C3%AEne_Simpson%2C_by_Henri_de_Toulouse-Lautrec.jpg/1280px-La_Cha%C3%AEne_Simpson%2C_by_Henri_de_Toulouse-Lautrec.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:La_Cha%C3%AEne_Simpson%2C_by_Henri_de_Toulouse-Lautrec.jpg"
  },
  {
    "id": "curated-14",
    "title": "Jane Avril",
    "artist": "Henri de Toulouse-Lautrec",
    "date": "1893",
    "medium": "Color lithograph",
    "movement": "Editorial illustration",
    "note": "This poster of the dancer Jane Avril uses an expressive outline and an instrument in the foreground as a framing device. The composition shows how theatrical movement became a graphic language.",
    "url": "https://upload.wikimedia.org/wikipedia/commons/1/18/Toulouse-Lautrec_-_Jane_Avril%2C_1893.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Toulouse-Lautrec_-_Jane_Avril%2C_1893.jpg"
  }
];
const start=Date.UTC(2026,11,17);
const today=()=>Math.max(0,Math.floor((Date.parse(new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver'}).format(new Date())+'T00:00:00Z')-start)/86400000));
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const style=`
.art-museum{color:#e7d8c5}.art-museum h2,.art-museum h3{font-family:Georgia,serif;letter-spacing:0;color:#f4e7d6}.art-intro{max-width:760px;line-height:1.6;color:#c6b9b8}.museum-feature{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:clamp(16px,3vw,35px);align-items:center;padding:clamp(14px,3vw,30px);border:1px solid #c9a66c66;background:#241b20ee;border-radius:7px;margin:16px 0 28px}.museum-frame{display:flex;justify-content:center;align-items:center;background:#141016;border:1px solid #b8996a;padding:9px;box-shadow:0 2px 12px #0007,inset 0 0 0 4px #6f5438;min-width:0}.museum-frame img{width:100%;height:100%;object-fit:contain;display:block;max-height:450px}.museum-label{padding:12px 0;min-width:0}.museum-label h3{font-size:clamp(18px,2.5vw,29px);margin:8px 0;line-height:1.16}.museum-label p{line-height:1.65;font-size:14px;margin:10px 0}.museum-meta{font-size:12px;color:#d2ba95;line-height:1.5}.museum-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin:12px 0 20px}.museum-card{background:#211a20ee;border:1px solid #c9a66c33;border-radius:6px;padding:12px;min-width:0;display:flex;flex-direction:column}.museum-card .museum-frame{height:240px}.museum-card .museum-label h3{font-size:20px}.museum-card .museum-label{flex:1;display:flex;flex-direction:column}.museum-card .museum-label p{flex:1}.museum-actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:10px}.museum-save{display:inline-flex;align-items:center;gap:6px;border:1px solid #c9a66c80!important;background:#c9a66c0b!important;color:#e3c891!important;padding:8px 10px!important;font-size:12px}.museum-card .museum-actions{display:grid;grid-template-columns:minmax(0,1fr);margin-top:auto;padding-top:10px}.museum-card .museum-actions>*{justify-content:center;min-height:44px;box-sizing:border-box}.museum-card .museum-actions button{width:100%;white-space:normal}.museum-save[aria-pressed=true]{background:#c9a66c25!important}.museum-actions a{color:#d6bc90;display:inline-flex;align-items:center;gap:4px;font-size:12px}.museum-missing{text-align:center;font-size:12px;color:#d2ba95;padding:30px 10px}.museum-pager{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;margin-bottom:20px}.museum-pager button{display:inline-flex;align-items:center;gap:4px}.museum-movement{letter-spacing:.09em;text-transform:uppercase;color:#d6b77b;font-size:10px;font-weight:700}@media(max-width:850px){.museum-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.museum-feature{grid-template-columns:1fr}.museum-feature .museum-frame{max-height:420px}}@media(max-width:520px){.museum-grid{grid-template-columns:1fr}.museum-card .museum-frame{height:270px}}`;
function ArtImage({art}){
 const candidates=artworkImageCandidates(art,new URL(import.meta.env.BASE_URL,document.baseURI).href);
 const key=JSON.stringify(candidates);
 const [attempt,A]=useState({key,index:0});
 const index=attempt.key===key?attempt.index:0;
 return <div className="museum-frame">{index>=candidates.length?<div className="museum-missing">Image temporarily unavailable.<br/><a href={art.source} target="_blank" rel="noreferrer">View the museum artwork</a></div>:<img key={candidates[index]} src={candidates[index]} alt={art.title+' by '+art.artist} loading="lazy" referrerPolicy="no-referrer" onError={()=>A({key,index:index+1})}/>}</div>
}
function Label({art,saved,toggle,setWallpaper,wallpaperKey}){
 const active=saved.some(x=>x.id===art.id),isWallpaper=wallpaperKey===savedWallpaperValue(art.id);
 return <div className="museum-label"><div className="museum-movement">{art.movement}</div><h3>{displayTitle(art.title)}</h3><div className="museum-meta">{art.artist} · {art.date}<br/>{art.medium}</div><p>{art.note}</p><div className="museum-actions"><button className="museum-save" aria-label={(active?'Remove ':'Save ')+art.title} aria-pressed={active} onClick={()=>toggle(art)}><Star size={14} fill={active?'currentColor':'none'}/>{active?'Saved to My Desk':'Save to My Desk'}</button>{<button className="museum-save" aria-pressed={isWallpaper} onClick={()=>setWallpaper(art)}>{isWallpaper?'Current wallpaper':'Set wallpaper'}</button>}<a href={art.source} target="_blank" rel="noreferrer">Artwork source <ExternalLink size={12}/></a></div></div>
}
function Card({art,saved,toggle,setWallpaper,wallpaperKey}){return <article className="museum-card"><ArtImage art={art}/><Label art={art} saved={saved} toggle={toggle} setWallpaper={setWallpaper} wallpaperKey={wallpaperKey}/></article>}
const issueDate=d=>new Date(start+d*86400000).toISOString().slice(0,10)
const readable=iso=>new Date(iso+'T12:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
function picks(d){
 const [film,video]=[["The Soccamatic","gu2pxJo3cI0"],["The Tellyscope","Xc5eqwzEgUo"],["The Autochef","2igRcGxlshA"],["The Snoozatron","vGxRUglFFME"],["The Turbo Diner","eDmwqj6CUOY"],["The Bully Proof Vest","_f26RyV8F0U"],["The 525 Crackervac","mmgJxSlCYLA"],["A Christmas Cardomatic","pfjTWsURwSc"],["The Snowmanotron","3NgAsiEdCUo"],["Shopper 13","kB1dXzHcuQg"]][((d%10)+10)%10]
 const iso=issueDate(d),weekday=new Date(iso+'T12:00Z').getUTCDay()
 const source='https://www.gocomics.com/',suffix='/'+iso.replaceAll('-','/')
 // Use the Monday and Friday editions, filling off days from the archive.
 const offset=d-6
 const idx=((offset*37)%170+170)%170
 const archive=issueDate(4-7*Math.floor(idx/2)-(idx%2?3:0))
 const odd=[1,5].includes(weekday)?iso:archive
 return [
 ['Peanuts','Charles M. Schulz',source+'peanuts'+suffix,iso,'#f3d589','Daily strip'],
 ['Oddly Enough','Vaughan Tomlinson','https://comicskingdom.com/oddly-enough/'+odd,odd,'#dfd5f2',odd===iso?'New edition':'Archive pick'],
 ['Calvin and Hobbes','Bill Watterson',source+'calvinandhobbes'+suffix,iso,'#abcac0','Daily strip'],
 ['Garfield','Jim Davis',source+'garfield'+suffix,iso,'#efb189','Daily strip'],
 ['Wallace & Gromit','Cracking Contraptions · '+film,'https://www.youtube.com/watch?v='+video,iso,'#afc9de','Animated short']
 ]
}
// Public editor selections from Andrews McMeel and Comics Kingdom.
const archives=[
 [
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/pe_c241031.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/pe_c241225.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/pe_c241231.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/pe_c250301.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/pe_c250416.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/pe_c250424.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/pe_c250816.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/pe_c251027.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/pecl_c501002.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/pe000213comb_hs.png"
 ],
 [
  "https://wp.comicskingdom.com/comicskingdom-redesign-uploads-production/2026/12/Y2tPZGRseSBFbm91Z2gtRU5HLTY5NTE2NTE.jpg",
  "https://wp.comicskingdom.com/comicskingdom-redesign-uploads-production/2026/12/Y2tPZGRseSBFbm91Z2gtRU5HLTY5NTE2NDc.jpg",
  "https://wp.comicskingdom.com/comicskingdom-redesign-uploads-production/2026/12/Y2tPZGRseSBFbm91Z2gtRU5HLTY5MzQyNzc.jpg",
  "https://wp.comicskingdom.com/comicskingdom-redesign-uploads-production/2026/12/Y2tPZGRseSBFbm91Z2gtRU5HLTY5MjYxNjE.jpg",
  "https://wp.comicskingdom.com/comicskingdom-redesign-uploads-production/2026/12/Y2tPZGRseSBFbm91Z2gtRU5HLTY5MTA0MjU.jpg",
  "https://wp.comicskingdom.com/comicskingdom-redesign-uploads-production/2026/12/Y2tPZGRseSBFbm91Z2gtRU5HLTY5MDU0NzU.jpg",
  "https://wp.comicskingdom.com/comicskingdom-redesign-uploads-production/2026/11/Y2tPZGRseSBFbm91Z2gtRU5HLTY4NzQ0NTU.jpg",
  "https://wp.comicskingdom.com/comicskingdom-redesign-uploads-production/2026/11/Y2tPZGRseSBFbm91Z2gtRU5HLTY4NjIwNTc.jpg",
  "https://wp.comicskingdom.com/comicskingdom-redesign-uploads-production/2026/11/Y2tPZGRseSBFbm91Z2gtRU5HLTY4NjIwNTU.jpg",
  "https://wp.comicskingdom.com/comicskingdom-redesign-uploads-production/2026/11/Y2tPZGRseSBFbm91Z2gtRU5HLTY4NTg4NDU.jpg"
 ],
 [
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ch851118.jpeg",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ch250912.jpeg",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ch250531.jpeg",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ch250524.jpeg",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ch250503.jpeg",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ch250419.jpeg",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ch250331.jpeg",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ch241225.jpeg",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ch241028.jpeg",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ch241006comb_hs.png"
 ],
 [
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ga_cc241030.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ga_cc241225.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ga_cc250506.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ga_cc250526.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ga_cc250527.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ga_cc250908.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ga_cc250909.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ga_cc250912.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ga_cc780619.png",
  "https://syndication.andrewsmcmeel.com/wp-content/uploads/2026/02/ga260125comb_ts.png"
 ]
]
function Strip({title,index,day,preview}){
 const [attempt,advance]=useState(0),[zoom,setZoom]=useState(false)
 const series=archives[index],offset=((day%series.length)+series.length)%series.length
 const choices=[...new Set([preview,...series.slice(offset),...series.slice(0,offset)].filter(Boolean))]
 const src=choices[attempt]
 if(!src)return <p role="status">The publisher’s images are unavailable right now.</p>
 return <>
  {src!==preview&&<small>From the archive · rotating selection</small>}
  <div style={{overflowX:'auto',maxWidth:'100%'}}>
  <button type="button" aria-label={(zoom?'Fit ':'Enlarge ')+title} aria-pressed={zoom} onClick={()=>setZoom(!zoom)} style={{width:zoom?'max(100%,900px)':'100%',maxWidth:'none',display:'block',padding:0,border:0,background:'transparent',cursor:zoom?'zoom-out':'zoom-in'}}>
   <img key={src} alt={title+' comic strip'} loading="lazy" referrerPolicy="no-referrer" src={src} style={{width:'100%',maxHeight:zoom?'none':'75vh'}} onError={()=>advance(n=>n+1)}/>
  </button></div>
  <small>{zoom?'Scroll sideways to read. Tap to fit.':'Tap the strip to enlarge.'}</small>
 </>
}
function Funnies({day}){
 const [back,setBack]=useState(0),[previews,set]=useState({})
 const n=day-back
 useEffect(()=>{let active=true;fetch(import.meta.env.BASE_URL+'data/comic-previews.json',{cache:'no-cache'}).then(r=>r.json()).then(v=>{if(active)set(v)}).catch(()=>{});return()=>{active=false}},[day])
 return <div className="daily-funnies">
 <style>{`
 .daily-funnies{max-width:920px;margin:auto;color:#f6efdb}
 .daily-funnies .issue-bar,.daily-funnies .ink-line{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px}
 .daily-funnies .issue-bar{padding:14px 0;border-block:1px solid #fff3}
 .daily-funnies .ink{color:#242021!important;background:var(--ink-paper);padding:clamp(12px,2vw,23px);border-radius:14px;margin:18px 0;display:block;text-decoration:none;box-shadow:0 7px 25px #0002;text-align:left}
 .daily-funnies .ink:hover,.daily-funnies .ink:focus-visible{box-shadow:0 0 22px #ffdf9b40}
 .daily-funnies .ink-line{font:600 .8rem system-ui;color:#312d2d!important}
 .daily-funnies .ink-title{display:block;font:italic 700 clamp(1.7rem,4vw,2.6rem)/1.1 Georgia,serif;letter-spacing:-.03em;color:#211c1d!important;margin:16px 0 4px}
 .daily-funnies .ink img{display:block;margin:14px auto;max-width:100%;max-height:75vh;object-fit:contain;border-radius:4px}
 .daily-funnies .ink-read{display:inline-block;text-decoration:underline;text-underline-offset:.2em}
 .daily-funnies .ink-by{margin-bottom:15px;color:#382f30;font:1rem Georgia,serif}
 .art-museum .edition-tabs{display:flex;gap:9px;flex-wrap:wrap;margin-bottom:18px}
 .art-museum .edition-tabs button[aria-pressed=true]{background:#ffedc5;color:#1c1c23;box-shadow:0 0 15px #f6d49038}
 `}</style>
 <div className="issue-bar"><button type="button" disabled={back>=30} onClick={()=>setBack(v=>v+1)}>Previous day</button><b>{readable(issueDate(n))}</b><button type="button" disabled={!back} onClick={()=>setBack(v=>v-1)}>Next day</button>{back>0&&<button onClick={()=>setBack(0)}>Today</button>}</div>
 <ShortQueue/>
 {picks(n).map(([title,artist,url,iso,color,kind],i)=><article key={url} className="ink" style={{'--ink-paper':color}}>
 <div className="ink-line"><span>0{i+1} / {i===4?kind:"Comic strip"}</span><span>{readable(iso)}</span></div>
 <strong className="ink-title">{title}</strong><div className="ink-by">{artist}</div>
 {i===4?<iframe loading="lazy" title={artist} style={{width:'100%',aspectRatio:'16/9',border:0,borderRadius:8}} allowFullScreen referrerPolicy="strict-origin-when-cross-origin" src={'https://www.youtube-nocookie.com/embed/'+new URL(url).searchParams.get('v')}/>:<Strip key={n+':'+(previews[url]||'')} day={n} title={title} index={i} preview={previews[url]}/>}
 <div className="ink-line"><a className="ink-read" style={{color:'inherit',marginTop:12}} href={url} target="_blank" rel="noopener noreferrer">{i===4?'YouTube':i===1?'Comics Kingdom':'GoComics'} <ExternalLink size={14}/></a></div></article>)}
 </div>
}
// A seven-work stride leaves one spare slot if the feature falls in this group.
function exhibitionFor(catalog,day){
 const count=catalog.length,feature=day%count
 const start=(day*7+1)%count
 return Array.from({length:count},(_,i)=>catalog[(start+i)%count]).filter(art=>art!==catalog[feature])
}
export function ArtGallery({saved,toggle,setWallpaper,wallpaperKey,openDesk}){const [fun,F]=useState(false);const [extras,X]=useState([]),[day,D]=useState(today),[page,P]=useState(0);useEffect(()=>{const sync=()=>D(today());const t=setInterval(sync,60000);window.addEventListener('pageshow',sync);document.addEventListener('visibilitychange',sync);return()=>{clearInterval(t);window.removeEventListener('pageshow',sync);document.removeEventListener('visibilitychange',sync)}},[]);useEffect(()=>{let alive=true;fetch(import.meta.env.BASE_URL+'data/art-collection.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{if(alive&&Array.isArray(d.items))X(d.items)}).catch(()=>{});return()=>{alive=false}},[]);const catalog=[...seed,...extras.filter(x=>x?.id&&x.url&&x.source&&x.title&&!seed.some(s=>norm(s.title)===norm(x.title)&&s.artist===x.artist)&&!(/the bedroom/i.test(x.title)))];const index=day%catalog.length,featured=catalog[index];const exhibition=exhibitionFor(catalog,day);useEffect(()=>P(0),[day]);const pages=Math.ceil(exhibition.length/6),current=Math.min(page,pages-1);return <section className="art-museum"><style>{style}</style><h2>Gallery</h2><div className="edition-tabs"><button type="button" aria-pressed={!fun} onClick={()=>F(false)}>Art</button><button type="button" aria-pressed={fun} onClick={()=>F(true)}>Funnies</button></div>{fun?<Funnies day={day}/>:<><p className="art-intro">A small museum of Impressionism, Post-Impressionism, and the graphic art that shaped illustrated magazines. One featured artwork each day, with a closer look at the artist, history, and technique.</p><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:10}}><strong className="museum-movement">Today's artwork · {new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',month:'long',day:'numeric',year:'numeric'}).format(new Date())}</strong><button onClick={openDesk}>My curated art ({saved.length})</button></div><article className="museum-feature"><ArtImage key={featured.id} art={featured}/><Label art={featured} saved={saved} toggle={toggle} setWallpaper={setWallpaper} wallpaperKey={wallpaperKey}/></article><h2>The exhibition</h2><p className="muted">Six different works on the first page each day · {readable(issueDate(day))}</p><div className="museum-grid">{exhibition.slice(current*6,current*6+6).map(art=><Card key={art.id} art={art} saved={saved} toggle={toggle} setWallpaper={setWallpaper} wallpaperKey={wallpaperKey}/>)}</div><div className="museum-pager"><button disabled={current===0} onClick={()=>P(current-1)}><ChevronLeft size={14}/> Previous</button><small>Gallery {current+1} of {pages} · {catalog.length} artworks</small><button disabled={current===pages-1} onClick={()=>P(current+1)}>Next <ChevronRight size={14}/></button></div></>}</section>}
export function CuratedArt({saved,toggle,setWallpaper,wallpaperKey,openGallery}){return <section className="art-museum" style={{margin:'24px 0'}}><style>{style}</style><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}><div><h2>Curated Art</h2><p className="muted">{saved.length} saved {saved.length===1?'artwork':'artworks'}</p></div><button onClick={openGallery}>Visit Gallery</button></div>{saved.length?<div className="museum-grid">{saved.map(art=><Card key={art.id} art={art} saved={saved} toggle={toggle} setWallpaper={setWallpaper} wallpaperKey={wallpaperKey}/>)}</div>:<p className="empty-state">Save pieces from the Gallery to build your collection and choose your wallpaper.</p>}</section>}
