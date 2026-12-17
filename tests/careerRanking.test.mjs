import test from 'node:test';
import assert from 'node:assert/strict';
import {rankJobs,priorityJobs,inRegion} from '../src/careerRanking.js';
const row=(id,state,company,profileScore,fitBand='recommended')=>({title:'Technical Writer '+id,company,url:'https://example.com/'+id,state,states:[state],track:'Technical documentation',profileScore,score:Math.min(profileScore,96),fitBand});
test('daily brief prioritizes local non-stretch roles with distinct employers',()=>{
 const j=[row(1,'DEN','A',120),row(2,'COS','B',105),row(3,'COS','B',104),row(4,'COS','C',100),row(5,'COS','D',85,'verify'),row(6,'COS','E',130,'stretch')];
 assert.deepEqual(priorityJobs(j).map(x=>x.company),['B','C','D']);
});
test('geography and per-category independent ranking',()=>{
 const j=[row(1,'COS','A',103),row(2,'DEN','B',106),row(3,'WA','A',101),{...row(4,'COS','D',200),requiredYears:5}];
 assert.equal(rankJobs(j).length,3);assert.equal(rankJobs(j).filter(x=>inRegion(x,'COS')).length,1);
});
