import test from 'node:test';
import assert from 'node:assert/strict';
import {parseDeskURL,makeDeskRecord,inferDeskKind,deskURLIdentity,findExistingLink,isSubstackURL,savedReadingTopic,renameDeskRecord,canRenameDeskRecord,canRefreshDeskTitle,upgradeDeskTitle,collectDeskTitleUpdates} from '../src/deskLinks.js';
test('pasted job URLs are saved as unverified jobs; no invented company, salary or fit',()=>{
 const r=makeDeskRecord({url:'https://www.linkedin.com/jobs/view/junior-engineer-123456789/?trk=search',note:'Review before Friday'});
 assert.equal(r.kind,'job');assert.equal(r.manual,true);assert.equal(r.note,'Review before Friday');assert.equal(r.salary,undefined);assert.equal(r.score,undefined);
 assert.equal(deskURLIdentity(r.url,'job'),'linkedin:123456789');
});
test('articles infer topic and allow title, category and kind overrides',()=>{
 const r=makeDeskRecord({url:'climbingbusinessjournal.com/setting-the-standard/',topics:['Climbing'],title:'Routesetting notes'});
 assert.equal(r.kind,'article');assert.equal(r.category,'Climbing');assert.equal(r.title,'Routesetting notes');
 const custom=makeDeskRecord({url:'https://jobs.example.com/news/career-tips',kind:'article',topic:'Learning'});
 assert.equal(custom.kind,'article');assert.equal(custom.category,'Learning');
 assert.equal(inferDeskKind(parseDeskURL('https://example.org/careers/engineer')),'job');
});
test('a known posting reuses collected metadata and preserves its original identity',()=>{
 const job={url:'https://job-boards.greenhouse.io/example/jobs/123',title:'Test Engineer',salary:'$80k',company:'Example'};
 const r=makeDeskRecord({url:'https://boards.greenhouse.io/example/jobs/123?gh_src=feed',jobs:[job]});
 assert.equal(r.url,job.url);assert.equal(r.salary,'$80k');assert.equal(r.manual,undefined);assert.equal(r.title,'Test Engineer');
 assert.equal(findExistingLink('https://boards.greenhouse.io/example/jobs/123?gh_src=feed',[r],'job'),r);
});
test('tracking variants deduplicate, but distinct job IDs stay distinct',()=>{
 assert.equal(deskURLIdentity('https://www.indeed.com/viewjob?jk=abc&from=search','job'),deskURLIdentity('https://indeed.com/viewjob?jk=abc','job'));
 assert.notEqual(deskURLIdentity('https://www.indeed.com/viewjob?jk=abc','job'),deskURLIdentity('https://www.indeed.com/viewjob?jk=xyz','job'));
 assert.equal(deskURLIdentity('https://example.com/story?utm_source=x&id=1#top'),deskURLIdentity('https://example.com/story?id=1'));
});
test('reject executable, malformed and credential-bearing URLs',()=>{
 for(const url of ['javascript:alert(1)','data:text/html,hello','https://username:secret@example.com/x','https://example.com/?access_token=secret','https://example.com/#id_token=secret','https://example.com/?SAMLRequest=secret','two words','https://'])assert.throws(()=>parseDeskURL(url));
});

test('Substack links take priority over subject and job-path keywords, with no fetch',()=>{
 for(const url of ['https://example.substack.com/p/climbing-jobs','https://substack.com/home/post/p-123','https://example.substack.com/p/cyber-security?utm_source=share']){
  const r=makeDeskRecord({url,topics:['Climbing','Cyber & Tech']});
  assert.equal(r.kind,'article');assert.equal(r.category,'Substack');
 }
 assert.equal(inferDeskKind(parseDeskURL('https://example.substack.com/jobs/entry-level')),'article');
 assert.equal(isSubstackURL('https://substack.com.example.org/p/article'),false);
 assert.notEqual(savedReadingTopic(makeDeskRecord({url:'https://substack.com.example.org/p/article'})),'Substack');
});
test('older Substack reading is grouped without changing its saved fields; explicit topics still work',()=>{
 const old={url:'https://writer.substack.com/p/essay',category:'Learning',title:'Original title',note:'Read later'};
 const snapshot={...old};assert.equal(savedReadingTopic(old),'Substack');assert.deepEqual(old,snapshot);
 assert.equal(savedReadingTopic({url:'https://newsletter.example.org/p/essay',source:'Newsletter · Substack',category:'General reading'}),'Substack');
 const custom=makeDeskRecord({url:'https://newsletter.example.org/p/essay',topic:'Substack'});assert.equal(savedReadingTopic(custom),'Substack');
 const override=makeDeskRecord({url:old.url,topic:'Learning',topicOverride:true});assert.equal(savedReadingTopic(override),'Learning');
 const found=makeDeskRecord({url:old.url,articles:[old]});assert.equal(found.category,'Substack');
});

