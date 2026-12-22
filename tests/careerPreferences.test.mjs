import test from 'node:test'
import assert from 'node:assert/strict'
import {resumeSkills,overleafLink,personalize,terms,profileFrom} from '../src/careerPreferences.js'

test('résumé suggestions keep only recognized skills and handle LaTeX',()=>{
 const data=resumeSkills('private@example.test \\textbf{Python, C++, C\\#, FPGA, Security+, JavaScript, Git} % SQL\n')
 for(const value of ['Python','C++','C#','FPGA','Security+','JavaScript','Git'])assert.ok(data.includes(value),value)
 assert.ok(!data.includes('SQL')&&!data.includes('Java')&&!data.join().includes('@'))
 assert.equal(overleafLink('https://www.overleaf.com/read/abcdef'),'https://www.overleaf.com/read/abcdef')
 assert.equal(overleafLink('https://www.overleaf.com.example.test/read/abcdef'),'')
 assert.equal(overleafLink('javascript:void(0)'),'')
 assert.deepEqual(terms('Python,python\nDSP'),['Python','DSP'])
 assert.equal(profileFrom('{"resume":"SQL","raw":"never"}').raw,undefined)
})
test('private preferences rank wanted roles and skills, demote unwanted skills and preserve saved jobs',()=>{
 const jobs=['Analyst','Sr. developer','Front-end developer','Systems engineer','Sales'].map((title,i)=>({title,skills:[['C++'],[],['TypeScript'],['Python'],[]][i]}))
 const profile={roles:'frontend developer',avoid:'C++',resume:'C++, Python',exclude:'senior, sales'}
 const results=personalize(jobs,profile)
 assert.deepEqual(results.map(x=>x.title),['Front-end developer','Systems engineer','Analyst'])
 assert.ok(results[0].preferenceReason)
 assert.ok(!JSON.stringify(results[0]).includes('preferenceReason'))
 assert.equal(personalize(jobs,null),jobs)
 assert.equal(personalize(jobs,profile,undefined,true),jobs)
 assert.equal(jobs[0].preferenceReason,undefined)
 assert.equal(personalize(jobs,{skills:'python'})[0].title,'Systems engineer')
})
