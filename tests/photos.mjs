// Requires a disposable local Auth + PostgREST + Storage stack with migrations
// and the API handler running on loopback. Never run against deployed data.
import {createClient} from '@supabase/supabase-js';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import jpeg from 'jpeg-js';

const url=process.env.TEST_SUPABASE_URL;
assert.equal(new URL(url).hostname,'127.0.0.1');
const create=(key=process.env.TEST_ANON_KEY)=>createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const bucket=c=>c.storage.from('student-photos');
const admin=create(process.env.SUPABASE_SERVICE_ROLE_KEY);
const ok=({data,error})=>{assert.ifError(error);return data};
const denied=({error})=>assert.ok(error,'expected access denied');
const prefix='pic'+randomUUID().slice(0,8);
async function setup(index){
  const c=create(),alias=prefix+index;
  const {user,session}=ok(await c.auth.signUp({email:alias+'@example.com',password:prefix+'-local87'}));
  const save=async opt_in=>ok(await c.rpc('profile_save',{firstname:'Test',lastname:'Local',handle:alias,
    portrait:index,school:'uba',site:null,opt_in}));
  await save(true);
  const game=ok(await c.rpc('game_start',{mission:'PLE-01'}));
  ok(await c.rpc('game_action',{game,choice:'volume',seq:1}));
  ok(await c.rpc('game_finish',{game,action_count:1}));
  const profile=async()=>ok(await c.from('students').select().single());
  function api(method,revision,body){
    const q=new URLSearchParams({period:'month',scope:'global'});
    if(revision)q.set('revision',revision);
    return fetch('http://127.0.0.1:4170/api/photo?'+q,{method,body,
      headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/octet-stream'}});
  }
  return {c,api,save,profile,id:user.id,alias};
}
const [a,b]=await Promise.all([setup(1),setup(2)]);
const path=a.id+'.jpg';
const count=async()=>ok(await bucket(admin).list('',{search:a.id})).length;
const dir=async()=>ok(await b.c.rpc('league_faces',{period:'month',scope:'global'})).find(r=>r.handle===a.alias);
const share=async(revision,visible)=>ok(await a.c.rpc('share_photo',{revision,visible}));
const image=(w,h,n)=>jpeg.encode({width:w,height:h,data:Buffer.alloc(w*h*4,n),comments:['not for storage']}).data;
const photo=image(256,256,43);
try{
  assert.equal((await fetch('http://127.0.0.1:4170/api/photo')).status,401);
  const config=ok(await admin.storage.getBucket('student-photos'));
  assert.equal(config.public,false);
  assert.equal(Number(config.file_size_limit),100000);
  assert.deepEqual(config.allowed_mime_types,['image/jpeg']);
  assert.equal((await a.profile()).photo_revision,null);
  assert.equal((await dir()).avatar,1);
  for(const bad of [Buffer.from('<svg/>'),image(256,120,13),image(257,257,0),Buffer.alloc(100001),photo.subarray(0,80)]){
    assert.equal((await a.api('PUT',null,bad)).status,415);
  }
  assert.equal((await a.api('PUT',null,photo)).status,204);
  const rev=(await a.profile()).photo_revision;
  assert.ok(rev);
  assert.equal(await count(),1);
  assert.equal((await dir()).revision,null);
  const stored=Buffer.from(await ok(await bucket(a.c).download(path)).arrayBuffer());
  assert.ok(stored.length<=100000&&!stored.includes('not for storage'));
  assert.equal(jpeg.decode(stored).width,256);
  denied(await bucket(a.c).upload(path,photo,{upsert:true,contentType:'image/jpeg'}));
  denied(await bucket(b.c).download(path));
  denied(await bucket(b.c).createSignedUrl(path,100));
  denied(await bucket(b.c).upload(path,photo,{upsert:true,contentType:'image/jpeg'}));
  denied(await bucket(create()).download(path));
  await bucket(b.c).remove([path]);
  assert.equal(await count(),1);
  denied(await b.c.rpc('photo_begin',{student_id:a.id,expected:rev}));
  denied(await b.c.rpc('photo_owner_id',{revision:rev}));
  denied(await b.c.rpc('share_photo',{revision:rev,visible:true}));
  denied(await a.c.rpc('erase_student'));
  assert.equal((await b.api('GET',rev)).status,403);
  await share(rev,true);
  assert.deepEqual(await dir(),{handle:a.alias,avatar:1,revision:rev});
  const read=await b.api('GET',rev);
  assert.equal(read.status,200);
  assert.match(read.headers.get('cache-control'),/no-store/);
  assert.deepEqual(Buffer.from(await read.arrayBuffer()),stored);
  denied(await bucket(b.c).download(path));
  await b.save(false);
  assert.equal((await b.api('GET',rev)).status,403);
  await b.save(true);
  await share(rev,false);
  assert.equal((await b.api('GET',rev)).status,403);
  await share(rev,true);
  await a.save(false);
  assert.equal(await dir(),undefined);
  await a.save(true);
  assert.equal((await dir()).revision,null);
  await share(rev,true);
  assert.equal((await a.api('PUT',rev,image(80,80,218))).status,204);
  const next=(await a.profile()).photo_revision;
  assert.notEqual(next,rev);
  assert.equal((await dir()).revision,null);
  assert.equal((await b.api('GET',rev)).status,403);
  assert.equal((await a.api('DELETE',rev)).status,409);
  assert.equal(await count(),1);
  assert.equal((await a.api('DELETE',next)).status,204);
  assert.equal(await count(),0);
  assert.equal((await a.profile()).photo_revision,null);
  assert.equal(ok(await a.c.from('attempts').select().single()).xp,100);
  assert.equal((await a.profile()).avatar,1);
  console.log('OK two users, validation, privacy, ranking opt-in/out, stale revisions, replacement, erasure, XP');
}finally{
  for(const student of [a,b]){
    const rev=(await student.profile()).photo_revision;
    if(rev)await student.api('DELETE',rev);
    ok(await student.c.rpc('erase_student'));
  }
}
