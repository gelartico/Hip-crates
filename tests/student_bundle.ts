import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { respiratoryBank } from '../src/data/drafts/respiratory';

const bundle = readdirSync('dist/assets').filter(f=>f.endsWith('.js'))
  .map(f=>readFileSync('dist/assets/'+f,'utf8')).join('');
assert.ok(bundle.includes('torax-pa-61f8fca5.png'));
for (const {patient,scene} of respiratoryBank()) {
  for (const token of [patient.id,patient.title,patient.chiefComplaint,scene.outcome,...scene.interview.map(i=>i[2])]) {
    assert.ok(!bundle.includes(token), 'Contenido de revisión en estudiantes: '+token);
  }
}
