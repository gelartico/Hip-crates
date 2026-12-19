import { useState } from 'react';
import type { facultyBank } from '../data/drafts/faculty';
import type { respiratoryBank } from '../data/drafts/respiratory';
import type { ChatMessage, NursingLogEntry } from '../types/clinical';
import { RecordLog } from './Guardia';

type Bank = ReturnType<typeof respiratoryBank>;


export function BatchMenu({bank}:{bank:ReturnType<typeof facultyBank>}) {
  const [filter,setFilter] = useState('Todos');
  const list = bank.filter(item=>filter==='Todos' || filter===item.system);
  return <div className="station-frame game"><main className="report launch teacher">
    <small>Hipócrates · Uso docente</small>
    <h1>Guardias en revisión</h1>
    <p>Elige una guardia para jugar sin ver la solución. La ficha docente contiene la respuesta.</p>
    <nav className="faculty-filters" aria-label="Filtrar por sistema">
      {['Todos',...new Set(bank.map(item=>item.system))].map(name=>
        <button key={name} aria-pressed={filter===name} onClick={()=>setFilter(name)}>{name}</button>)}
    </nav>
    <p role="status">{list.length} guardias · Se evalúa el último plan registrado</p>
    {list.map(({route,system,document,guide,url,card})=>
      <section key={route} className="faculty-case">
        <small>{system} · {card.difficulty}</small>
        <a className="option" href={'?revision='+route}>{card.title} →</a>
        <details>
          <summary>Ficha docente · Ver respuesta</summary>
          <small>{card.id} · {document}</small>
          <p>{card.sections}</p>
          <p><b>Decisión esperada</b> · {card.expected}.</p>
          <p><b>Alternativa aceptada</b> · {card.alternative}. {card.equivalent}</p>
          <p><b>Fundamento</b> · {card.outcome}</p>
          <p><b>Discrepancias y límites</b> · {card.check}</p>
          <a href={url} target="_blank" rel="noreferrer">{guide} ↗</a>
          {system==='Neurológico' && <>
            <p>Contraste indirecto mediante registro bibliográfico y publicación abierta. Pendiente cotejo del texto íntegro.</p>
            <a href={'https://pmc.ncbi.nlm.nih.gov/articles/'+(card.source==='bleed'?'PMC13055736':'PMC13832830')+'/'} target="_blank" rel="noreferrer">Publicación de apoyo ↗</a>
          </>}
        </details>
      </section>)}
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
    <small>{patient.title} · {import.meta.env.FACULTY ? 'Rúbrica provisional' : 'Entrega'}</small>
    <h1>Decisión clave · {verdict}</h1>
    <section><small>Hipótesis · No se califica</small><p>{hypothesis || 'Sin formular'}</p></section>
    <section><small>Conducta registrada</small><p>{plan?.titulo || 'Ninguna'}</p></section>
    <h2>Por qué importa</h2><p>{scene.outcome}</p>
    <details><summary>Criterio y fuentes</summary>
      <ul>{plans.filter(o=>accepted.includes(o.actionId!)).map(o=><li key={o.id}>{o.titulo}</li>)}</ul>
      <p>{scene.evidence}</p>{import.meta.env.FACULTY && <p>Validación docente pendiente.</p>}
    </details>
    <details><summary>Registro de la guardia</summary><RecordLog logs={logs} messages={messages}/></details>
    <button className="primary" onClick={retry}>Reintentar guardia</button>
    <a href="?">← {import.meta.env.FACULTY ? 'Volver al panel docente' : 'Volver al inicio'}</a>
  </main>;
}
