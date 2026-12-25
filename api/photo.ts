import type {IncomingMessage, ServerResponse} from 'node:http';
import {createClient} from '@supabase/supabase-js';
import jpeg from 'jpeg-js';

const bucket='student-photos';
const limit=100_000;
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

// Accept only the small JPEG produced by the cropper. Re-encode pixels alone:
// even hand-crafted uploads cannot store EXIF, comments or appended payloads.
async function pixels(req:IncomingMessage & {body?:unknown}){
  if(req.headers['content-type']!=='application/octet-stream'||Number(req.headers['content-length'])>limit)return;
  let bytes=req.body;
  if(bytes===undefined){
    const chunks:Buffer[]=[];
    let size=0;
    for await (const chunk of req){
      size+=chunk.length;
      if(size>limit)return;
      chunks.push(chunk);
    }
    bytes=Buffer.concat(chunks);
  }
  if(!Buffer.isBuffer(bytes)||bytes.length>limit||bytes.readUInt16BE()!==0xffd8)return;
  const {data,width,height}=jpeg.decode(bytes,{tolerantDecoding:false,maxResolutionInMP:0.07,maxMemoryUsageInMB:16});
  if(!width||width!==height||width>256)return;
  const encoded=jpeg.encode({data,width,height},90).data;
  if(encoded.length<=limit)return encoded;
}

// Only this server route holds the service key. The browser never supplies
// an object path, student id or arbitrary Storage operation.
export default async function photo(req:IncomingMessage,res:ServerResponse){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  const end=(status:number)=>{res.statusCode=status;res.end()};
  const local=!process.env.VERCEL&&!process.env.VERCEL_ENV&&process.env.TEST_SUPABASE_URL==='http://127.0.0.1:5415';
  const legacy=process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='preview/cuentas-progreso'
    &&process.env.VERCEL_PROJECT_ID==='prj_QAx75avspOU8EZoGQCzWNzmwcYBg'
    &&process.env.VERCEL_GIT_REPO_OWNER==='gelartico'&&process.env.VERCEL_GIT_REPO_SLUG==='Hip-crates';
  if(!local&&!legacy)return end(503);
  const url=local?process.env.TEST_SUPABASE_URL:process.env.VITE_SUPABASE_URL;
  const key=local?process.env.TEST_ANON_KEY:process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const secret=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key||!secret)return end(503);
  const authorization=req.headers.authorization;
  if(!authorization?.startsWith('Bearer '))return end(401);
  const auth={persistSession:false,autoRefreshToken:false,detectSessionInUrl:false};
  const user=createClient(url,key,{auth,global:{headers:{Authorization:authorization}}});
  const admin=createClient(url,secret,{auth});
  const store=admin.storage.from(bucket);
  try{
    // PostgREST validates the signature and actor() checks the live session.
    const {data:id,error}=await user.rpc('photo_actor');
    if(error||!id)return end(401);
    const query=new URL(req.url!,'http://local').searchParams;
    const revision=query.get('revision');
    if(revision!==null&&!uuid.test(revision))return end(400);
    if(req.method==='GET'){
      if(!revision)return end(400);
      const {data:rows,error}=await user.rpc('league_faces',{period:query.get('period'),scope:query.get('scope')});
      if(error||!rows?.some((r:{revision:string})=>r.revision===revision))return end(403);
      const owner=async()=> (await admin.rpc('photo_owner_id',{revision})).data;
      const target=await owner();
      if(!target)return end(404);
      const file=await store.download(target+'.jpg',{},{cache:'no-store'});
      // A replacement or revocation during download invalidates this request.
      if(!file.data||await owner()!==target)return end(404);
      res.setHeader('Content-Type','image/jpeg');
      res.end(Buffer.from(await file.data.arrayBuffer()));
      return;
    }
    if(req.method!=='PUT'&&req.method!=='DELETE')return end(405);
    const clean=req.method==='PUT'?await pixels(req).catch(()=>undefined):undefined;
    if(req.method==='PUT'&&!clean)return end(415);
    const {data:job,error:locked}=await admin.rpc('photo_begin',{student_id:id,expected:revision});
    if(locked||!job)return end(409);
    let ok=false;
    try{
      const path=id+'.jpg';
      const change=clean?await store.upload(path,clean,{contentType:'image/jpeg',cacheControl:'0',upsert:true})
        :await store.remove([path]);
      ok=!change.error;
    }finally{
      const {error}=await admin.rpc('photo_finish',{student_id:id,job,revision:ok?(clean?job:null):revision});
      if(error)throw error;
    }
    return end(ok?204:503);
  }catch{return end(503)}
}
