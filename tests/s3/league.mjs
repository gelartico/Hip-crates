// Only the local disposable PostgreSQL container may change fixture dates.
import {createClient} from '@supabase/supabase-js';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

const url=process.env.TEST_SUPABASE_URL;
assert.equal(url,'http://127.0.0.1:5415');
const connect=()=>createClient(url,process.env.TEST_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const ok=r=>{assert.ifError(r.error);return r.data};
const denied=r=>assert.ok(r.error,'Expected denial');
const users=[];
async function create(stage){
 const c=connect();
 const alias='local'+randomUUID().slice(0,8);
 const {user}=ok(await c.auth.signUp({email:alias+'@example.com',password:randomUUID()+'Q1!'}));
 users.push(c);
 const save=async (stage,opt_in=true)=>c.rpc('profile_stage',{firstname:'Cuenta',lastname:'Local',school:'barcelo',site:'La Rioja',handle:alias,portrait:2,stage,opt_in});
 ok(await save(stage));
 const list=async(scope='global',period='month')=>ok(await c.rpc('league',{scope,period}));
 const me=async(...args)=>(await list(...args)).find(x=>x.mine);
 const open=async mission=>ok(await c.rpc('game_start',{mission}));
 const act=async(game,choice,seq=1)=>ok(await c.rpc('game_action',{game,seq,choice}));
 const finish=async(game,action_count=1)=>ok(await c.rpc('game_finish',{game,action_count}));
 const play=async(mission,choices)=>{
   const g=await open(mission);
   for(const [i,choice] of choices.entries())await act(g,choice,i+1);
   await finish(g,choices.length);
   return g;
 };
 return {c,alias,user,save,me,list,open,act,finish,play};
}
function dateFixture(student,id,unit){
 assert.match(id,/^[a-f0-9-]{36}$/);assert.match(student,/^[a-f0-9-]{36}$/);
 assert.ok(['month','year'].includes(unit));
 const sql="update public.attempts set finished_at=date_trunc('"+unit+"',now(),'America/Argentina/Buenos_Aires')-interval '1 second' where user_id='"+student+"' and id='"+id+"';";
 assert.match(execFileSync('docker',['exec','-i','hip-db','psql','-U','postgres','-v','ON_ERROR_STOP=1'],{input:sql}).toString(),/UPDATE 1/);
}
try{
 const guest=connect();
 const summary=async()=>ok(await guest.rpc('league_summary',{period:'month'}))[0];
 const a=await create('clinical'),b=await create('clinical');
 denied(await a.save('unknown'));
 denied(await guest.rpc('league',{scope:'global',period:'month'}));
 denied(await guest.rpc('league_summary',{period:'day'}));
 denied(await guest.from('students').select());
 denied(await a.c.rpc('game_start',{mission:'ACV-03',version:'2.0-draft.1'}));
 denied(await b.c.rpc('game_start',{mission:'pilot'}));
 assert.deepEqual(ok(await b.c.from('students').select().eq('user_id',a.user.id)),[]);
 const g=await a.open('PLE-02');
 denied(await b.c.rpc('game_action',{game:g,choice:'drain',seq:1}));
 await Promise.all(Array.from({length:4},()=>a.act(g,'drain')));
 denied(await a.c.rpc('game_action',{game:g,choice:'wait',seq:1}));
 await Promise.all(Array.from({length:6},()=>a.finish(g)));
 assert.equal(ok(await a.c.from('attempts').select('id')).length,1);
 denied(await a.c.from('attempts').update({xp:90}).eq('id',g));
 await Promise.all([a.play('PLE-02',['drain']),a.play('PLE-02',['home']),b.play('PLE-02',['team'])]);
 for(const group of ['stage','school','campus','global']){
   for(const period of ['year','month']){
     const x=await a.me(group,period),y=await b.me(group,period);
     assert.equal(x.points,100);
     assert.equal(x.place,y.place);
   }
 }
 const counts=await summary();
 assert.deepEqual(Object.keys(counts).sort(),['completed','players']);
 assert.ok(counts.players>=2);
 ok(await b.save('intern'));
 assert.ok(!(await a.list('stage')).some(r=>r.handle===b.alias));
 ok(await b.save('clinical',false));
 assert.ok(!(await a.list()).some(r=>r.handle===b.alias));
 denied(await b.c.rpc('league',{scope:'stage',period:'month'}));
 assert.equal((await summary()).players,counts.players-1);
 ok(await b.save('clinical'));
 const past=await b.play('SIN-01',['main']);
 dateFixture(b.user.id,past,'month');
 assert.equal((await b.me()).points,100);
 const january=new Intl.DateTimeFormat('en-US',{timeZone:'America/Argentina/Buenos_Aires',month:'numeric'}).format(new Date())==='1';
 assert.equal((await b.me('global','year')).points,january?100:200);
 dateFixture(b.user.id,past,'year');
 assert.equal((await b.me('global','year')).points,100);
 const previous=ok(await b.c.from('attempts').select().eq('id',past)).at(0);
 await b.play('SIN-01',['main']);
 assert.equal((await b.me()).points,200);
 assert.deepEqual(ok(await b.c.from('attempts').select().eq('id',past)).at(0),previous);
 const sql=readFileSync('supabase/migrations/20261222000200_rubrics.sql','utf8');
 const list=[...sql.matchAll(/\('([^']+)','831a815-v1'.+?,array\[(.*?)\]\)/g)];
 assert.equal(list.length,16);
 for(const [,id,ids] of list){
   const choices=ids.split('],array[').at(-1).replaceAll("'","").split(',');
   await a.play(id,id==='caso_resp_001'?choices:[choices[0]]);
 }
 assert.equal((await a.me()).points,1600);
 assert.equal((await a.me('stage','year')).points,1600);
 assert.equal(ok(await b.c.from('attempts').select().eq('id',g)).length,0);
 console.log('OK · 16 v1, RLS, eligibility, duplicates, simultaneous commits, seasons, ties, guest totals, opt-out, isolation');
 // Authenticated v2 fixtures only on the local HTTP harness.
 const access=(await a.c.auth.getSession()).data.session.access_token;
 const send=async body=>{
   const r=await fetch('http://127.0.0.1:4193/local/submit',{method:'POST',
     headers:{'Content-Type':'application/json',Authorization:'Bearer '+access},body:JSON.stringify(body)});
   assert.equal(r.status,200);return r.json();
 };
 const before=await a.me();
 const v1=ok(await a.c.from('attempts').select().order('id'));
 for(const [index,primary] of ['empiema','hipotensión postural','pancreatitis aguda','ictus hemorrágico'].entries()){
   const {token}=await send({op:'start',id:index+1});
   const {result}=await send({op:'submit',token,delivery:{primary,differential:'',anchor:'',interpretation:''}});
   assert.equal(result.total,14);
   assert.ok(!('xp' in result));
 }
 assert.equal(ok(await a.c.from('pilot_attempts').select()).length,4);
 assert.deepEqual(ok(await b.c.from('pilot_attempts').select()),[]);
 assert.deepEqual(await a.me(),before);
 assert.deepEqual(ok(await a.c.from('attempts').select().order('id')),v1);
 // Nine additional transient accounts ahead of b, plus a. No seeded league rows.
 for(let i=0;i<9;i++){
   const x=await create('clinical');
   for(const id of ['SIN-01','SIN-02','SIN-03'])await x.play(id,['main']);
 }
 const board=await b.list('stage');
 assert.equal(board.length,11);
 assert.ok(board.find(r=>r.mine).place>=11);
 assert.equal((await a.me('stage')).place,1);
 console.log('OK · Positive scores for 4 v2 attempts with no XP; own position outside top 10');
}finally{
 for(const c of users)ok(await c.rpc('erase_student'));
}
