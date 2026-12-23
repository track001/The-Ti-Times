import test from 'node:test';
import assert from 'node:assert/strict';
import {markdownURL,markdownLink,importMarkdown} from '../src/toolbelt/markdownLogic.js';
import {pianoHash,readPianoHash,clipPianoNotes,externalMusic,musicPlayback} from '../src/pianoShare.js';
import {tripDuration,normalizeTrip} from '../src/tripDates.js';

test('Markdown URL validation confines downloads to public GitHub text files',()=>{
 assert.equal(markdownURL('https://github.com/owner/repo/blob/main/README.md'),'https://raw.githubusercontent.com/owner/repo/main/README.md');
 assert.equal(markdownURL('https://raw.githubusercontent.com/owner/repo/main/README.md'),'https://raw.githubusercontent.com/owner/repo/main/README.md');
 for(const bad of ['http://github.com/a/b/blob/main/readme.md','https://raw.githubusercontent.com.evil.test/a.md','https://user:pass@raw.githubusercontent.com/a.md','https://github.com/a/b/blob/main/index.html','https://raw.githubusercontent.com/a.md?token=test'])assert.throws(()=>markdownURL(bad));
 assert.equal(markdownLink('Read [this]','https://example.org/a(b)'),'[Read \\[this\\]](https://example.org/a%28b%29)');
 assert.throws(()=>markdownLink('Bad','javascript:alert(1)'));
});
test('Markdown remote read is credential-free, bounded, and refuses HTML',async()=>{
 const url='https://raw.githubusercontent.com/owner/repo/main/README.md';
 const fetcher=async(uri,options)=>{assert.equal(uri,url);assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');assert.equal(options.referrerPolicy,'no-referrer');return new Response('# Test',{headers:{'Content-Type':'text/plain'}})};
 assert.equal(await importMarkdown(url,undefined,fetcher),'# Test');
 await assert.rejects(importMarkdown(url,undefined,async()=>new Response('<script>evil</script>',{headers:{'Content-Type':'text/html'}})));
 await assert.rejects(importMarkdown(url,undefined,async()=>new Response('x'.repeat(100001),{headers:{'Content-Type':'text/plain'}})));
});
test('Piano share link round-trips exact notes and clip duration',()=>{
 const notes=[60,62,64],hash=pianoHash(notes,.1,.8);
 assert.deepEqual(readPianoHash(hash),{notes,start:.1,end:.8});
 assert.throws(()=>readPianoHash('#piano=%7B%7D'));
 assert.throws(()=>pianoHash([192],0,.35));assert.throws(()=>pianoHash(notes,.7,.3));
 const events=clipPianoNotes(notes,.1,.8);
 assert.equal(events.length,3);assert.ok(Math.abs(events.reduce((a,b)=>a+b.duration,0)-.7)<1e-6);
});
test('Music link parsing reads timestamps and builds restricted embed URLs',()=>{
 const media=externalMusic('https://youtu.be/dQw4w9WgXcQ?t=1m30s&end=120');
 assert.equal(media.start,90);assert.equal(media.end,120);
 assert.equal(musicPlayback(media,'1:30','2:00').embed,'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=90&rel=0&end=120');
 assert.throws(()=>musicPlayback(media,'2:00','1:00'));
 const audio=externalMusic('https://example.org/clip.mp3#t=12,23');
 assert.equal(musicPlayback(audio,12,23).link,'https://example.org/clip.mp3#t=12,23');
 assert.throws(()=>externalMusic('https://www.youtube.com.evil.test/watch?v=dQw4w9WgXcQ'));
});
test('Trip calendar dates are inclusive and DST independent',()=>{
 assert.deepEqual(tripDuration('2026-12-23','2026-12-23'),{days:1,nights:0});
 assert.deepEqual(tripDuration('2027-03-13','2027-03-15'),{days:3,nights:2});
 assert.throws(()=>tripDuration('2027-02-29','2027-03-01'));assert.throws(()=>tripDuration('2027-01-03','2027-01-02'));
 assert.equal(normalizeTrip({location:' Denver ',depart:'2026-12-23',returnDate:'2026-12-25'}).location,'Denver');
});
