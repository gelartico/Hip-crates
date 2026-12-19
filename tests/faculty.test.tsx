import test from 'node:test';
import assert from 'node:assert/strict';
import { facultyBank } from '../src/data/drafts/faculty';
import { interviewAnswer } from '../src/data/drafts/topic04';
import { resolveCatalogOrder } from '../src/utils/orderSystem';

const cases = facultyBank();
test('Panel docente separado, tres guardias por módulo y enlaces neutrales', () => {
  assert.equal(new Set(cases.map(c=>c.route)).size,9);
  for (const system of ['cardio','digestivo','neuro']) {
    const entries = cases.filter(c=>c.patient.clinicalModule===system);
    assert.deepEqual(entries.map(c=>c.scene.difficulty),['Inicial','Intermedio','Avanzado']);
  }
  for (const {patient,scene,route,card} of cases) {
    assert.match(route,/^guardia-\d$/);
    assert.match(scene.evidence,/§/);
    assert.doesNotMatch(patient.title,/síncope|pancreatitis|ACV|hemorragia|colangitis/i);
    for(const [q,,answer] of scene.interview) assert.equal(interviewAnswer(scene,q),answer);
    assert.match(interviewAnswer(scene,'¿Tiene alergias?'),/No hay información/);
    for(const order of patient.ordenes_disponibles.estudios) {
      const result = resolveCatalogOrder(order);
      if (order.tipo==='tratamiento') {
        assert.equal(scene.provisional.accepted.includes(result.actionId!),[card.expected,card.alternative].includes(order.titulo));
      } else assert.equal(result.actionId,undefined);
    }
  }
});
