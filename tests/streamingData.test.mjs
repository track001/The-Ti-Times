import {test} from 'node:test';import assert from 'node:assert/strict';import {providers,videos,events,filteredCatalog,eventState,videoId,nextCompetition,boardLordsRelease} from '../src/streamingData.js';
test('filters streaming cards and excludes horror',()=>{assert.equal(filteredCatalog(videos,'Gravity','YouTube','Cartoon').length,1);assert.equal(filteredCatalog([{title:'Test',tags:'horror',type:'Movie catalog',platform:'YouTube'}],'','All','All').length,0);assert.ok(providers.some(p=>p.platform==='Peacock'));assert.equal(videoId('javascript:alert(1)'),null)});
test('event dates do not imply verified live broadcasts',()=>{assert.match(eventState(events.find(e=>e.title==='YETI Climbing National Championships'),'2027-02-04'),/unconfirmed/);assert.equal(eventState(events.find(e=>e.title==='YETI Climbing National Championships'),'2027-01-01'),'Upcoming');assert.equal(eventState(events.find(e=>e.title==='YETI Climbing National Championships'),'2027-02-08'),'Past')});

import {providers as streamingProviders,videos as streamingVideos} from '../src/streamingData.js';
test('movie and TV type filters include suitable provider shortcuts and verified publisher movies',()=>{
 assert.ok(filteredCatalog(streamingVideos,'','YouTube','Movies').some(v=>v.type==='Movie'));
 assert.ok(filteredCatalog(streamingProviders,'','Hulu','Cartoon').length);
 assert.ok(filteredCatalog(streamingProviders,'','Hulu','TV shows').length);
});

test('watch schedule selects earliest upcoming event, including ongoing competitions',()=>{assert.equal(boardLordsRelease.date,'2026-12-25');assert.equal(nextCompetition('2026-12-22').title,'Pro Climbing League Berlin');assert.equal(nextCompetition('2027-01-24').title,'YETI Climbing National Championships');assert.equal(nextCompetition('2027-02-05').title,'YETI Climbing National Championships');assert.ok(events.every(e=>e.official.startsWith('https://')&&e.watch.startsWith('https://')))});
