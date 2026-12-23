import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {category,patientArt} from '../src/components/Monitor';
import {respiratoryBank} from '../src/data/drafts/respiratory';
import {approvedBank} from '../src/data/drafts/approved';
import {CLINICAL_CASES} from '../src/data/cases';

test('Los 16 casos coinciden con el modo de la rúbrica y todos los estudios tienen categoría',()=>{
  const sql=readFileSync('supabase/migrations/20261222000200_rubrics.sql','utf8');
  const original=Object.values(CLINICAL_CASES).find(p=>p.id==='caso_resp_001')!;
  const bank=[{patient:original,scene:null},...respiratoryBank(),...approvedBank()];
  assert.equal(bank.length,16);
  for(const {patient,scene} of bank){
    assert.ok(sql.split('\n').find(l=>l.startsWith("('"+patient.id+"'"))?.includes(','+!scene?.provisional+',array'));
    assert.ok(readFileSync('public'+patientArt(patient),'utf8').startsWith('<svg'));
    for(const order of patient.ordenes_disponibles.estudios.filter(o=>!o.actionId)){
      assert.notEqual(category(order.id),'Estudio complementario',order.id);
      if(order.id==='ecg')assert.match(category(order.id),/Cardiología/);
    }
  }
});
