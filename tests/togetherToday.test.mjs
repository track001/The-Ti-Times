import test from 'node:test';
import assert from 'node:assert/strict';
import {TOGETHER_CARDS,SOURCES,localDay,cardIndex,shareText} from '../src/togetherToday.js';
test('same local calendar day in both editions and Denver midnight rollover',()=>{
 const before=localDay(new Date('2026-12-18T06:59:59Z')),after=localDay(new Date('2026-12-18T07:00:00Z'));
 assert.equal(cardIndex(before),0);assert.equal(cardIndex(after),1);
 assert.equal(cardIndex(localDay(new Date('2026-12-17T15:00:00Z'))),0);
 assert.equal(cardIndex(after,TOGETHER_CARDS.length),1);
 assert.equal(cardIndex(before,-1),TOGETHER_CARDS.length-1);
});
test('five weeks of compact, distinct and sourced insights',()=>{
 assert.equal(TOGETHER_CARDS.length,35);assert.equal(new Set(TOGETHER_CARDS.map(c=>c.id)).size,35);
 assert.equal(new Set(TOGETHER_CARDS.map(c=>c.topic)).size,7);
 for(const card of TOGETHER_CARDS){assert.ok(card.title&&card.insight.length<=400&&card.tryIt.length<=300&&card.question.endsWith('?'));assert.ok(card.sources.length>0);for(const s of card.sources)assert.ok(SOURCES[s].url.startsWith('https://'))}
});
test('copy excludes a reflection unless explicitly supplied and does not alter card',()=>{
 const c=TOGETHER_CARDS[0],base=shareText(c),withResponse=shareText(c,'  We can talk later.  ');
 assert.ok(base.includes(c.question));assert.ok(!base.includes('My reflection:'));
 assert.ok(withResponse.includes('My reflection: We can talk later.'));
 assert.equal(shareText(c,'   '),base);assert.equal(shareText(c),base);
});
