import {createClient} from '@supabase/supabase-js';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
const url=process.env.TEST_SUPABASE_URL;
assert.equal(new URL(url).hostname,'127.0.0.1','Local tests only');
const client=()=>createClient(url,process.env.TEST_ANON_KEY||'local-test',{auth:{persistSession:false,autoRefreshToken:false}});
function ok({error,data}){assert.ifError(error);return data}
function denied({error}){assert.ok(error,'Expected a rejection')}
const a=client(),b=client(),other=client();
const prefix='t'+randomUUID().slice(0,8);
const credentials=n=>({email:prefix+n+'@example.com',password:'Test-'+prefix+'-09ab!'});
const [u,v]=await Promise.all([a,b].map(async (c,n)=>{
 const {user}=ok(await c.auth.signUp(credentials(n)));
 ok(await c.rpc('profile_save',{firstname:'Prueba',lastname:'Local',handle:prefix+n,school:'barcelo',site:'La Rioja',portrait:n,opt_in:!n}));
 return user.id;
}));
assert.notEqual(u,v);
assert.deepEqual(ok(await b.from('students').select('alias').eq('user_id',u)),[]);
denied(await b.from('students').update({alias:'intruso'}).eq('user_id',u));
denied(await b.rpc('profile_save',{firstname:'Otra',lastname:'Persona',handle:prefix+'0',school:'uba',site:null,portrait:0,opt_in:false}));
denied(await b.rpc('league',{scope:'global',period:'year'}));
denied(await client().rpc('game_start',{mission:'PLE-01'}));
denied(await a.rpc('game_start',{mission:'fake'}));
const game=ok(await a.rpc('game_start',{mission:'PLE-01'}));
const action={game,choice:'volume',seq:1};
denied(await b.rpc('game_action',action));
denied(await b.rpc('game_finish',{game,action_count:0}));
denied(await a.rpc('game_action',{...action,choice:'main'}));
denied(await a.rpc('game_action',{...action,seq:2}));
denied(await a.from('attempts').insert({xp:100,user_id:u}));
denied(await a.from('attempts').update({xp:100}).eq('id',game));
denied(await a.rpc('game_finish',{game,action_count:0,xp:100}));
ok(await a.rpc('game_action',action));
ok(await a.rpc('game_action',action));
ok(await a.rpc('game_action',{game,choice:'puncture',seq:2}));
ok(await a.rpc('game_finish',{game,action_count:2}));
assert.equal(ok(await a.from('attempts').select().single()).xp,0);
assert.deepEqual(ok(await b.from('attempts').select()),[]);
denied(await a.rpc('game_action',{game,seq:3,choice:'volume'}));
for(const choices of [[],['volume'],['conditional'],['oxygen_therapy','antipyretic_therapy']]){
 const game=ok(await a.rpc('game_start',{mission:choices.length===2?'caso_resp_001':'PLE-01'}));
 for(const [i,choice] of choices.entries())ok(await a.rpc('game_action',{game,choice,seq:i+1}));
 for(const r of await Promise.all([1,2].map(()=>a.rpc('game_finish',{game,action_count:choices.length}))))ok(r);
}
for(const scope of ['global','school','campus']) for(const period of ['month','year']){
 const board=ok(await a.rpc('league',{period,scope}));
 assert.equal(board.find(row=>row.mine).points,167);
 assert.ok(!board.some(r=>r.handle===prefix+'1'));
 assert.deepEqual(Object.keys(board[0]).sort(),['handle','mine','place','points']);
}
ok(await other.auth.signInWithPassword(credentials(0)));
assert.deepEqual(ok(await other.from('attempts').select('xp').order('started_at')).map(r=>r.xp),[0,0,100,100,67]);
ok(await b.rpc('profile_save',{firstname:'Prueba',lastname:'Local',handle:prefix+'1',school:'barcelo',site:'La Rioja',portrait:1,opt_in:true}));
const places=async()=>ok(await b.rpc('league',{scope:'campus',period:'month'}));
const mine=async()=>(await places()).find(r=>r.mine);
async function play(choices){
 const game=ok(await b.rpc('game_start',{mission:choices.length===1?'PLE-01':'caso_resp_001'}));
 for(const [i,choice] of choices.entries())ok(await b.rpc('game_action',{game,seq:i+1,choice}));
 ok(await b.rpc('game_finish',{game,action_count:choices.length}));
}
await play(['volume']);
const prior=await mine();
await play(['oxygen_therapy','antipyretic_therapy']);
const tie=await mine();
assert.equal(tie.points,167);
assert.equal(tie.place,(await places()).find(r=>r.handle===prefix+'0').place);
assert.ok(tie.place<prior.place);
await play(['oxygen_therapy','antipyretic_therapy','antibiotic_therapy']);
assert.equal((await mine()).points,200);
const token=(await a.auth.getSession()).data.session.access_token;
ok(await a.auth.signOut({scope:'local'}));
assert.equal((await a.auth.getSession()).data.session,null);
const revoked=await fetch(url+'/rest/v1/rpc/game_start',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({mission:'PLE-01'})});
assert.ok(!revoked.ok);
ok(await other.rpc('erase_student'));
ok(await b.rpc('erase_student'));
denied(await a.auth.signInWithPassword(credentials(0)));
console.log('OK: Auth, profiles, RLS, game ownership, forged scores, replay, 6 rankings, second session, logout and deletion');
