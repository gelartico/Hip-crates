import test from 'node:test';
import assert from 'node:assert/strict';
import { respiratoryBank } from '../src/data/drafts/respiratory';
import { interviewAnswer } from '../src/data/drafts/topic04';

const bank = respiratoryBank();
test('Seis catálogos con claves válidas y respuestas locales', () => {
  assert.equal(new Set(bank.map(x=>x.patient.id)).size,6);
  for (const {scene,patient} of bank) {
    const orders = patient.ordenes_disponibles.estudios;
    assert.equal(new Set(orders.map(o=>o.id)).size,orders.length);
    for (const id of scene.provisional.accepted) assert.ok(orders.some(o=>o.actionId===id));
    for (const [question,,answer] of scene.interview) assert.equal(interviewAnswer(scene,question),answer);
    assert.match(interviewAnswer(scene,'¿Qué grupo sanguíneo tiene?'), / no lo sé con seguridad/);
  }
});
test('Los antecedentes dirigidos requieren la pregunta pertinente', () => {
  const answer = (index:number,q:string) => interviewAnswer(bank[index].scene,q);
  for (const q of ['¿Cómo se siente?', '¿Qué ocurrió el domingo?', '¿Contacto con alguien enfermo?', '¿Cómo es la tos?']) {
    assert.doesNotMatch(answer(4,q),/palom/);
  }
  for (const q of ['¿Tiene aves?', '¿En qué trabaja?', '¿Qué hay en su casa?', '¿Alguna exposición?', '¿Cuida pájaros?']) {
    assert.match(answer(4,q),/palomas/);
  }
  for (const q of ['¿Toma alcohol?', '¿Le falta el aire?', '¿Tiene antecedentes?']) {
    assert.doesNotMatch(answer(5,q),/amiodarona/);
  }
  for (const q of ['¿Qué está tomando?', '¿Qué medicación usa?', '¿Usa fármacos?', '¿Qué remedios toma?']) {
    assert.match(answer(5,q),/amiodarona/);
  }
});
