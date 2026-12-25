import test from 'node:test';
import assert from 'node:assert/strict';
import {bank} from '../pilot/bank';
import {linkFacts} from '../pilot/facts';
import {converse} from '../pilot/dialogue';
test('Hechos explícitos independientes del orden y redacción',()=>{
  for(const c of bank){
    const rows=[...c.scene.interview].reverse();
    const facts=linkFacts(c.questions,rows);
    assert.deepEqual(facts,c.facts);
    const next={...c,scene:{...c.scene,interview:rows}};
    for(const f of facts)assert.equal(converse(next,f.prompt).text,f.reply);
    assert.throws(()=>linkFacts(c.questions,rows.slice(1)));
    assert.throws(()=>linkFacts(c.questions,[rows[0],...rows]));
    const [a,b,...tail]=rows;
    assert.throws(()=>linkFacts(c.questions,[[a[0],a[1],b[2],a[3]],b,...tail]));
    const updated=linkFacts(c.questions,[['Una variante',a[1],a[2],a[3]],b,...tail]);
    assert.equal(updated.find(f=>f.id===a[3])?.reply,a[2]);
  }
  const s=bank[1];
  assert.match(converse({...s,scene:{...s.scene,interview:[...s.scene.interview].reverse()}},'¿Qué pastiyas usa?').text,/diurético/);
});
