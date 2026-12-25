// QA only. No deployment imports this listener. Cookies and portal credentials
// never go to the local Auth/PostgREST/Storage processes.
import express from 'express';
import http from 'node:http';
import photo from '../api/photo';
if(process.env.VERCEL||process.env.VERCEL_ENV||process.env.TEST_SUPABASE_URL!=='http://127.0.0.1:5415')throw Error('Local QA only');
const app=express();
app.all('/api/photo',photo);
app.use((req,res,next)=>{
  if(!/^\/(auth|rest|storage)\/v1\//.test(req.url))return next();
  const keep=['authorization','apikey','content-type','accept','prefer','range','range-unit','content-length','x-supabase-api-version'];
  const headers=Object.fromEntries(keep.filter(k=>req.headers[k]).map(k=>[k,req.headers[k]]));
  const r=http.request({host:'127.0.0.1',port:5415,path:req.url,headers,method:req.method},out=>{
    res.status(out.statusCode??502);
    for(const k of ['content-type','content-range','content-length'])if(out.headers[k])res.setHeader(k,out.headers[k]!);
    res.setHeader('Cache-Control','no-store');
    out.pipe(res);
  });
  r.on('error',()=>{res.status(503).end()});
  req.pipe(r);
});
app.use(express.static('build/account'));
app.listen(4170,'127.0.0.1');
