import React from 'react';
import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChatTerminal } from '../src/components/ChatTerminal';
import { CLINICAL_CASES } from '../src/data/cases';
import type { NursingLogEntry } from '../src/types/clinical';

test('El registro intercala órdenes simultáneas sin mezclar los relojes ni duplicar el ingreso', () => {
  const admission: NursingLogEntry = {
    id: '0', orderText: 'Ingreso', department: 'Enfermería', timestamp: '08:00',
    tipo: 'tratamiento', responseText: '', cost: 0, waitTimeMin: 0,
  };
  const logs: NursingLogEntry[] = [
    admission,
    { ...admission, id: '1', afterMessages: 1, tipo: 'valores', orderText: 'Hemograma', timestamp: '08:20' },
    { ...admission, id: '2', afterMessages: 1, orderText: 'Ceftriaxona', timestamp: '08:25' },
  ];
  const html = renderToStaticMarkup(<ChatTerminal visible clinicalCase={CLINICAL_CASES[0]}
    logs={logs} isSimulating={false} onSendMessage={() => {}} messages={[
      { id: 'a', sender: 'robodoc', text: 'Hola', timestamp: '17:31' },
      { id: 'b', sender: 'student', text: '¿Desde cuándo?', timestamp: '17:32' },
      { id: 'c', sender: 'robodoc', text: 'Orden registrada', type: 'treatment', timestamp: '17:33' },
    ]} />);
  assert.match(html, /08:00.*Paciente.*08:20.*Estudio.*Hemograma.*08:25.*Conducta.*Ceftriaxona.*08:25.*Tú.*Conducta.*Orden registrada/s);
  assert.doesNotMatch(html, /Ingreso|17:31|17:32|17:33/);
});
