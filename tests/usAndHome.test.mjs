import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=name=>readFileSync(new URL('../src/'+name+'.jsx',import.meta.url),'utf8')
test('Us & Home is separate from the Wellbeing landing page',()=>{
 const main=read('main'),w=read('Wellbeing')
 const home=w.split('export function UsAndHome')[1].split('export default function Wellbeing')[0]
 const personal=w.split('export default function Wellbeing')[1].split('export function DiaryDesk')[0]
 for(const tag of ['<PrivateDialogue','<PrivateRepayment','<CheckInLaunch']){
   assert.ok(home.includes(tag))
   assert.ok(!personal.includes(tag))
 }
 assert.ok(personal.includes('<Diary/>')&&personal.includes('<ADHD'))
 assert.ok(main.includes("tab === 'Us & Home' && audit.allowed && <UsAndHome"))
 assert.ok(main.includes("if(name==='Us & Home'&&!audit.allowed)return"))
})