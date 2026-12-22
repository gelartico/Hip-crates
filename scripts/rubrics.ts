import { CLINICAL_CASES } from '../src/data/cases';
import { respiratoryBank } from '../src/data/drafts/respiratory';
import { approvedBank } from '../src/data/drafts/approved';

const original = CLINICAL_CASES.find(c=>c.id==='caso_resp_001')!;
const cases = [{patient:original,scene:undefined},...respiratoryBank(),...approvedBank()];
const sql = (v:string) => "'"+v.replaceAll("'","''")+"'";
const array = (ids:string[]) => 'array['+ids.map(sql).join(',')+']';
export const migration = 'insert into hip_private.rubrics(case_id,version,system_id,cumulative,options,accepted) values\n'+cases.map(({patient:p,scene})=>{
  const ids = p.ordenes_disponibles.estudios.flatMap(o=>o.actionId?[o.actionId]:[]);
  const accepted = scene?.provisional.accepted ?? p.expectedActions.filter(x=>x.isMandatory&&x.isCorrect).map(x=>x.id);
  return '('+[sql(p.id),sql('831a815-v1'),sql(p.clinicalModule!),!scene,array(ids),array(accepted)].join(',')+')';
}).join(',\n')+';\n';
