import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLink,parseDrafts,publicEntries} from '../src/listeningLogic.js';
test('canonicalizes Spotify and YouTube links and builds provider embeds',()=>{
 assert.equal(parseLink('spotify:track:1234567890123456789012').key,'spotify:1234567890123456789012');
 assert.equal(parseLink('https://open.spotify.com/intl-fr/track/1234567890123456789012?si=abc').key,'spotify:1234567890123456789012');
 assert.equal(parseLink('https://youtu.be/abcdefghijk?si=abc').key,'youtube:abcdefghijk');
 assert.equal(parseLink('https://music.youtube.com/watch?v=abcdefghijk').key,'youtube:abcdefghijk');
 assert.equal(publicEntries({track_keys:['youtube:abcdefghijk'],track_labels:['Example']})[0].embed,'https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=1');
 assert.equal(parseLink('https://open.spotify.com/track/7hMBSsxqLhQi2stjZn9pVz?si=abc').embed,'https://open.spotify.com/embed/track/7hMBSsxqLhQi2stjZn9pVz?utm_source=generator&theme=0');
});
test('rejects arbitrary or deceptive URLs',()=>{
 for(const url of ['https://open.spotify.com.evil.test/track/1234567890123456789012','https://youtube.com@evil.test/watch?v=abcdefghijk','javascript:alert(1)','http://youtu.be/abcdefghijk','https://open.spotify.com/playlist/1234567890123456789012'])assert.equal(parseLink(url),null);
});
test('preserves public metadata and notes in matching array order',()=>{
 const parsed=parseDrafts([{link:'https://youtu.be/abcdefghijk',label:' Song ',artist:'Artist',note:' A personal note '},{link:'',label:'',artist:'',note:''}]);
 assert.deepEqual(parsed,{keys:['youtube:abcdefghijk'],labels:['Song'],artists:['Artist'],notes:['A personal note']});
 const [entry]=publicEntries({track_keys:parsed.keys,track_labels:parsed.labels,track_artists:parsed.artists,track_notes:parsed.notes});
 assert.equal(entry.artist,'Artist');assert.equal(entry.note,'A personal note');
});
test('enforces three unique picks and field limits',()=>{
 assert.throws(()=>parseDrafts(Array(4).fill({link:'',label:''})));
 assert.throws(()=>parseDrafts([{link:'https://youtu.be/abcdefghijk',label:''},{link:'https://www.youtube.com/watch?v=abcdefghijk',label:''}]));
 assert.throws(()=>parseDrafts([{link:'https://youtu.be/abcdefghijk',label:'x'.repeat(101)}]));
 assert.throws(()=>parseDrafts([{link:'https://youtu.be/abcdefghijk',label:'x',note:'x'.repeat(241)}]));
 assert.throws(()=>parseDrafts([{link:'',label:'',note:'Note without song'}]));
 assert.deepEqual(parseDrafts([{link:'',label:''}]),{keys:[],labels:[],artists:[],notes:[]});
});
