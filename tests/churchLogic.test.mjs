import test from 'node:test';
import assert from 'node:assert/strict';
import {isChurchSunday,churchSchedule,latestSermons,isThisWeek,passageURL,youtubeURL,youtubeEmbedURL,resiEmbedURL,sermonMedia,playlistEmbedURL} from '../src/churchLogic.js';

test('Sunday uses Mountain time, including DST and midnight rollover',()=>{
 for(const date of ['2026-12-20T07:00:00Z','2026-12-21T06:59:59Z','2027-07-04T06:00:00Z'])assert.equal(isChurchSunday(new Date(date)),true);
 for(const date of ['2026-12-20T06:59:59Z','2026-12-21T07:00:00Z','2027-07-04T05:59:59Z'])assert.equal(isChurchSunday(new Date(date)),false);
});
test('regular Sunday and dated Christmas service schedule',()=>{
 assert.equal(churchSchedule(new Date('2026-12-20T16:00:00Z')).next.label,'9:30 AM');
 assert.equal(churchSchedule(new Date('2026-12-20T19:00:00Z')).next,null);
 assert.equal(churchSchedule(new Date('2026-12-24T18:00:00Z')).special,true);
 assert.deepEqual(churchSchedule(new Date('2026-12-24T18:00:00Z')).times.map(t=>t.label),['11:00 AM','1:00 PM','3:00 PM','5:00 PM']);
 assert.equal(churchSchedule(new Date('2027-12-24T18:00:00Z')).special,false);
});
test('latest published message excludes future dates and labels stale notes honestly',()=>{
 const now=new Date('2026-12-20T18:00:00Z');
 assert.equal(latestSermons([{id:'1',title:'Old',date:'2026-12-13'},{id:'2',title:'Today',date:'2026-12-20'},{id:'3',title:'Future',date:'2026-12-27'}],now)[0].id,'2');
 assert.equal(isThisWeek('2026-12-13',now),false);
 assert.equal(isThisWeek('2026-12-20',now),true);
 assert.equal(passageURL('LUK.2.22-38'),'https://www.bible.com/bible/111/LUK.2.22-38.NIV');
 assert.equal(passageURL('https://example.com'),null);
 assert.equal(youtubeURL('https://example.com'),null);
});

test('recording and same-day live player are validated, with no stale stream substitution',()=>{
 const now=new Date('2026-12-20T18:00:00Z');
 const live={id:'809978',date:'2026-12-20',livePlayerId:'2a71382e-8978-4dca-8ab0-ebb0fa4b8868',liveEpisodeTimeId:'501167'};
 assert.equal(sermonMedia(live,now).mode,'live');
 assert.ok(sermonMedia(live,now).src.startsWith('https://control.resi.io/webplayer/video.html?'));
 assert.equal(sermonMedia(live,new Date('2026-12-21T18:00:00Z')),null);
 assert.equal(sermonMedia({...live,videoId:'meT5XdoK33I'},now).mode,'recording');
 assert.equal(youtubeEmbedURL('meT5XdoK33I'),'https://www.youtube-nocookie.com/embed/meT5XdoK33I?autoplay=0&playsinline=1&rel=0');
 assert.equal(youtubeEmbedURL('https://example.test/'),null);
 assert.equal(resiEmbedURL('javascript:alert(1)'),null);
 assert.match(playlistEmbedURL,/^https:\/\/www\.youtube-nocookie\.com\/embed\/videoseries\?list=/);
});