test('DOI bookmarks accept optional custom titles without requiring metadata',()=>{
 const url='https://dl.acm.org/doi/10.1145/3772063.3841692';
 const fallback=makeDeskRecord({url,topics:['Learning']});
 assert.equal(fallback.title,'Saved article · dl.acm.org');
 assert.equal(fallback.deskTitleOverride,undefined);
 const custom=makeDeskRecord({url,title:'  My research paper  '});
 assert.equal(custom.title,'My research paper');assert.equal(custom.deskTitleOverride,true);
 assert.equal(custom.url,url);assert.equal(custom.kind,'article');
});
test('renaming a saved bookmark preserves its original identity and notes',()=>{
 const record=makeDeskRecord({url:'https://dl.acm.org/doi/10.1145/3772063.3841692',topic:'Learning',note:'Read later'});
 const renamed=renameDeskRecord(record,'  A useful paper  ');
 assert.deepEqual(renamed,{...record,title:'A useful paper',deskTitleOverride:true,titleSource:'manual'});
 assert.equal(findExistingLink(record.url,[renamed],'article'),renamed);
 assert.notEqual(record.title,renamed.title);
 assert.throws(()=>renameDeskRecord(record,'   '));
 assert.throws(()=>renameDeskRecord(record,'a'.repeat(1001)));
 assert.throws(()=>renameDeskRecord({...record,kind:'job'},'Different title'));
 assert.throws(()=>renameDeskRecord({...record,recipe:true},'Different title'));
 assert.equal(canRenameDeskRecord({title:'Collected article',kind:'article'}),false);
});

test('complete publisher and user titles are preserved, not reduced to a slug or 180 characters',()=>{
 const url='https://writer.substack.com/p/an-abbreviated-slug',full='A complete article title with a subtitle: '+ 'Additional context and meaningful technical terminology '.repeat(8).trim();
 const r=makeDeskRecord({url,resolvedTitle:full});assert.equal(r.title,full);assert.equal(r.titleSource,'publisher');
 const manual=makeDeskRecord({url,title:full});assert.equal(manual.title,full);assert.equal(manual.titleSource,'manual');
 assert.equal(makeDeskRecord({url,articles:[{url,title:full}]}).title,full);
 assert.equal(makeDeskRecord({url,title:'My title',resolvedTitle:full}).title,'My title');
});
test('bulk refresh upgrades only guessed titles and preserves saved dates and notes',async()=>{
 const a=makeDeskRecord({url:'https://writer.substack.com/p/a-short-slug',note:'Read again'});
 const b=makeDeskRecord({url:'https://writer.substack.com/p/custom',title:'My title'});
 const legacy={...a,titleSource:undefined};
 assert.equal(canRefreshDeskTitle(legacy),true);assert.equal(canRefreshDeskTitle(b),false);
 const {updates,checked}=await collectDeskTitleUpdates([a,b],async()=> 'A longer title with the full subtitle');
 assert.equal(checked,1);assert.equal(updates.length,1);
 assert.equal(upgradeDeskTitle(a,updates[0].title).note,'Read again');
 assert.equal(upgradeDeskTitle(a,updates[0].title).savedAt,a.savedAt);
 assert.equal(upgradeDeskTitle(b,'Other'),b);
});
