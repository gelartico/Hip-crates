import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {bank,version} from '../../pilot/bank';
function js(dir:string){
  const root=dir+'/assets/';
  const files=readdirSync(root);
  assert.ok(!files.some(f=>f.endsWith('.map')));
  return files.filter(f=>f.endsWith('.js')).map(f=>readFileSync(root+f,'utf8')).join('');
}
const legacy=js('dist');
const pilot=js('build/pilot');
const accounts=js('build/account');
assert.ok(pilot.includes('/api/pilot'));
for(const token of [version,'/api/pilot','Guardias de razonamiento'])assert.ok(!legacy.includes(token));
for(const c of bank){
  for(const token of [c.id,c.source,c.outcome,c.pearl,c.conflict,...c.facts.map(f=>f.reply),...c.studies.map(s=>s.report)]){
    assert.ok(!pilot.includes(token),token);
  }
  if(c.card.key>=5){
    for(const token of [c.id,c.card.title,c.source,c.pearl,c.outcome,c.conflict,...c.studies.map(s=>s.report)]){
      for(const script of [legacy,accounts])assert.ok(!script.includes(token),token);
    }
  }
  for(const token of [c.pearl,c.conflict,...c.care.map(rule=>rule[3])])assert.ok(!legacy.includes(token),token);
}
assert.ok(!/SUPABASE_SERVICE_ROLE|BUILD_SECRET|GEMINI_API_KEY|drive\.google\.com/.test(pilot));
console.log('OK · Las rúbricas v2 quedan fuera de los dos clientes.');
