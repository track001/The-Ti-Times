import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ART_BACKGROUNDS,backgroundArtwork} from '../src/artBackgrounds.js';

test('all 15 curated backgrounds resolve to a local WebP with an original source',()=>{
  assert.equal(Object.keys(ART_BACKGROUNDS).length,3);
  const paths=new Set();
  for(const [theme,artworks] of Object.entries(ART_BACKGROUNDS)){
    assert.equal(artworks.length,5);
    for(const [index,art] of artworks.entries()){
      assert.equal(backgroundArtwork(theme,index),art);
      assert.ok(art.title&&/^https:\/\/(www\.artic\.edu|commons\.wikimedia\.org)\//.test(art.source));
      assert.ok(/^art-backgrounds\/[a-z-]+\.webp$/.test(art.path));
      assert.ok(!paths.has(art.path));paths.add(art.path);
      const bytes=readFileSync(new URL('../public/'+art.path,import.meta.url));
      assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
      assert.ok(bytes.length>1000);
    }
  }
  assert.equal(backgroundArtwork('Original',0),null);
  assert.equal(backgroundArtwork('Monet · Impressionist',2).title,'The Artist’s House at Argenteuil');
});

import {DEFAULT_TI_BACKGROUND,DEFAULT_TI_MONET_ARTWORK,resolveWallpaper,artworkImageCandidates,savedWallpaperValue,wallpaperIndex} from '../src/artBackgrounds.js';
const base='https://track001.github.io/The-Ti-Times/';
test('each preset uses its own bundled image URL on GitHub Pages',()=>{
 for(const [theme,artworks] of Object.entries(ART_BACKGROUNDS)){
  for(let i=0;i<artworks.length;i++){
   const current=resolveWallpaper(theme,[],{[theme]:i},0);
   assert.equal(current.art,artworks[i]);
   assert.equal(artworkImageCandidates(current.art,base)[0],base+artworks[i].path);
  }
 }
 assert.equal(resolveWallpaper('Original').art,null);
 assert.equal(resolveWallpaper('unknown').art,ART_BACKGROUNDS[DEFAULT_TI_BACKGROUND][DEFAULT_TI_MONET_ARTWORK]);
 assert.equal(wallpaperIndex(-1,5),4);
 assert.equal(wallpaperIndex(5,5),0);
});

test('previously saved artworks resolve by id and do not expose another account’s collection',()=>{
 const art={id:'aic-4783',title:'Poppy Field (Giverny)',artist:'Claude Monet',url:'https://www.artic.edu/iiif/2/db94c894-a24c-c2e0-9db9-0506567a0152/full/843,/0/default.jpg'};
 const value=savedWallpaperValue(art.id);
 assert.equal(resolveWallpaper(value,[art]).art,art);
 assert.equal(resolveWallpaper(value,[art]).key,value);
 assert.equal(resolveWallpaper(value,[]).theme,DEFAULT_TI_BACKGROUND);
 assert.deepEqual(artworkImageCandidates(art,base),[art.url]);
});

test('gallery and wallpaper share exact-source local art and safe Wikimedia fallbacks',()=>{
 const bundled=ART_BACKGROUNDS['Van Gogh · Post-Impressionist'][0];
 assert.equal(artworkImageCandidates({source:bundled.source,url:'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/94/Starry_Night_Over_the_Rhone.jpg/1280px-Starry_Night_Over_the_Rhone.jpg'},base)[0],base+bundled.path);
 const url='https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/Cafe.jpg/960px-Cafe.jpg';
 assert.deepEqual(artworkImageCandidates({url},base),[
   'https://upload.wikimedia.org/wikipedia/commons/thumb/3/33/Cafe.jpg/960px-Cafe.jpg',
   url,'https://upload.wikimedia.org/wikipedia/commons/3/33/Cafe.jpg'
 ]);
 assert.deepEqual(artworkImageCandidates({url:'javascript:alert(1)'},base),[]);
 assert.deepEqual(artworkImageCandidates({url:'https://www.artic.edu.evil.example/iiif/2/a'},base),[]);
});

test('every current museum catalog image has a wallpaper candidate',()=>{
 const collection=JSON.parse(readFileSync(new URL('../public/data/art-collection.json',import.meta.url),'utf8'));
 for(const art of collection.items)assert.ok(artworkImageCandidates(art,base).length,art.title);
});
