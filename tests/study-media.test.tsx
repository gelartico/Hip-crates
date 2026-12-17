import test from 'node:test';
import assert from 'node:assert/strict';
import { CLINICAL_CASES } from '../src/data/cases';
import { modality, studyResult, type Media } from '../src/data/studyMedia';
import type { NursingLogEntry } from '../src/types/clinical';

const patient = CLINICAL_CASES.find(p=>p.id==='caso_resp_001')!;
const order = patient.ordenes_disponibles.estudios.find(o=>o.id==='rx_torax_pneumo')!;
const log: NursingLogEntry = {caseId:patient.id, orderId:order.id, responseText:order.reporte,
  id:'test', timestamp:'08:15', department:order.department, tipo:order.tipo,
  cost:order.costo_puntos, waitTimeMin:order.tiempo_espera_min, orderText:'Rx'};
const fixture: Media = {caseId:patient.id,studyId:order.id,modality:'RX',kind:'simulated',
  report:order.reporte, source:'test',src:'/test.png',review:'approved',finding:'abnormal'};

test('El resultado exige coincidencia única de caso, orden, modalidad e informe aprobado', () => {
  assert.equal(studyResult(patient, log, [fixture])?.media, fixture);
  assert.equal(studyResult(patient,{...log,caseId:'otro'},[fixture]),undefined);
  for (const mismatch of [
    {...fixture,caseId:'otro'}, {...fixture,studyId:'otro'}, {...fixture,report:'Normal'},
    {...fixture,modality:'TC' as const}, {...fixture,review:'pending' as const},
  ]) assert.equal(studyResult(patient,log,[mismatch])?.media, undefined);
  assert.equal(studyResult(patient,{...log,responseText:'Normal'},[fixture])?.media,undefined);
  assert.equal(studyResult(patient,log,[fixture,fixture])?.media,undefined);
});

test('ECG solo admite trazados validados o de simulador. TC y VEDA se reconocen por catálogo', () => {
  const orders = CLINICAL_CASES.flatMap(p=>p.ordenes_disponibles.estudios);
  assert.equal(modality(orders.find(o=>o.id==='veda_urgente')!), 'VEDA');
  assert.equal(modality(orders.find(o=>o.id==='tac_craneo_stroke')!), 'TC');
  const ecg = {...patient,ordenes_disponibles:{estudios:[{...order,imageType:'ecg' as const}]}};
  const signal:Media = {...fixture,modality:'ECG',kind:'signal-simulator'};
  assert.equal(studyResult(ecg,log,[signal])?.media,signal);
  const invalid = JSON.parse(JSON.stringify({...fixture,modality:'ECG'}));
  assert.equal(studyResult(ecg,log,[invalid])?.media,undefined);
});
