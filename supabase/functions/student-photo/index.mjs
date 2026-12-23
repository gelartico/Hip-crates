import {createClient} from 'npm:@supabase/supabase-js@2.99.1';
import jpeg from 'npm:jpeg-js@0.4.4';
const bucket='student-photos', limit=100_000;
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const baseHeaders={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const reply=(status,body=null,extra={})=>new Response(body,{status,headers:{...baseHeaders,...extra}});
const named=(name,key)=>{try{return JSON.parse(Deno.env.get(name)||'{}')[key]}catch{return undefined}};
async function pixels(req){
  if(req.headers.get('content-type')!=='application/octet-stream'||Number(req.headers.get('content-length'))>limit||!req.body)return;
  const reader=req.body.getReader(), data=new Uint8Array(limit);
  let size=0;
  try{
    for(;;){const {done,value}=await reader.read();if(done)break;
      if(size+value.length>limit){await reader.cancel();return}
      data.set(value,size);size+=value.length;
    }
  }finally{reader.releaseLock()}
  if(size<2||data[0]!==255||data[1]!==216)return;
  const decoded=jpeg.decode(data.subarray(0,size),{tolerantDecoding:false,maxResolutionInMP:0.07,maxMemoryUsageInMB:16});
  if(!decoded.width||decoded.width!==decoded.height||decoded.width>256)return;
  const encoded=jpeg.encode(decoded,90).data;
  if(encoded.length<=limit)return new Uint8Array(encoded);
}
Deno.serve(async req=>{
  const authorization=req.headers.get('authorization');
  if(!authorization?.startsWith('Bearer '))return reply(401);
  const url=Deno.env.get('SUPABASE_URL');
  const key=named('SUPABASE_PUBLISHABLE_KEYS','default')||Deno.env.get('SUPABASE_ANON_KEY');
  const secret=named('SUPABASE_SECRET_KEYS','hipocrates_photos')||named('SUPABASE_SECRET_KEYS','default')||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!key||!secret)return reply(503);
  const auth={persistSession:false,autoRefreshToken:false,detectSessionInUrl:false};
  const user=createClient(url,key,{auth,global:{headers:{Authorization:authorization}}});
  const admin=createClient(url,secret,{auth});
  try{
    const verified=await user.auth.getUser(authorization.slice(7));
    if(verified.error||!verified.data.user)return reply(401);
    const {data:id,error}=await user.rpc('photo_actor');
    if(error||!id||id!==verified.data.user.id)return reply(401);
    const query=new URL(req.url).searchParams,revision=query.get('revision');
    if(revision!==null&&!uuid.test(revision))return reply(400);
    const store=admin.storage.from(bucket);
    if(req.method==='GET'){
      if(!revision)return reply(400);
      const {data:rows,error}=await user.rpc('league_faces',{period:query.get('period'),scope:query.get('scope')});
      if(error||!rows?.some(r=>r.revision===revision))return reply(403);
      const owner=async()=> (await admin.rpc('photo_owner_id',{revision})).data;
      const target=await owner();
      if(!target)return reply(404);
      const file=await store.download(target+'.jpg',{},{cache:'no-store'});
      if(!file.data||await owner()!==target)return reply(404);
      return reply(200,await file.data.arrayBuffer(),{'Content-Type':'image/jpeg'});
    }
    if(req.method!=='PUT'&&req.method!=='DELETE')return reply(405);
    const clean=req.method==='PUT'?await pixels(req).catch(()=>undefined):undefined;
    if(req.method==='PUT'&&!clean)return reply(415);
    const {data:job,error:locked}=await admin.rpc('photo_begin',{student_id:id,expected:revision});
    if(locked||!job)return reply(409);
    let ok=false;
    try{
      const path=id+'.jpg';
      const change=clean?await store.upload(path,clean,{contentType:'image/jpeg',cacheControl:'0',upsert:true}):await store.remove([path]);
      ok=!change.error;
    }finally{
      const {error}=await admin.rpc('photo_finish',{student_id:id,job,revision:ok?(clean?job:null):revision});
      if(error)throw error;
    }
    return reply(ok?204:503);
  }catch{return reply(503)}
});
