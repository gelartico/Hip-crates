import type { Scenario } from '../data/drafts/topic04';
import { ArrowRight, Check, Minus, RotateCcw } from 'lucide-react';
import type { ChatMessage, ClinicalCase, NursingLogEntry, VitalSigns } from '../types/clinical';
import { evaluateCase } from './ClinicalDebrief';

export const respiratoryId = 'caso_resp_001';
export type Decision = { hypothesis: string; plan: string };
export type Attempt = { actions: string[]; orders: string[]; decision?: Decision };

export const metrics = {
  oxygenSat:'SpO₂', respRate:'FR', heartRate:'FC', temperature:'Temp.',
  painScore:'Dolor', bpSystolic:'PAS', bpDiastolic:'PAD',
};

export function changes(before: VitalSigns, updates?: Partial<VitalSigns>) {
  return (Object.keys(metrics) as (keyof VitalSigns)[])
    .filter(k => updates?.[k] != null && updates[k] !== before[k])
    .map(k => metrics[k]+' '+before[k]+' → '+updates![k]).join(' · ');
}

export function Reception({start}: {start: () => void}) {
  return <main className="cover">
    <section>
      <img width="96" height="112" src="/hipocrates.svg" alt=""/>
      <h1>Hipócrates</h1>
      <p>Tu próxima guardia empieza aquí</p>
    </section>
    <img className="scene" alt="" src="/guardia.svg" width="460" height="268"/>
    <footer>
      <small>Simulador clínico</small>
      <button className="primary" onClick={start}>Jugar guardia <ArrowRight/></button>
    </footer>
  </main>;
}

export function RecordLog({messages, logs, speaker}: {speaker?:string; messages: ChatMessage[]; logs: NursingLogEntry[]}) {
  return <ol className="logbook">
    {messages.map((m,i) => <li key={m.id}>
      <small>{m.sender === 'student' ? 'Tú' : m.isPhysicalExam ? 'Exploración de ingreso' : m.type === 'treatment' ? 'Conducta' : speaker || 'Paciente'}</small>
      <p>{m.text.replaceAll('*','')}</p>
      {m.changes && <b>{m.changes}</b>}
      {logs.slice(1).filter(l => l.afterMessages === i+1).map(l =>
        <article key={l.id}><small>{l.timestamp && l.timestamp+' · '}{l.orderText}</small>
          <p>{l.responseText}</p>{l.changes && <b>{l.changes}</b>}
        </article>)}
    </li>)}
  </ol>;
}

const pending = 'Explicación clínica pendiente de validación.';

export function Review({scene,patient, actions, messages, logs, previous, retry, decision, vitals}: {
  scene?: Scenario; patient: ClinicalCase; actions: string[]; messages: ChatMessage[]; logs: NursingLogEntry[];
  previous?: Attempt; retry: () => void; decision: Decision; vitals: VitalSigns;
}) {
  const {scorePercent, passedCount, criteria} = evaluateCase(patient, actions);
  const before = previous && evaluateCase(patient, previous.actions);
  const notes = patient.debriefNotes;
  const rationale = (label: string) => patient.expectedActions.find(a => a.name === label)?.rationale?.trim() || pending;
  const delta = changes(patient.initialVitals, vitals);
  const picked = (ids:string[]) => patient.ordenes_disponibles.estudios.find(o => o.actionId && ids.includes(o.actionId));
  const verdict = (ids:string[]) => !picked(ids) ? 'sin responder'
    : evaluateCase(patient, ids).passedCount ? 'acertada' : 'no acertada';
  return <main className="report">
    <small>{scene?.setting || 'Guardia 01'} · Entrega</small>
    <h1>{!scene && !actions.length ? 'Sin conductas registradas' : 'Desenlace'}</h1>
    {!scene && <>
      <div className="grade"><b>{passedCount} de {criteria.length} criterios de conducta</b><strong>{scorePercent}%</strong></div>
      {before && <p>Intento anterior: {before.scorePercent}%</p>}
      <section><small>Hipótesis · No se califica</small><p>{decision.hypothesis}</p>
        {!!actions.length && <><small>Conductas registradas</small>
          {logs.filter(l => l.actionId).map(l => <p key={l.id}>{l.timestamp && l.timestamp+' · '}{l.orderText}</p>)}</>}
      </section>
    </>}
    <h2>{patient.targetDiagnosis}</h2>
    <p className="status">{scene?.outcome || delta || 'Sin cambios registrados en los signos vitales.'}</p>
    {patient.contraindicatedActions.filter(a => actions.includes(a.id)).map(a =>
      <section key={a.id}><h3>{a.name}</h3><p>{a.harmRationale || pending}</p></section>)}
    {scene ? <section className="verdict" data-score={scorePercent}>
      <h2>Decisión clave: {verdict(actions)}</h2>
      <p>{picked(actions)?.titulo || 'No registraste una conducta en Ordenar.'}</p>
      <p><b>Criterio provisional</b> · {criteria[0].label}</p>
      <p>{rationale(criteria[0].label)}</p>
      {previous && <p>Decisión anterior · {verdict(previous.actions)}</p>}
      {import.meta.env.TEACHER_BUILD && <a href={'?revision=04#'+patient.id}>Ficha y checklist docente</a>}
    </section> : [true,false].map(done => {
      const items = criteria.filter(c => c.passed === done);
      return <section key={String(done)}>
        <small>{done ? 'Criterios cumplidos' : 'Criterios pendientes'}</small>
        {items.map(item => <div key={item.label}><h3>{item.label}</h3><p>{rationale(item.label)}</p></div>)}
        {!items.length && <p>{done ? 'Sin criterios cumplidos.' : 'No quedan criterios pendientes.'}</p>}
      </section>;
    })}
    {(scene || previous) && <section>{scene && <><small>Tu entrega · Sin puntaje</small><p>{decision.hypothesis} → {decision.plan}</p></>}
      {previous && <>
        <p><b>Antes</b> · {previous.decision?.hypothesis} → {previous.decision?.plan}</p>
        <p><b>Órdenes anteriores</b> · {previous.orders.join(' → ') || 'Ninguna'}</p>
        <p><b>Esta vez</b> · {logs.slice(1).map(l => l.orderText).join(' → ') || 'Ninguna'}</p>
      </>}
    </section>}
    {scene && <small>Rúbrica provisional · Revisión clínica pendiente</small>}

    <details><summary>Rúbrica completa</summary>
      {criteria.map(({passed,label},i) => <section key={label}>
        {passed ? <Check/> : <Minus/>}<b>{passed ? 'Cumplido' : 'Pendiente'}</b>
        {before && <span> · Antes {before.criteria[i].passed ? 'cumplido' : 'pendiente'}</span>}
        <h3>{label}</h3><p>{rationale(label)}</p>
      </section>)}
      <h3>Por qué importa</h3><p>{notes?.clinicalPearl || pending}</p>
      <ul>{notes?.keyPitfalls?.map(note => <li key={note}>{note}</li>)}</ul>
      <p>{notes?.guidelineReference}</p>
    </details>
    <details><summary>Registro de la guardia</summary><RecordLog speaker={scene?.speaker} logs={logs} messages={messages}/></details>
    <button className="primary" onClick={retry}><RotateCcw size={18}/> Reintentar guardia</button>
    {!scene && <a href="?">← Volver al inicio</a>}
  </main>;
}
