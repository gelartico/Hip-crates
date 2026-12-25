import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import type {IncomingMessage,ServerResponse} from 'node:http';
import {bank} from './bank';
import {act,grade,scenario,start,type State} from './engine';

type Result=ReturnType<typeof grade>;
type LocalStore={actor:(req:IncomingMessage)=>Promise<string>;save:(s:State,r:Result)=>Promise<void>};

// An opaque, authenticated snapshot travels with the review session. No free
// text, solutions, aliases, or profile fields. The build key is server-only.
export function service(key:Buffer,local?:LocalStore,limit=13){
  function seal(state:State){
    const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
    const bytes=Buffer.concat([cipher.update(JSON.stringify(state)),cipher.final()]);
    return Buffer.concat([iv,cipher.getAuthTag(),bytes]).toString('base64url');
  }
  function open(token:string):State{
    const b=Buffer.from(token,'base64url');
    const decipher=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));
    decipher.setAuthTag(b.subarray(12,28));
    return JSON.parse(Buffer.concat([decipher.update(b.subarray(28)),decipher.final()]).toString());
  }
  return async(req:IncomingMessage&{body?:any},res:ServerResponse)=>{
    res.setHeader('Cache-Control','private, no-store');
    res.setHeader('Content-Type','application/json');
    const send=(body:unknown,status=200)=>{res.statusCode=status;res.end(JSON.stringify(body))};
    try{
      if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return send({},405);
      const body=req.body;
      if(!body||JSON.stringify(body).length>12000)throw Error();
      const {op,token,id,delivery}=body;
      const fields=op==='menu'?['op']:op==='start'?['op','id']:op==='submit'?['op','token','delivery']:['op','token','id'];
      if(Object.keys(body).some(k=>!fields.includes(k)))throw Error();
      if(op==='menu')return send(bank.slice(0,limit).map(({card:{key,title,system,level}})=>({key,title,system,level})));
      const owner=local?await local.actor(req):'review';
      const s=op==='start'?start(id,owner):open(token);
      if(s.key>limit||s.owner!==owner)throw Error();
      const c=scenario(s);
      if(op==='start')return send({token:seal(s),card:c.card});
      if(op==='submit'){
        if(!delivery||Object.keys(delivery).sort().join()!=='anchor,differential,interpretation,primary')throw Error();
        const result=grade(s,delivery);
        if(local)await local.save(s,result);
        return send({result});
      }
      const response=act(s,op,id);
      return send({token:seal(s),...response});
    }catch(e){
      if(e instanceof Error&&e.message==='conflict')return send({conflict:true},409);
      return send({error:'Solicitud no disponible.'},400);
    }
  };
}
