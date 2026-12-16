import React from 'react';
import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ClinicalDebrief } from '../src/components/ClinicalDebrief';
import { CLINICAL_CASES } from '../src/data/cases';
import { processStudentInteraction } from '../src/utils/clinicalEngine';
import { resolveHospitalOrder } from '../src/utils/orderSystem';
import type { ClinicalCase } from '../src/types/clinical';

function render(c: ClinicalCase, actions: string[]) {
  return renderToStaticMarkup(<ClinicalDebrief clinicalCase={c} administeredActions={actions} />);
}

for (const [module, complaint, onset, orders] of [
  ['resp', /costado derecho/, /48 horas/, ['oxígeno', 'ceftriaxona', 'paracetamol']],
  ['neu', /pierna derecha/, /una hora/, ['código ictus', 'alteplasa', 'trombectomía']],
  ['car', /centro del pecho/, /dos horas/, ['aspirina', 'ticagrelor', 'nitroglicerina', 'código infarto']],
] as const) {
  const c = CLINICAL_CASES.find(item => item.id === 'caso_' + module + '_001')!;
  test(c.code + ' · entrevista y exploración', () => {
    const ask = (q: string) => processStudentInteraction(q, c, c.initialVitals, 'initial', []);
    const selection = processStudentInteraction(c.clinicalModule!, CLINICAL_CASES[0], c.initialVitals, 'initial', []);
    assert.equal(selection.selectedCaseId, c.id);
    assert.match(selection.reply, complaint);
    assert.match(ask('Hola').reply, complaint);
    assert.match(ask('¿Qué siente?').reply, complaint);
    assert.match(ask('¿Desde cuándo tiene los síntomas?').reply, onset);
    assert.equal(ask('¿Tiene alergias?').reply, c.history.allergies);
    assert.equal(ask('Ausculto los pulmones').reply.includes(c.physicalExam.pulmonary), true);
    if (module !== 'car') {
      assert.equal(ask('Trombólisis').actionDetected, undefined);
      assert.doesNotMatch(ask('¿Se irradia?').reply, /mandíbula|brazo izquierdo/);
    }
  });

  test(c.code + ' · órdenes y evaluación', () => {
    const actions = orders.map(order => resolveHospitalOrder(order, c).actionId!);
    assert.ok(actions.every(Boolean), JSON.stringify(actions));
    const html = render(c, actions);
    assert.match(html, />100%/);
    if (module === 'car') {
      assert.match(html, /Código Infarto/);
      assert.doesNotMatch(html, /Reconocimiento precoz|ECG 12D/);
      assert.match(render(c, [actions[0]]), />25%</);
    } else {
      assert.doesNotMatch(html, /Código Infarto|ECG 12D|Segundo antiagregante|Ácido Acetilsalicílico/i);
      assert.match(render(c, ['urgent_reperfusion', 'aspirin_loading']), />0%/);
      assert.match(render(c, [actions[0], actions[0]]), />33%/);
    }
  });
}

test('Sin acciones evaluables no hay puntaje ni criterios de otro caso', () => {
  const html = render({ ...CLINICAL_CASES[0], expectedActions: [] }, []);
  assert.match(html, /Evaluación no disponible/);
  assert.doesNotMatch(html, /Puntaje Clínico|NaN|Código Infarto/);
});

test('Ningún caso recibe puntos sin acciones registradas', () => {
  for (const c of CLINICAL_CASES) {
    const html = render(c, []);
    assert.doesNotMatch(html, />[1-9]\d*%</, c.code);
    assert.match(html, />0%<|Evaluación no disponible/, c.code);
  }
});
