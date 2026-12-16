import { useEffect, useRef } from 'react';
import { ArrowRight, Check, Minus, RotateCcw, Wind } from 'lucide-react';
import type { ChatMessage, ClinicalCase, NursingLogEntry } from '../types/clinical';
import { evaluateCase } from './ClinicalDebrief';

export const respiratoryId = 'caso_resp_001';
export type Attempt = { actions: string[]; orders: string[] };

export function Reception({patient, start, modules}: {
  patient: ClinicalCase; start: () => void; modules: () => void;
}) {
  return <main className="shift-page">
    <div className="shift-sheet reception">
      <div className="signature">
        <img src="/hipocrates.svg" width="96" height="112" alt="" />
        <div><h1>Hipócrates</h1><p>Tu próxima guardia empieza aquí</p></div>
      </div>
      <div className="shift-heading"><small>01 / 03 · Recibir paciente</small></div>
      <div className="admission">
        <Wind size={34}/>
        <div><strong>{patient.code}</strong><p>{patient.patientName} · {patient.age} años · {patient.gender}</p></div>
      </div>
      <section><small>Motivo de consulta</small><p>{patient.chiefComplaint}</p></section>
      <div className="shift-actions">
        <button className="evaluate" onClick={start}>Empezar guardia <ArrowRight size={18}/></button>
        <button onClick={modules}>Otros módulos</button>
      </div>
    </div>
  </main>;
}

export function ConfirmDelivery({cancel, submit}: {cancel: () => void; submit: () => void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog className="delivery" ref={dialog} onCancel={cancel} aria-labelledby="deliver-title">
    <h2 id="deliver-title">¿Entregar mi caso?</h2>
    <p>Se cerrará este intento. Podrás revisar tus decisiones y volver a intentarlo desde cero.</p>
    <div className="shift-actions">
      <button onClick={cancel}>Seguir atendiendo</button>
      <button className="evaluate" onClick={submit}>Confirmar entrega</button>
    </div>
  </dialog>;
}

const pending = 'Explicación clínica pendiente de validación.';

export function Review({patient, actions, messages, logs, previous, retry}: {
  patient: ClinicalCase; actions: string[]; messages: ChatMessage[]; logs: NursingLogEntry[];
  previous?: Attempt; retry: () => void;
}) {
  const {scorePercent, passedCount, criteria} = evaluateCase(patient, actions);
  const before = previous && evaluateCase(patient, previous.actions);
  const notes = patient.debriefNotes;
  const questions = messages.filter(m => m.sender === 'student');
  return <main className="shift-page">
    <div className="shift-sheet review">
      <div className="shift-heading">
        <small>03 / 03 · {patient.code}</small>
        <h1>Revisar caso</h1>
        <p>{patient.targetDiagnosis}</p>
      </div>
      <div className="outcome">
        <div><small>Puntaje clínico</small>
          <strong>{scorePercent === null ? 'Sin evaluación' : scorePercent + '%'}</strong>
          <span>{passedCount} de {criteria.length} criterios</span>
          {before && <p>Intento anterior: {before.scorePercent}%</p>}
        </div>
        <button onClick={retry}><RotateCcw size={16}/> Reintentar caso</button>
      </div>
      <details className="decisions">
        <summary>Registro del intento · Entrevista ({questions.length}) · Órdenes ({logs.length - 1})</summary>
        {questions.map(q => <p key={q.id}>{q.text}</p>)}
        {logs.slice(1).map(l => <p key={l.id}>{l.timestamp} · {l.orderText} — {l.responseText}</p>)}
        {previous && <p>Órdenes anteriores: {previous.orders.join(' · ') || 'Ninguna'}</p>}
      </details>
      {[true,false].map(done => <section key={String(done)}>
        <h2>{done ? 'Qué hiciste' : 'Qué te faltó'}</h2>
        {!criteria.some(c => c.passed === done) && <p>{done ? 'Sin criterios cumplidos.' : 'No quedan criterios pendientes.'}</p>}
        {criteria.map((criterion, i) => criterion.passed === done && <div className="decision" key={criterion.label}>
          {done ? <Check/> : <Minus/>}
          <div><strong>{criterion.label}</strong>
            {before && <small>Antes: {before.criteria[i].passed ? 'Cumplido' : 'Pendiente'}</small>}
            <p>{patient.expectedActions.find(a => a.name === criterion.label)?.rationale?.trim() || pending}</p>
          </div>
        </div>)}
      </section>)}
      {patient.contraindicatedActions.filter(a => actions.includes(a.id)).map(a =>
        <section key={a.id}><h2>{a.name}</h2><p>{a.harmRationale || pending}</p></section>)}
      <section><h2>Por qué importa</h2><p>{notes?.clinicalPearl || pending}</p>
        <ul>{notes?.keyPitfalls?.map(note => <li key={note}>{note}</li>)}</ul>
        <p>{notes?.guidelineReference}</p>
      </section>
    </div>
  </main>;
}
