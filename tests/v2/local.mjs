import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
const url=process.env.TEST_SUPABASE_URL;
assert.equal(new URL(url).hostname,'127.0.0.1');
function ok(r){assert.ifError(r.error);return r.data}
const students=[];
try{
  for(let i=0;i<2;i++){
    const user=createClient(url,process.env.TEST_ANON_KEY);
    const alias='qa'+randomUUID().slice(0,8);
    const session=ok(await user.auth.signUp({email:alias+'@example.com',password:alias+'8!-Qa'})).session;
    students.push(user);
    ok(await user.rpc('profile_save',{firstname:'QA',lastname:'Local',handle:alias,school:'uba',site:null,portrait:i,opt_in:true}));
    const game=ok(await user.rpc('game_start',{mission:'PLE-02'}));
    ok(await user.rpc('game_action',{game,choice:'drain',seq:1}));
    ok(await user.rpc('game_finish',{game,action_count:1}));
    const league=async()=>ok(await user.rpc('league',{period:'month',scope:'global'})).find(r=>r.mine).points;
    const history=async()=>ok(await user.from('attempts').select());
    const before=await history();
    assert.equal(before[0].xp,100);
    assert.equal(await league(),100);
    const call=async(body,status=200,access=session.access_token)=>{
      const r=await fetch('http://127.0.0.1:4193/local/submit',{method:'POST',headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},body:JSON.stringify(body)});
      assert.equal(r.status,status);
      return r.json();
    };
    const {token}=await call({op:'start',id:1});
    const delivery={primary:'empiema',differential:'',anchor:'',interpretation:''};
    const empty={op:'submit',token,delivery};
    await call({...empty,xp:100},400);
    await call({...empty,token:token+'abc'},400);
    if(i)await call(empty,400,(await students[0].auth.getSession()).data.session.access_token);
    const directed=await call({op:'question',token,id:'¿Le falta el aire? pruebaTextoPrivado'});
    const final={...empty,token:directed.token};
    assert.equal((await call(final)).result.total,20);
    await call(final);
    await call(empty,400);
    const next=await call({op:'start',id:3});
    await call({...empty,token:next.token,delivery:{...delivery,primary:''}});
    const rows=ok(await user.from('pilot_attempts').select());
    assert.equal(rows.length,2);
    assert.ok(rows.every(r=>r.user_id===session.user.id&&!('xp' in r)));
    assert.ok(!JSON.stringify(rows).includes('pruebaTextoPrivado'));
    assert.ok((await user.from('pilot_attempts').insert({...rows[0],id:randomUUID()})).error);
    assert.ok((await user.from('pilot_attempts').update({care:25}).eq('id',rows[0].id)).error);
    assert.deepEqual(await history(),before);
    assert.equal(await league(),100);
  }
  console.log('OK 2 accounts, v1 + v2, retry, idempotency, RLS, forgery, history, privacy, ranking');
}finally{
  for(const c of students)ok(await c.rpc('erase_student'));
}
