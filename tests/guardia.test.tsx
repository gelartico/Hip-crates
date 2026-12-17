import React from 'react';
import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { CLINICAL_CASES } from '../src/data/cases';
import { Reception, Review, respiratoryId } from '../src/components/Guardia';
import { HospitalOrderTerminal } from '../src/components/HospitalOrderTerminal';
import { StudyMedia } from '../src/components/StudyMedia';
import { evaluateCase } from '../src/components/ClinicalDebrief';
import { resolveHospitalOrder } from '../src/utils/orderSystem';

const patient = CLINICAL_CASES.find(c => c.id === respiratoryId)!;
const noop = () => {};

test('El diagnóstico queda fuera de la recepción, los catálogos y la radiografía', () => {
  const reception = render(<Reception start={noop}/>);
  assert.ok(reception.includes("Jugar guardia"));
  const order = patient.ordenes_disponibles.estudios.find(o => o.id==='rx_torax_pneumo')!;
  const xray = render(<StudyMedia patient={patient} log={{caseId:patient.id, orderId:order.id,
    id:'rx',timestamp:'08:15',department:order.department,orderText:'Rx',responseText:order.reporte,
    cost:order.costo_puntos,waitTimeMin:order.tiempo_espera_min,tipo:order.tipo}}/>);
  assert.match(xray,/Imagen simulada/);
  assert.match(xray,/torax-pa-61f8fca5.png/);
  assert.doesNotMatch(xray,/Pendiente de revisión|Sin infiltrados/);
  const catalogs = (['estudios', 'tratamiento'] as const).map(tab =>
    render(<HospitalOrderTerminal clinicalCase={patient} activeTab={tab} logs={[]}
      onOrderProcessed={noop}/>)).join('');
  assert.doesNotMatch(reception + catalogs + xray, /neumon[ií]|neumococ|pneumon|\bNAC\b/i);
  assert.doesNotMatch(catalogs, /Leucocitosis 16,800/);
});

test('El puntaje solo depende de las acciones obligatorias ya registradas', () => {
  const actions: string[] = [];
  for (const [order, expected] of [
    ['Hemograma', 0], ['Oxigenoterapia', 33], ['Oxigenoterapia', 33],
    ['Paracetamol', 67], ['Ceftriaxona', 100],
  ] as const) {
    const {actionId} = resolveHospitalOrder(order, patient);
    if (actionId) actions.push(actionId);
    assert.equal(evaluateCase(patient, actions).scorePercent, expected);
  }
});

test('La revisión separa los intentos y marca las explicaciones ausentes', () => {
  const copy = {...patient, expectedActions: patient.expectedActions.map(a => ({...a, rationale: ''}))};
  const html = render(<Review vitals={copy.initialVitals} decision={{hypothesis:"Incierta",plan:"Observar"}} patient={copy} actions={[]} messages={[]}
    logs={[{id:'0',timestamp:'08:00',department:'Enfermería',orderText:'Ingreso',
      responseText:'',cost:0,waitTimeMin:0,tipo:'tratamiento'}]}
    previous={{actions:['oxygen_therapy'],orders:['Oxigenoterapia']}} retry={noop}/>);
  assert.ok(html.includes(patient.targetDiagnosis));
  assert.match(html, /<strong>0%<\/strong>/);
  assert.match(html, /Intento anterior: 33%/);
  assert.match(html, /Explicación clínica pendiente de validación/);
});

test('La orden elegida conserva su identificador y el de la acción que usa la rúbrica', async () => {
  const {resolveCatalogOrder} = await import('../src/utils/orderSystem');
  const oxygen = patient.ordenes_disponibles.estudios.find(o => o.id === 'oxigenoterapia_resp')!;
  const order = resolveCatalogOrder(oxygen);
  assert.equal(order.matchedOrder?.id, 'oxigenoterapia_resp');
  assert.equal(order.actionId,'oxygen_therapy');
  assert.equal(evaluateCase(patient,[order.actionId!,order.actionId!]).passedCount,1);
});
