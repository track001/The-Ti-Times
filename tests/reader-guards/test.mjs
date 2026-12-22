import {PGlite} from '@electric-sql/pglite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
const q=async s=>(await db.query(s)).rows[0]?.v
const run=s=>db.exec(s)
let passed=0
async function expect(sql,expected){assert.deepEqual(await q('select '+sql+' as v'),expected);passed++}
async function denied(sql,code){await assert.rejects(run(sql),e=>e.code===code);passed++}
const id=n=>'00000000-0000-4000-8000-00000000000'+n
async function login(n,session=n,provider='google'){await run("reset role;set test.identity='"+JSON.stringify({sub:id(n),session_id:id(session),app_metadata:{provider}})+"';set role authenticated")}
try{
for(let f of ['setup','guard'])await run('BEGIN;\n'+fs.readFileSync(f+'.sql','utf8')+'\nCOMMIT;')
const desk="insert into public.newspaper_desk values (auth.uid(),'{}')"
const msg=i=>"insert into public.paper_feedback(sender,paper,category,message) values(auth.uid(),'ti','Idea','test"+i+"')"
const post="select public.newspaper_board('post','ti',null,'test','fixture','thumb')"
await run('set role anon')
await denied('select public.paper_pair_access()','42501')
await login(1)
await expect('public.paper_pair_access()',true)
await expect('public.newspaper_can_read_audit_log()',true)
await run(desk)
await expect('(select count(*)::int from public.newspaper_desk)',1)
await expect("public.newspaper_help_replies('inbox','ti')",[])
await run(msg(1))
await denied(msg(1),'PT429')
for(let i=2;i<=5;i++)await run(msg(i))
await denied(msg(6),'PT429')
await run("insert into public.newspaper_whiteboard_gallery(user_id,newspaper,image_png,thumbnail) values(auth.uid(),'ti','image','thumb')")
await denied("insert into public.newspaper_whiteboard_gallery(user_id,newspaper,image_png,thumbnail) values(auth.uid(),'ti',repeat('a',33554432),'thumb')",'PT413')
await denied("update public.newspaper_desk set payload=to_jsonb(repeat('a',16777216))",'PT413')
await expect("(select payload from public.newspaper_desk limit 1)",{})
await login(2)
await expect('public.paper_pair_access()',true)
await expect('public.newspaper_can_read_audit_log()',false)
await expect('(select count(*)::int from public.newspaper_desk)',0)
await run(msg(1))
await login(3)
await expect('public.paper_competition_reader()',true)
await expect('public.paper_pair_access()',false)
await denied(desk,'42501')
await login(4)
await expect('public.paper_competition_reader()',false)
await expect('public.paper_pair_access()',false)
for(let i=0;i<10;i++)await run(post)
await denied(post,'PT429')
await run("reset role;insert into newspaper_private.account_reviews values('"+id(4)+"',true)")
await login(4)
await denied(post,'42501')
await denied(msg(8),'42501')
await denied("select public.newspaper_help_replies('inbox','ti')",'42501')
await login(1,2)
await expect('public.paper_pair_access()',false)
await expect('(select count(*)::int from public.newspaper_desk)',0)
await login(1,1,'email')
await denied(post,'42501')
await run("reset role;update auth.sessions set created_at=now()-interval '13 hours' where id='"+id(1)+"'")
await login(1)
await expect('public.paper_pair_access()',false)
await expect('(select count(*)::int from public.newspaper_desk)',0)
await denied(desk,'42501')
await run("reset role;delete from auth.sessions where id='"+id(2)+"'")
await login(2)
await denied(post,'42501')
await login(5)
await denied("select public.newspaper_board('post','ti',null,'test',repeat('a',25165825),'thumb')",'PT413')
await run('reset role')
await expect("(select count(*)::int from newspaper_private.board_art where artist='"+id(5)+"')",0)
await run("update auth.sessions set not_after=now()-interval '1 minute' where id='"+id(5)+"'")
await login(5)
await denied(post,'42501')
console.log('PASS',passed)
}catch(e){console.error(passed,e.message,e.code,e.detail,e.where?.slice(0,270),e.stack?.split('\n').slice(-3));process.exitCode=1}
await db.close()