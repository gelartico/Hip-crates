import assert from 'node:assert/strict';
import {test} from 'node:test';
import {modeFor} from '../scripts/buildMode';
import {filters,matchCases} from '../src/account/catalog';
import type {Result} from '../src/account/backend';
import {bank,validateBank} from '../pilot/bank';
import {converse} from '../pilot/dialogue';
import {act,grade,start} from '../pilot/engine';
import {tracing} from '../pilot/tracings';

test('Catálogo filtrado, mejor intento y estados sin entregas vacías',()=>{
  const list=['PLE-01','PLE-02','SIN-01'].map((id,i)=>({id,title:'A',system:i===2?'Cardiovascular':'Respiratorio',difficulty:i===1?'Intermedio':'Inicial'}));
  const attempts=list.map(({id},i)=>({case_id:id,passed:i===0?1:0,criteria:1,outcome:i===2?'sin responder':'acertada'})) as Result[];
  const match=(f:Partial<typeof filters>)=>matchCases(list,attempts,{...filters,...f}).map(c=>c.id);
  assert.deepEqual(match({state:'Pendiente'}),['SIN-01']);
  assert.deepEqual(match({text:'SIncope'}),['SIN-01']);
  assert.deepEqual(match({state:'Jugado',system:'Respiratorio'}),['PLE-01','PLE-02']);
  assert.deepEqual(match({state:'Completado'}),['PLE-01']);
  assert.deepEqual(match({state:'Por reforzar',year:'4.º',text:'pleura'}),['PLE-02']);
  assert.deepEqual(match({level:'Avanzado'}),[]);
});
test('Rama separada y modo seguro',()=>{
  const env={VERCEL_GIT_REPO_OWNER:'gelartico',VERCEL_GIT_REPO_SLUG:'Hip-crates',VERCEL_PROJECT_ID:'prj_QAx75avspOU8EZoGQCzWNzmwcYBg',VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'preview/expansion-clinica'};
  assert.ok(!modeFor('expansion',{...env,VERCEL_PROJECT_ID:'other'}).pilot);
  assert.deepEqual(modeFor('local-accounts',env),{pilot:true,beta:false,legacy:false,local:false});
  assert.ok(!Object.values(modeFor('expansion',{...env,VERCEL_ENV:'production'})).some(Boolean));
  assert.ok(modeFor('local-accounts',{TEST_SUPABASE_URL:'http://127.0.0.1:5415',TEST_ANON_KEY:'test'}).beta);
});
test('Trece rúbricas, identificadores y dependencias verificables',()=>{
  validateBank(bank);
  assert.equal(bank.length,13);
  assert.throws(()=>validateBank([...bank,bank[0]]));
  const additions=bank.slice(4);
  for(const system of new Set(additions.map(c=>c.system))){
    assert.deepEqual(additions.filter(c=>c.system===system).map(c=>c.level),['Inicial','Intermedio','Avanzado']);
  }
  const empty={primary:'',differential:'',anchor:'',interpretation:''};
  for(const c of additions){
    const s=start(c.card.key);
    for(const [id] of Object.entries(c.requires))assert.throws(()=>act(s,'apply',id));
    for(const study of c.studies)if(study.needs)assert.throws(()=>act(s,'order',study.id));
    act(s,'order','optional');
    assert.match(act(s,'read','optional').text,/No consta/);
    const result=grade(s,empty);
    assert.equal(result.total,0);
    assert.ok(!('xp' in result));
    for(const row of result.groups.flatMap(g=>g.items))assert.ok(row.source.includes(c.source)&&row.why);
  }
});
test('Preguntas libres, sin datos ajenos ni atribuir negaciones',()=>{
  const cases=[
    ['¿Se le va para el brazo?','radiation'],['¿Se agita usted?','associated'],['¿Transpiró con el mareo?','autonomic'],
    ['¿Usa remedios?','drugs'],['¿Tuvo bomitos?','vomit'],['¿Qué le hicieron al internarlo?','prior'],
    ['¿Le molestan los ruidos?','associated'],['¿Le lagrimea el ojo?','eye'],['¿Ve doble?','vision']];
  for(const [i,[q,id]] of cases.entries()){
    const c=bank[i+4], r=converse(c,q);
    assert.deepEqual(r.ids,[id],q);
    assert.equal(r.text,c.facts.find(f=>f.id===id)?.reply);
    assert.equal(converse(c,'¿Tiene alergias?',r.context).ids.length,0);
  }
});
test('Cuatro fragmentos únicos solo tras la lectura y solo en los ECG correspondientes',()=>{
  const signals=new Set<string>();
  for(const c of bank.slice(4)){
    for(const st of c.studies){
      const image=tracing(c.id,st.id);
      if(st.category!=='Electrocardiografía'){assert.ok(!image);continue}
      assert.ok(image?.src.startsWith('data:image/svg+xml;base64,'));
      assert.deepEqual(image,st.image);
      signals.add(st.image!.src);
    }
  }
  assert.equal(signals.size,4);
});
