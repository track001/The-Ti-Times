// Verified public-domain paintings and historical posters, optimized and served with the newspaper.
export const ART_BACKGROUNDS={
  "Monet · Impressionist": [
    {
      "title": "Water Lilies",
      "path": "art-backgrounds/monet-water-lilies.webp",
      "source": "https://www.artic.edu/artworks/16568"
    },
    {
      "title": "Stacks of Wheat (End of Summer)",
      "path": "art-backgrounds/monet-stacks-of-wheat.webp",
      "source": "https://www.artic.edu/artworks/64818"
    },
    {
      "title": "The Artist’s House at Argenteuil",
      "path": "art-backgrounds/monet-artist-house.webp",
      "source": "https://www.artic.edu/artworks/16554"
    },
    {
      "title": "Cliff Walk at Pourville",
      "path": "art-backgrounds/monet-cliff-walk.webp",
      "source": "https://www.artic.edu/artworks/14620"
    },
    {
      "title": "Waterloo Bridge, Gray Weather",
      "path": "art-backgrounds/monet-waterloo-bridge.webp",
      "source": "https://www.artic.edu/artworks/103139"
    }
  ],
  "Van Gogh · Post-Impressionist": [
    {
      "title": "Starry Night Over the Rhône",
      "path": "art-backgrounds/gogh-starry-rhone.webp",
      "source": "https://commons.wikimedia.org/wiki/File:Starry_Night_Over_the_Rhone.jpg"
    },
    {
      "title": "The Poet’s Garden",
      "path": "art-backgrounds/gogh-poets-garden.webp",
      "source": "https://www.artic.edu/artworks/14586"
    },
    {
      "title": "Fishing in Spring",
      "path": "art-backgrounds/gogh-fishing-in-spring.webp",
      "source": "https://www.artic.edu/artworks/109314"
    },
    {
      "title": "The Night Café",
      "path": "art-backgrounds/gogh-night-cafe.webp",
      "source": "https://commons.wikimedia.org/wiki/File:Van_Gogh_The_Night_Cafe.jpg"
    },
    {
      "title": "The Drinkers",
      "path": "art-backgrounds/gogh-drinkers.webp",
      "source": "https://www.artic.edu/artworks/79349"
    }
  ],
  "The New Yorker · Editorial": [
    {
      "title": "The Chap Book",
      "path": "art-backgrounds/editorial-chap-book.webp",
      "source": "https://commons.wikimedia.org/wiki/File:Henri_de_Toulouse-Lautrec_-_Rue_Royale_-_The_Chap_Book_-_poster.jpg"
    },
    {
      "title": "Divan Japonais",
      "path": "art-backgrounds/editorial-divan-japonais.webp",
      "source": "https://commons.wikimedia.org/wiki/File:Divan_Japonais_-_Henri_de_Toulouse-Lautrec.jpg"
    },
    {
      "title": "The Englishman at the Moulin Rouge",
      "path": "art-backgrounds/editorial-englishman.webp",
      "source": "https://commons.wikimedia.org/wiki/File:L_Anglais_au_Moulin_Rouge.jpg"
    },
    {
      "title": "The Jockey",
      "path": "art-backgrounds/editorial-jockey.webp",
      "source": "https://commons.wikimedia.org/wiki/File:Henri_de_Toulouse-Lautrec%2C_The_Jockey_(Le_jockey)%2C_1899%2C_NGA_42185.jpg"
    },
    {
      "title": "The Simpson Chain",
      "path": "art-backgrounds/editorial-simpson-chain.webp",
      "source": "https://commons.wikimedia.org/wiki/File:La_Cha%C3%AEne_Simpson%2C_by_Henri_de_Toulouse-Lautrec.jpg"
    }
  ]
};

export function backgroundArtwork(theme,index){
  const artworks=ART_BACKGROUNDS[theme];
  return artworks?.[Number.isInteger(index)&&index>=0&&index<artworks.length?index:0]??null;
}

export const DEFAULT_TI_BACKGROUND='Monet · Impressionist';
export const DEFAULT_TI_MONET_ARTWORK=2;
export const savedWallpaperValue=id=>'saved:'+String(id);
export function wallpaperIndex(index,length){
 return Number.isInteger(index)&&length>0?((index%length)+length)%length:0;
}
export function resolveWallpaper(selection,saved=[],picks={},day=0){
 if(typeof selection==='string'&&selection.startsWith('saved:')){
   const art=saved.find(item=>item?.id!=null&&savedWallpaperValue(item.id)===selection);
   if(art)return {theme:'Saved art',key:selection,art,index:0};
 }
 if(selection==='Original')return {theme:'Original',key:'Original',art:null,index:0};
 const theme=Object.hasOwn(ART_BACKGROUNDS,selection)?selection:DEFAULT_TI_BACKGROUND;
 const artworks=ART_BACKGROUNDS[theme];
 const raw=picks[theme]??(theme===DEFAULT_TI_BACKGROUND?DEFAULT_TI_MONET_ARTWORK:wallpaperIndex(day,artworks.length));
 const index=Number.isInteger(raw)&&raw>=0&&raw<artworks.length?raw:0;
 return {theme,key:theme+':'+index,art:artworks[index],index};
}
function sourceIdentity(value){
 try{const u=new URL(value);return u.origin+decodeURIComponent(u.pathname)}catch{return ''}
}
// Keep bundled paintings available offline and use the artwork's actual image for
// every other saved piece. Only allow the public art providers in the catalog.
export function artworkImageCandidates(art,base){
 if(!art)return [];
 const candidates=[];
 const source=sourceIdentity(art.source);
 const local=Object.values(ART_BACKGROUNDS).flat().find(item=>item.path===art.path||(source&&sourceIdentity(item.source)===source));
 if(local)candidates.push(new URL(local.path,base).href);
 try{
   const u=new URL(art.url);
   if(u.protocol!=='https:'||u.username||u.password||u.port)return candidates;
   if(u.hostname==='thumb.wikimedia.org'||u.hostname==='upload.wikimedia.org'){
     // Wikimedia thumbnails normally live on upload.wikimedia.org. Keep the
     // catalog's original URL as a fallback, then try the original image.
     const canonical=new URL(u.href);canonical.hostname='upload.wikimedia.org';
     candidates.push(canonical.href,u.href);
     const thumbnail=canonical.pathname.match(/^\/wikipedia\/commons\/thumb\/(.+)\/[^/]+$/);
     if(thumbnail)candidates.push(canonical.origin+'/wikipedia/commons/'+thumbnail[1]);
   }else if(u.hostname==='www.artic.edu'&&/^\/iiif\/2\//.test(u.pathname)){
     candidates.push(u.href);
   }
 }catch{}
 return [...new Set(candidates)];
}
