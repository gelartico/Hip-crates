import {service} from './service';
declare const BUILD_SECRET:string;
const expanded=process.env.VERCEL_GIT_COMMIT_REF==='preview/expansion-clinica';
const run=service(Buffer.from(BUILD_SECRET,'hex'),undefined,expanded?13:4);
export default function handler(req:Parameters<typeof run>[0],res:Parameters<typeof run>[1]){
  if(process.env.VERCEL_ENV!=='preview'||(!expanded&&process.env.VERCEL_GIT_COMMIT_REF!=='preview/razonamiento-v2')){
    res.statusCode=404;res.end();return;
  }
  return run(req,res);
}
