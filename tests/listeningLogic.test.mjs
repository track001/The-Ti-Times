import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLink,parseDrafts,publicEntries} from '../src/listeningLogic.js';
test('canonicalizes Spotify track and YouTube video links',()=>{
 assert.equal(parseLink('spotify:track:1234567890123456789012').key,'spotify:1234567890123456789012');
 assert.equal(parseLink('https://open.spotify.com/intl-fr/track/1234567890123456789012?si=abc').key,'spotify:1234567890123456789012');
 assert.equal(parseLink('https://youtu.be/abcdefghijk?si=abc').key,'youtube:abcdefghijk');
 assert.equal(parseLink('https://music.youtube.com/watch?v=abcdefghijk').key,'youtube:abcdefghijk');
 assert.equal(publicEntries({track_keys:['youtube:abcdefghijk'],track_labels:['Example']})[0].embed,'https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=1');
});
test('rejects arbitrary, misleading, non-HTTPS, and unsupported URLs',()=>{
 for(const url of ['https://open.spotify.com.evil.test/track/1234567890123456789012','https://youtube.com@evil.test/watch?v=abcdefghijk','javascript:alert(1)','http://youtu.be/abcdefghijk','https://open.spotify.com/playlist/1234567890123456789012'])assert.equal(parseLink(url),null);
});
test('enforces three unique picks and 100-character labels',()=>{
 assert.throws(()=>parseDrafts(Array(4).fill({link:'',label:''})));
 assert.throws(()=>parseDrafts([{link:'https://youtu.be/abcdefghijk',label:''},{link:'https://www.youtube.com/watch?v=abcdefghijk',label:''}]));
 assert.throws(()=>parseDrafts([{link:'https://youtu.be/abcdefghijk',label:'x'.repeat(101)}]));
 assert.deepEqual(parseDrafts([{link:'',label:''}]),{keys:[],labels:[]});
});
