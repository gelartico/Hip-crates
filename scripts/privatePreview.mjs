// Owner-only Cloud preview. Keep the disposable backend on loopback.
import http from 'node:http';
http.createServer((req,res)=>{
  if(!/^\/(?!\/)/.test(req.url))return res.writeHead(400).end();
  const headers={...req.headers};
  delete headers.cookie;
  for(const k of Object.keys(headers))if(k.startsWith('x-'))delete headers[k];
  const r=http.request({hostname:'127.0.0.1',port:4170,path:req.url,method:req.method,headers},out=>{
    res.writeHead(out.statusCode,out.headers);out.pipe(res);
  });
  r.on('error',()=>res.writeHead(503,{'content-type':'text/plain; charset=utf-8'}).end('Laboratorio local en pausa.'));
  req.pipe(r);
}).listen(3000,'0.0.0.0');
