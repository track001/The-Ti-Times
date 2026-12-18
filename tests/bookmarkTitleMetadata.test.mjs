import test from 'node:test';import assert from 'node:assert/strict';
import {titleRequest,plainTitle,htmlTitle,crossrefTitle,lookupPublicTitle} from '../supabase/functions/newspaper-bookmark-title/metadata.mjs';
test('DOIs use Crossref and public Substack paths use the actual publisher without private query parameters',()=>{
 assert.equal(titleRequest('https://dl.acm.org/doi/10.1145/3772063.3841692').url,'https://api.crossref.org/works/10.1145%2F3772063.3841692');
 assert.equal(titleRequest('https://writer.substack.com/p/a-short-slug?token=secret#private').url,'https://writer.substack.com/p/a-short-slug');
 assert.equal(titleRequest('https://arxiv.org/pdf/2601.01234.pdf').url,'https://arxiv.org/abs/2601.01234');
});
test('reject arbitrary and private hosts, userinfo, unsafe endpoints, ports and protocols',()=>{
 for(const u of ['https://localhost/article','https://127.0.0.1/article','https://169.254.169.254/latest/meta-data','https://writer.substack.com.evil.example/p/test','https://writer.substack.com:444/p/test','https://user:pass@writer.substack.com/p/test','http://writer.substack.com/p/test','https://writer.substack.com/api/v1/private','https://www.reuters.com/login','https://evil.example/article'])assert.equal(titleRequest(u),null,u);
});
test('metadata prefers full citation and structured headlines and decodes entities',()=>{
 const full='A complete title: '+ 'Additional descriptive text and context '.repeat(7).trim();
 assert.equal(htmlTitle('<meta content="'+full+'&amp; more" name="citation_title"><meta property="og:title" content="Short">'),full+'& more');
 assert.equal(htmlTitle('<script type="application/ld+json">'+JSON.stringify({'@type':'NewsArticle',headline:full})+'</script>'),full);
 assert.equal(plainTitle('Just a moment...'),null);
 assert.equal(crossrefTitle({message:{title:[full]}}),full);
});
test('publisher redirects cannot leave the allowlist',async()=>{
 let n=0;
 const result=await lookupPublicTitle('https://writer.substack.com/p/article',async()=>{n++;return new Response(null,{status:302,headers:{location:'https://169.254.169.254/latest/meta-data'}})});
 assert.equal(result,null);assert.equal(n,1);
});
test('public metadata lookup reads the full title and never requests an arbitrary host',async()=>{
 const title='This is the full headline, including its subtitle and the rest of the author’s original wording';
 const result=await lookupPublicTitle('https://writer.substack.com/p/a-short-slug?token=secret',async(url,opts)=>{
 assert.equal(url,'https://writer.substack.com/p/a-short-slug');assert.equal(opts.redirect,'manual');assert.equal(opts.credentials,'omit');return new Response('<meta property="og:title" content="'+title+'">',{headers:{'content-type':'text/html'}});
 });assert.equal(result,title);
});
