import {service} from './service';
declare const BUILD_SECRET:string;
const run=service(Buffer.from(BUILD_SECRET,'hex'));
export default function handler(req:Parameters<typeof run>[0],res:Parameters<typeof run>[1]){
  if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='preview/razonamiento-v2'){
    res.statusCode=404;res.end();return;
  }
  return run(req,res);
}
