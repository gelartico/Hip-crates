// Explicit local QA harness. Never imported by Vercel or the student app.
import express from 'express';
import {randomBytes} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import {service} from './service';
import {scenario} from './engine';

const url=process.env.TEST_SUPABASE_URL;
if(process.env.VERCEL||!url||new URL(url).hostname!=='127.0.0.1')throw Error('Loopback only');
const admin=createClient(url,process.env.SUPABASE_SERVICE_ROLE_KEY!);
const key=randomBytes(32);
const app=express();
app.use(express.json({limit:'16kb'}));
app.post('/api/pilot',service(key));
app.post('/local/submit',service(key,{
  async actor(req){
    const Authorization=req.headers.authorization;
    if(!Authorization)throw Error();
    const c=createClient(url,process.env.TEST_ANON_KEY!,{global:{headers:{Authorization}}});
    const {data,error}=await c.rpc('pilot_session');
    if(error||!data)throw Error();
    return data;
  },
  async save(s,result){
    const row={id:s.id,user_id:s.owner,case_id:scenario(s).id,version:s.version,events:s.events,
      ...Object.fromEntries(result.groups.map((g,i)=>[['anamnesis','exam','studies','reasoning','care'][i],g.earned]))};
    const {error}=await admin.from('pilot_attempts').insert(row);
    if(error){
      if(error.code!=='23505')throw Error();
      const {data}=await admin.from('pilot_attempts').select().eq('id',s.id).eq('user_id',s.owner).single();
      if(!data||Object.entries(row).some(([k,v])=>JSON.stringify(v)!==JSON.stringify(data[k])))throw Error();
    }
  }
},4));
app.use(express.static('build/pilot'));
app.listen(4193,'127.0.0.1');
