import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLink,parseDrafts,publicEntries,youtubeEmbed} from '../src/listeningLogic.js';
test('canonicalizes Spotify and YouTube links and uses YouTube embeds',()=>{
 assert.equal(parseLink('spotify:track:1234567890123456789012').key,'spotify:1234567890123456789012');
 assert.equal(parseLink('https://open.spotify.com/intl-fr/track/1234567890123456789012?si=abc').key,'spotify:1234567890123456789012');
 assert.equal(parseLink('https://youtu.be/abcdefghijk?si=abc').key,'youtube:abcdefghijk');
 assert.equal(parseLink('https://music.youtube.com/watch?v=abcdefghijk').key,'youtube:abcdefghijk');
 assert.equal(publicEntries({track_keys:['youtube:abcdefghijk'],track_labels:['Example']})[0].embed,'https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=0&playsinline=1');
 assert.equal(parseLink('https://open.spotify.com/track/7hMBSsxqLhQi2stjZn9pVz?si=abc').embed,'');
});
test('rejects arbitrary or deceptive URLs',()=>{
 for(const url of ['https://open.spotify.com.evil.test/track/1234567890123456789012','https://youtube.com@evil.test/watch?v=abcdefghijk','javascript:alert(1)','http://youtu.be/abcdefghijk','https://open.spotify.com/playlist/1234567890123456789012'])assert.equal(parseLink(url),null);
});
test('preserves public metadata and notes in matching array order',()=>{
 const parsed=parseDrafts([{link:'https://youtu.be/abcdefghijk',label:' Song ',artist:'Artist',note:' A personal note '},{link:'',label:'',artist:'',note:''}]);
 assert.deepEqual(parsed,{keys:['youtube:abcdefghijk'],labels:['Song'],artists:['Artist'],notes:['A personal note'],videoIds:['abcdefghijk']});
 const [entry]=publicEntries({track_keys:parsed.keys,track_labels:parsed.labels,track_artists:parsed.artists,track_notes:parsed.notes});
 assert.equal(entry.artist,'Artist');assert.equal(entry.note,'A personal note');
});
test('enforces three unique picks and field limits',()=>{
 assert.throws(()=>parseDrafts(Array(4).fill({link:'',label:''})));
 assert.throws(()=>parseDrafts([{link:'https://youtu.be/abcdefghijk',label:''},{link:'https://www.youtube.com/watch?v=abcdefghijk',label:''}]));
 assert.throws(()=>parseDrafts([{link:'https://youtu.be/abcdefghijk',label:'x'.repeat(101)}]));
 assert.throws(()=>parseDrafts([{link:'https://youtu.be/abcdefghijk',label:'x',note:'x'.repeat(241)}]));
 assert.throws(()=>parseDrafts([{link:'',label:'',note:'Note without song'}]));
 assert.deepEqual(parseDrafts([{link:'',label:''}]),{keys:[],labels:[],artists:[],notes:[],videoIds:[]});
});

test('Spotify retains its link while using matched YouTube video',()=>{
 const key='spotify:7hMBSsxqLhQi2stjZn9pVz';
 const [e]=publicEntries({track_keys:[key],track_labels:['Tripwires'],track_artists:['Lane 8'],track_video_matches:{[key]:'QZBmM6DUpy8'}});
 assert.equal(e.provider,'Spotify');
 assert.equal(e.embed,'https://www.youtube-nocookie.com/embed/QZBmM6DUpy8?autoplay=0&playsinline=1');
 assert.equal(e.youtubeHref,'https://www.youtube.com/watch?v=QZBmM6DUpy8');
 const [unmatched]=publicEntries({track_keys:[key],track_labels:['Tripwires'],track_video_matches:{[key]:'javascript:alert(1)'}});
 assert.equal(unmatched.embed,'');assert.ok(unmatched.searchHref.includes('Tripwires'));
});
test('validates a Spotify playback override without replacing the Spotify link',()=>{
 const draft={link:'https://open.spotify.com/track/7hMBSsxqLhQi2stjZn9pVz',label:'Tripwires',artist:'Lane 8',videoLink:'https://youtu.be/QZBmM6DUpy8'};
 assert.deepEqual(parseDrafts([draft]).videoIds,['QZBmM6DUpy8']);
 assert.throws(()=>parseDrafts([{...draft,videoLink:'https://evil.test/QZBmM6DUpy8'}]));
});

test('only approved YouTube origins, with inline mobile playback and a scoped parent origin',()=>{
 const first=new URL(youtubeEmbed('QZBmM6DUpy8',{origin:'https://track001.github.io/private?secret=123'}));
 assert.equal(first.origin,'https://www.youtube-nocookie.com');assert.equal(first.searchParams.get('origin'),'https://track001.github.io');assert.equal(first.searchParams.get('playsinline'),'1');assert.equal(first.searchParams.get('autoplay'),'0');
 const alternate=new URL(youtubeEmbed('QZBmM6DUpy8',{alternate:true}));assert.equal(alternate.origin,'https://www.youtube.com');
 assert.equal(youtubeEmbed('https://example.test'), '');
 assert.equal(new URL(youtubeEmbed('QZBmM6DUpy8',{origin:'javascript:alert(1)'})).searchParams.has('origin'),false);
});
