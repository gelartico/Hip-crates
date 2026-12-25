import {randomUUID} from 'node:crypto';
import {bank,weights,names,version,type Case} from './bank';
import {converse} from './dialogue';
import type {Context} from '../src/interview/answer';

type Group=keyof typeof weights;
type Row={source:string;group:Group;title:string;why:string;points:number;earned:number;options:string[]};
export type State={id:string;key:number;owner:string;version:string;expires:number;events:string[];context?:Context};
export type Delivery={primary:string;differential:string;anchor:string;interpretation:string};
export function start(key:number,owner='review'):State{
  if(!bank.some(c=>c.card.key===key))throw Error();
  return {key,id:randomUUID(),owner,version,expires:Date.now()+4*3600000,events:[]};
}
export function scenario(state:State){
  const c=bank.find(c=>c.card.key===state.key);
  if(!c||state.version!==version||state.expires<Date.now())throw Error();
  return c;
}
const ids=(state:State,key:string)=>state.events.filter(e=>e.startsWith(key+':')).map(e=>e.split(':')[1]);
export function active(state:State){
  const plans=new Set<string>();
  for(const e of state.events){
    const [type,id]=e.split(':');
    if(type==='apply')plans.add(id);
    if(type==='withdraw')plans.delete(id);
  }
  return [...plans];
}
export type Step='question'|'exam'|'order'|'read'|'apply'|'withdraw';
export function act(s:State,type:Step,id:string){
  const c=scenario(s);
  if(!['question','exam','order','read','apply','withdraw'].includes(type))throw Error();
  if(typeof id!=='string'||!id.trim()||id.length>360||s.events.length>=160)throw Error();
  const mark=(k:string,x:string)=>{
    if(!s.events.includes(k+':'+x))s.events.push(k+':'+x);
  };
  if(type==='question'){
    const r=converse(c,id,s.context);
    s.context=r.context;
    r.ids.forEach(i=>mark('ask',i));
    return {text:r.text};
  }
  if(type==='exam'){
    const exam=c.exam.find(x=>x.id===id);
    if(!exam)throw Error();
    mark(type,id);
    return {text:exam.finding,options:c.interpretation.options};
  }
  if(type==='order'||type==='read'){
    if(id==='optional'&&c.card.optional){
      if(type==='read'&&!ids(s,'order').includes(id))throw Error();
      mark(type,id);
      return {text:type==='order'?'Solicitud registrada.':'No consta un informe para esta solicitud. No se puede inferir un hallazgo.',unavailable:true};
    }
    const test=c.studies.find(x=>x.id===id);
    if(!test||test.needs&&!ids(s,'read').includes(test.needs))throw Error();
    if(type==='order'){mark(type,id);return {text:'Resultado disponible para revisar.'}}
    if(!ids(s,'order').includes(id))throw Error();
    mark(type,id);
    return {text:test.report,table:test.table,image:test.image};
  }
  if(!Object.hasOwn(c.measures,id))throw Error();
  const current=active(s);
  if(type==='withdraw'){
    if(!current.includes(id))throw Error();
    s.events.push(type+':'+id);
    return {text:'Registro corregido. La medida queda fuera de la entrega.'};
  }
  if(type!=='apply'||current.includes(id))throw Error();
  if(c.incompatible.some(group=>group.includes(id)&&current.some(k=>group.includes(k))))throw Error('conflict');
  if(c.requires[id]&&!ids(s,'read').includes(c.requires[id]))throw Error();
  s.events.push(type+':'+id);
  return {text:'Medida registrada en la simulación.'};
}

function canonical(s:string){
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/[^a-z0-9]+/g,' ').trim().replace(/^(?:posible |probable |sospecha de |compatible con )/,'')
    .replace(/^(?:un |una )/,'').replace(/\baccidente cerebrovascular\b/g,'acv');
}
function match(answer:string,aliases:string[]){
  if(typeof answer!=='string'||answer.length>160)throw Error();
  const key=canonical(answer);
  return aliases.some(a=>canonical(a)===key);
}

export function grade(state:State,d:Delivery){
  const c=scenario(state),rows:Row[]=[],applied=active(state),reads=ids(state,'read');
  if(typeof d.anchor!=='string'||(d.anchor&&(!reads.includes(d.anchor)||!c.studies.some(t=>t.id===d.anchor))))throw Error();
  function add(group:Group,points:number,ok:boolean,title:string,why:string,options:string[]=[]){
    rows.push({source:c.source+' · '+c.guide[0],group,title,why,points,earned:ok?points:0,options});
  }
  for(const f of c.facts)add('ask',f.points,ids(state,'ask').includes(f.id),f.prompt,f.why);
  for(const e of c.exam)add('exam',e.points,ids(state,'exam').includes(e.id),e.label,e.why);
  const assessment=c.interpretation;
  if(typeof d.interpretation!=='string'||(d.interpretation&&(!ids(state,'exam').length||!assessment.options.includes(d.interpretation))))throw Error();
  add('exam',9,d.interpretation===assessment.options[assessment.correct],'Interpretar el examen',assessment.why,[assessment.options[assessment.correct]]);
  for(const [points,id,title,why] of c.evidence){
    const weight=id===c.priority?4:points;
    add('study',weight,reads.includes(id),title,why);
    if(points>weight)add('study',points-weight,d.anchor===id,'Priorizar el estudio decisivo',why,[c.studies.find(x=>x.id===id)!.label]);
  }
  add('reason',14,match(d.primary,c.diagnosis),'Hipótesis principal',c.reason,c.diagnosis);
  add('reason',6,match(d.differential,c.differential),'Diferencial crítico',c.reason,c.differential);
  for(const [points,keys,title,why] of c.care){
    const alternatives=keys.split('|');
    add('care',points,alternatives.some(k=>applied.includes(k)),title,why,alternatives.map(k=>c.measures[k]));
  }
  const groups=(Object.keys(weights) as Group[]).map(key=>{
    const items=rows.filter(r=>r.group===key),max=weights[key];
    if(items.reduce((a,r)=>a+r.points,0)!==max)throw Error();
    const earned=items.reduce((a,r)=>a+r.earned,0);
    return {key,title:names[key],max,earned,percent:Math.round(100*earned/max),items};
  });
  const total=groups.reduce((n,g)=>n+g.earned,0);
  const flags=applied.filter(k=>Object.hasOwn(c.critical,k)).map(k=>({action:c.measures[k],reason:c.critical[k]}));
  return {caseId:c.id,version,total,groups,flags,outcome:c.outcome,pearl:c.pearl,guide:c.guide,source:c.source,conflict:c.conflict,
    applied:applied.map(k=>c.measures[k]),criticalOmissions:rows.filter(r=>r.group==='care'&&!r.earned).map(r=>r.title)};
}

export function faculty(c:Case){
  return {...grade(start(c.card.key),{primary:'',differential:'',anchor:'',interpretation:''}),
    facts:c.facts,exam:c.exam,studies:c.studies,unknown:c.unknown,errors:c.critical,measures:c.measures};
}
