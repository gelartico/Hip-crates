import type { respiratoryBank } from '../data/drafts/respiratory';
import type { ChatMessage, NursingLogEntry } from '../types/clinical';
import { RecordLog } from './Guardia';

type Bank = ReturnType<typeof respiratoryBank>;

export function BatchMenu({bank}:{bank:Bank}) {
  return <div className="station-frame game"><main className="report launch teacher">
    <small>Hipócrates · Revisión docente</small>
    <h1>Respiratorio</h1>
    <p>Tanda 2 · Seis borradores. La devolución aparece al entregar. Puedes volver aquí desde cada guardia.</p>
    <nav>{bank.map(({patient,scene},i)=>
      <a className="option" href={'?revision='+patient.id} key={patient.id}>
        <span><small>Guardia {i+1} · {scene.difficulty}</small>{patient.title}</span>→
      </a>)}</nav>
  </main></div>;
}

export function BatchReview({entry,logs,messages,hypothesis,retry}:{
  entry:Bank[number]; logs:NursingLogEntry[]; messages:ChatMessage[]; hypothesis:string; retry:()=>void
}) {
  const {scene,patient} = entry;
  const plans = patient.ordenes_disponibles.estudios.filter(o=>o.actionId);
  const accepted = scene.provisional.accepted;
  const last = logs.filter(l=>l.caseId===patient.id && l.actionId).at(-1);
  const plan = plans.find(o=>o.actionId===last?.actionId);
  const verdict = !plan ? 'sin responder' : accepted.includes(plan.actionId!) ? 'acertada' : 'no acertada';
  return <main className="report">
    <small>{patient.title} · {import.meta.env.BATCH_TWO ? 'Rúbrica provisional' : 'Entrega'}</small>
    <h1>Decisión clave · {verdict}</h1>
    <section><small>Hipótesis · No se califica</small><p>{hypothesis || 'Sin formular'}</p></section>
    <section><small>Conducta registrada</small><p>{plan?.titulo || 'Ninguna'}</p></section>
    <h2>Por qué importa</h2><p>{scene.outcome}</p>
    <details><summary>Criterio y fuentes</summary>
      <ul>{plans.filter(o=>accepted.includes(o.actionId!)).map(o=><li key={o.id}>{o.titulo}</li>)}</ul>
      <p>{scene.evidence}</p>{import.meta.env.BATCH_TWO && <p>Validación docente pendiente.</p>}
    </details>
    <details><summary>Registro de la guardia</summary><RecordLog logs={logs} messages={messages}/></details>
    <button className="primary" onClick={retry}>Reintentar guardia</button>
    <a href="?">← {import.meta.env.BATCH_TWO ? 'Volver a las seis guardias' : 'Volver al inicio'}</a>
  </main>;
}
