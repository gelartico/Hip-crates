import { respiratoryBank } from '../src/data/drafts/respiratory';
import { approvedBank } from '../src/data/drafts/approved';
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

test('Solo los cuatro estudios aprobados resuelven una imagen entre las 16 guardias', () => {
  const matches:string[] = [];
  const patients = [patient,...[...respiratoryBank(),...approvedBank()].map(entry=>entry.patient)];
  assert.equal(patients.length,16);
  for (const current of patients) {
    for (const item of current.ordenes_disponibles.estudios) {
      if (item.actionId) continue;
      const entry = {...log,caseId:current.id,orderId:item.id,responseText:item.reporte};
      const media = studyResult(current,entry)?.media;
      if (!media) continue;
      assert.equal(media.kind,'simulated');
      assert.equal(media.review,'approved');
      matches.push([current.id,item.id,media.src].join(':'));
      assert.equal(studyResult(current,{...entry,responseText:'Informe modificado'})?.media,undefined);
    }
  }
  assert.deepEqual(matches.sort(),[
    'PAN-01:us:/estudios/eco-3e41bb49.png',
    'PAN-02:us:/estudios/eco-4b378406.png',
    'PLE-02:eco:/estudios/eco-5ccff717.png',
    'caso_resp_001:rx_torax_pneumo:/estudios/torax-pa-61f8fca5.png',
  ]);
});
