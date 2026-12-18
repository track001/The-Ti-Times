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
