import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { respiratoryBank } from '../src/data/drafts/respiratory';

const bundle = readdirSync('dist/assets').filter(f=>f.endsWith('.js'))
  .map(f=>readFileSync('dist/assets/'+f,'utf8')).join('');
assert.ok(bundle.includes('torax-pa-61f8fca5.png'));
for (const {patient,scene} of respiratoryBank()) {
  for (const token of [patient.id,patient.title,patient.chiefComplaint,scene.outcome,...scene.interview.map(i=>i[2])]) {
    assert.ok(bundle.includes(token), 'Falta contenido aprobado: '+token);
  }
}

import { facultyBank } from '../src/data/drafts/faculty';
for (const {patient,card,route} of facultyBank()) {
  for (const token of [patient.id,patient.title,patient.chiefComplaint,card.expected,card.alternative,
    card.distractor,card.outcome]) {
    assert.ok(bundle.includes(token),'Falta guardia aprobada: '+token);
  }
  for (const token of [card.check,card.equivalent,route,'Panel docente','Ficha y checklist docente','Ficha docente','Discrepancias y límites','drive.google.com','docs.google.com']) {
    assert.ok(!bundle.includes(token),'Contenido docente en estudiantes: '+token);
  }
}
