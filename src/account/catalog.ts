import {valid,type Catalog} from './play';
import type {Result} from './backend';

export const filters={text:'',system:'',year:'',state:'',level:''};
const themes:Record<string,string>={
  caso:'infección respiratoria tos fiebre neumonía',
  PLE:'pleura líquido pleural derrame', EPI:'intersticio enfermedad intersticial disnea',
  SIN:'desmayo síncope pérdida de conciencia', PAN:'dolor abdominal páncreas pancreatitis',
  ACV:'focalidad déficit neurológico accidente cerebrovascular acv'
};
const normalize=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
export const year=(level:string)=>level==='Inicial'?'3.º':level==='Intermedio'?'4.º':'5.º o posterior';

export function matchCases<T extends Catalog[number]&{difficulty:string}>(catalog:T[],rows:Result[],f:typeof filters){
  const played=rows.filter(valid);
  return catalog.filter(c=>{
    const title=normalize(c.title+' '+c.system+' '+(themes[c.id.split(/[-_]/)[0]]??''));
    if(!normalize(f.text).split(/\s+/).every(word=>title.includes(word))||
      (f.system&&c.system!==f.system)||(f.level&&c.difficulty!==f.level)||(f.year&&year(c.difficulty)!==f.year))return false;
    const attempts=played.filter(r=>r.case_id===c.id);
    const complete=attempts.some(r=>r.passed===r.criteria);
    switch(f.state){
      case 'Pendiente':return attempts.length===0;
      case 'Jugado':return attempts.length>0;
      case 'Completado':return complete;
      case 'Por reforzar':return attempts.length>0&&!complete;
      default:return true;
    }
  });
}
