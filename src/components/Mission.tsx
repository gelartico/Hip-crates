import { ConductControls } from './ConductControls';
import { StudyMedia } from './StudyMedia';
import type { Scenario } from '../data/drafts/topic04';
import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, CircleHelp, ClipboardCheck, ClipboardList, FlaskConical, MessagesSquare, Send, Stethoscope } from 'lucide-react';
import type { ChatMessage, ClinicalCase, NursingLogEntry, VitalSigns } from '../types/clinical';
import { resolveCatalogOrder, type OrderResolution } from '../utils/orderSystem';
import { metrics, RecordLog, type Decision } from './Guardia';
import { useKeyboard } from './useKeyboard';

const legacyTabs = [
  ['Hablar', MessagesSquare, 'Toca una pregunta o escribe la tuya.'],
  ['Explorar', Stethoscope, 'Elige qué parte del examen revisar.'],
  ['Ordenar', FlaskConical, 'Pide un estudio o indica una conducta.'],
] as const;
export const tabs = [
  legacyTabs[0],legacyTabs[1],
  ['Estudios', FlaskConical, 'Solicita un estudio y abre su resultado.'],
  ['Decidir', ClipboardCheck, 'Elige y registra cada conducta antes de entregar.'],
] as const;
export const questions = ['¿Desde cuándo tiene la fiebre?', '¿Cómo es la tos?', '¿Se le corre el dolor?'];
const exams = {
  general:'Aspecto general', cardiac:'Corazón', pulmonary:'Pulmones', skin:'Piel',
  abdomen:'Abdomen', extremities:'Extremidades', neckVessels:'Cuello', neurological:'Neurológico',
};
const labels: Record<string,string> = {
  rx_torax_pneumo:'Rx de tórax', hemograma_resp:'Hemograma', gasometria_resp:'Gasometría basal',
  oxigenoterapia_resp:'Oxígeno nasal · 2 L/min', antibiotico_resp:'Ceftriaxona + azitromicina IV',
  antipiretico_resp:'Paracetamol · 1 g IV', alta_error_resp:'Alta a domicilio',
};
const hypotheses = ['Infección pulmonar','Obstrucción bronquial','Origen cardíaco','Origen vascular'];
const plans = ['Dar soporte respiratorio','Tratar la infección','Controlar fiebre y dolor','Ampliar estudios','Dar el alta'];
type Props = {
  scene?: Scenario;
  patient: ClinicalCase; vitals: VitalSigns; messages: ChatMessage[]; logs: NursingLogEntry[];
  busy:boolean; efficiency:number; canLeave:() => boolean; send:(text:string) => void; examine:(title:string, finding:string) => void;
  order:(resolution:OrderResolution, title:string) => void; submit:(decision:Decision) => void;
};

export function Monitor({vitals, initial, intubated}: {intubated?:boolean; vitals: VitalSigns; initial: VitalSigns}) {
  return <div className="telemetry" aria-label="Monitor" aria-live="polite">
    {(['oxygenSat','respRate','heartRate','temperature','painScore'] as const).map((key,i) =>
      <div key={key+vitals[key]} className={vitals[key] !== initial[key] ? 'changed' : ''}>
        <span>{metrics[key]}</span><strong>{intubated && key === 'painScore' ? '—' : vitals[key]}</strong>
        <span>{['%','rpm','lpm','°C','/ 10'][i]}</span>
      </div>)}
  </div>;
}

export function Mission({scene,patient,vitals,messages,logs,busy,efficiency,canLeave,send,examine,order,submit}:Props) {
  const provisional = scene?.provisional;
  const legacy = scene && !provisional;
  const [opened,setOpened] = useState<string[]>([]);
  const navigation = legacy ? legacyTabs : tabs;
  const [choice,setChoice] = useState('');
  const [warning,setWarning] = useState(false);
  const confirmation = useRef<HTMLDivElement>(null);
  const treatments = useRef<HTMLElement>(null);
  const returnToChoice = () => {
    setWarning(false);
    treatments.current?.scrollIntoView({block:'center'});
  };
  const [tab, setTab] = useState(0);
  const [treatment, setTreatment] = useState(false);
  const [guide, setGuide] = useState(true);
  const [draft, setDraft] = useState('');
  const [screen, setScreen] = useState<'play'|'record'|'solve'|'result'>('play');
  const [selected, setSelected] = useState<NursingLogEntry>();
  const [hypothesis, setHypothesis] = useState('');
  const [plan, setPlan] = useState('');
  const root = useRef<HTMLElement>(null);
  useKeyboard(root);
  const last = logs.at(-1)!;
  const msg = messages.at(-1)!;
  const latestOrder = logs.length > 1 && last.afterMessages === messages.length;
  const study = last.tipo === 'imagen' || last.tipo === 'valores';
  const show = (l:NursingLogEntry) => {
    const id = l.orderId;
    if (id) setOpened(prev=>[...new Set([...prev,id])]);
    setSelected(l);
    setScreen('result');
  };
  const current = latestOrder ? tab === 2 : tab === (msg.isPhysicalExam ? 1 : 0);
  const choices = patient.ordenes_disponibles.estudios;
  const actions = logs.filter(l => l.actionId);
  const registered = provisional ? actions.slice(-1) : actions;
  const visibleLogs = logs.map(l => l.orderId && !l.actionId && !opened.includes(l.orderId)
    ? {...l,responseText:'Resultado listo. Ábrelo en Estudios.'} : l);
  const picked = choices.find(o => o.id === choice && o.actionId);
  const apply = () => {
    if (!picked || busy || registered.some(l => l.actionId === picked.actionId)) return;
    order(resolveCatalogOrder(picked),labels[picked.id] || picked.titulo);
    setChoice('');
  };
  const deliver = () => { setWarning(false); submit({hypothesis:hypothesis.trim(), plan:registered.map(l => l.orderText).join(' · ')}); };
  const required = scene && choices.find(o => o.id === scene.requiredStudy);
  const pending = required && !logs.some(l => l.orderId === required.id);
  const decided = scene && logs.some(l => choices.some(o => o.actionId && o.id === l.orderId));
  const monitor = scene?.intake ? <p className="faculty-intake">{scene.intake}</p> : <Monitor intubated={!!provisional || scene?.speaker === 'Enfermería'} vitals={vitals} initial={patient.initialVitals}/>;
  const back = <button className="back" onClick={() => setScreen('play')}><ArrowLeft size={18}/> Volver al box</button>;
  useLayoutEffect(() => {
    window.scrollTo(0,0);
  }, [screen,tab]);
  useLayoutEffect(() => {
    if (last.actionId && !legacy) confirmation.current?.scrollIntoView({block:'center'});
    else if (tab !== 3) window.scrollTo(0,0);
  }, [last.id,msg.id]);
  useLayoutEffect(() => {
    if (choice) treatments.current?.scrollIntoView({block:'center'});
  }, [choice]);
  useLayoutEffect(() => {
    if (warning) root.current?.querySelector<HTMLButtonElement>('.delivery-warning button')?.focus();
  }, [warning]);

  return <main className="mission" ref={root}>
    {screen === 'play' ? <>
      <header>
        <a className="brand-home" href={window.location.pathname} aria-label="Hipócrates: volver al inicio"
          onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            if (!canLeave()) event.preventDefault();
          }}>
          <img src="/hipocrates.svg" width="32" height="38" alt=""/>
        </a>
        <button aria-label="Cómo jugar" onClick={() => setGuide(!guide)}><CircleHelp size={20}/></button>
        <button onClick={() => setScreen('record')}><ClipboardList size={17}/> Ficha y registro</button>
        {legacy ? <button className="primary" disabled={busy} onClick={() => setScreen('solve')}>Resolver <ArrowRight size={16}/></button>
          : <button className="primary" aria-label="Ir a Decidir" onClick={() => {setTab(3); window.scrollTo(0,0)}}>Decidir <ArrowRight size={16}/></button>}
      </header>
      <div className={tab === 3 ? 'play-area deciding' : 'play-area'}>
        <section>
          <div className="arrival">
            <img alt="" width="78" height="86" src="/paciente.svg"/>
            <div><small>{scene ? (provisional && !import.meta.env.FACULTY ? scene.setting : 'Borrador · '+scene.setting) : 'Box 01 · Enfermería'}</small><h1>Paciente de {patient.age} años</h1>
              <p>{!scene && 'Ya está monitorizada.'} {patient.chiefComplaint}</p></div>
          </div>
          {monitor}
          {tab !== 3 && (current || (messages.length === 1 && logs.length === 1)) && <div aria-live="polite" className="feedback" key={last.id+msg.id}>
            {latestOrder ? study ?
              <button className="ready-study" onClick={() => show(last)}>
                <span><small>Resultado listo</small>{last.orderText}</span>
                <strong>Ver resultado <ChevronRight size={16}/></strong>
              </button>
              : <><small>{last.orderText}</small><p>{last.responseText}</p><b>{last.changes}</b></>
              : messages.length === 1 ? <><small>Tu misión</small><p>{scene ? scene.difficulty+' · '+scene.objective : 'Descubre por qué le falta el aire y decide cómo atenderla. Cuando tengas una hipótesis, toca Decidir.'}</p></>
              : <><small>{busy ? 'Escuchando…' : msg.isPhysicalExam ? 'Exploración de ingreso' : msg.type === 'treatment' ? 'Conducta' : scene?.speaker || 'Paciente'}</small>
                <p>{msg.text.replaceAll('*','')}</p><b>{msg.changes}</b></>}
          </div>}
        </section>
        {tab === 3 ? <section className="decision-panel">
          <h2>Diagnóstico y conducta</h2>
          <section>
            <small>01 · Qué sospechas</small>
            <div className="picks">{(scene?.hypotheses || hypotheses).map(h =>
              <button key={h} aria-pressed={hypothesis===h} onClick={() => setHypothesis(h)}>{h}</button>)}</div>
            <input aria-label="Hipótesis" value={hypothesis} placeholder="O escribe tu hipótesis…" onChange={e => setHypothesis(e.target.value)}/>
            <p>La hipótesis no se califica.</p>
          </section>
          <section ref={treatments}>
            <small>02 · Qué vas a hacer</small>
            <p>{provisional ? 'Se evalúa solo el último plan registrado. Al registrar otro, reemplazas el anterior.' : 'Las conductas registradas se acumulan. Registra cada una por separado.'}</p>
            <ConductControls singlePlan={!!provisional} selected={choice} select={setChoice} register={apply} busy={busy}
              options={choices.filter(o => o.actionId).map(o => ({
                id:o.id, title:labels[o.id] || o.titulo, registered:registered.some(l => l.actionId === o.actionId),
                detail:provisional ? undefined : o.tiempo_espera_min+' min · '+(o.costo_puntos ? '−'+o.costo_puntos : '0'),
              }))}/>
            {last.actionId && !picked && <div className="feedback" role="status" ref={confirmation}>
              <small>Conducta registrada</small><strong>{last.orderText}</strong>
              <p>{last.responseText}</p><b>{last.changes}</b>
            </div>}
          </section>
          <section className="submission">
            <small>03 · Revisar y entregar</small>
            <p><b>Hipótesis</b> · {hypothesis.trim() || 'Pendiente'}</p>
            <b>Conductas registradas</b>
            {registered.length ? <ul>{registered.map(l =>
              <li key={l.id}>{l.timestamp} · {l.orderText}</li>)}</ul> : <p>Ninguna</p>}
            {picked && <p>La selección pendiente no se aplicará al entregar.</p>}
            {!provisional && !hypothesis.trim() && <p>Elige o escribe una hipótesis para entregar.</p>}
            <button className="primary" disabled={busy || (!provisional && !hypothesis.trim())}
              onClick={() => registered.length && !picked ? deliver() : setWarning(true)}>Confirmar entrega</button>
          </section>
          {warning && <dialog ref={el => {if (el && !el.open) el.showModal()}} className="delivery-warning"
            aria-labelledby="warning-title" onCancel={() => setWarning(false)}>
            <h2 id="warning-title">{registered.length ? 'Hay una conducta sin registrar' : 'No registraste ninguna conducta'}</h2>
            {picked && <p>«{labels[picked.id] || picked.titulo}» está seleccionada. Si entregas ahora, no se aplicará.</p>}
            {!registered.length && <p>Si entregas ahora, no se acreditará ningún criterio de conducta.</p>}
            <button className="primary" onClick={returnToChoice}>Volver a decidir</button>
            <button onClick={deliver}>Entregar igual</button>
          </dialog>}
        </section> : <section className="choices">
          {guide && <div className="hint"><span>{navigation[tab][2]}</span><button onClick={() => setGuide(false)}>Saltar</button></div>}
          {tab === 0 && (scene?.interview.map(([q]) => q) || questions).map(q => <button key={q} disabled={busy} onClick={() => send(q)}>
            {q}<ChevronRight size={17}/></button>)}
          {tab === 1 && <div className="exams">{(Object.keys(exams) as (keyof typeof exams)[]).filter(k => !scene || patient.physicalExam[k] !== 'Sin datos en el pase.').map(k =>
            <button key={k} disabled={busy} onClick={() => examine(exams[k],patient.physicalExam[k])}>{exams[k]}</button>)}</div>}
          {tab === 2 && <>
            {legacy && <div className="order-kind">
              <button aria-pressed={!treatment} onClick={() => setTreatment(false)}>Estudios</button>
              <button aria-pressed={treatment} onClick={() => setTreatment(true)}>Conductas</button>
            </div>}
            <p>{scene ? treatment ? pending ? 'Antes de decidir, consulta en Estudios · '+required.titulo
              : decided ? 'Decisión registrada. Puedes revisarla en la ficha.' : 'Elige una sola conducta para este intento.'
              : 'Solicita un estudio y toca «Ver resultado».' : 'Minutos y coste de eficiencia. No restan puntaje clínico.'}</p>
            <div>
              {patient.ordenes_disponibles?.estudios.filter(o => !!o.actionId === treatment).map(o => {
                const existing = logs.find(l => l.orderId === o.id);
                const prerequisite = provisional?.unlock?.[o.id];
                const locked = prerequisite && !opened.includes(prerequisite);
                const title = labels[o.id] || o.titulo;
                return <button key={o.id} disabled={busy || locked || !!(scene && treatment && (pending || (decided && !existing)))} onClick={() => existing ? show(existing)
                  : order(resolveCatalogOrder(o),title)}>
                  {title}<span>{locked ? 'Abre la ecografía' : existing ? treatment ? 'Registrada' : 'Ver resultado'
                    : scene ? 'Solicitar' : o.tiempo_espera_min+' min · '+(o.costo_puntos ? '−'+o.costo_puntos : '0')}</span>
                </button>;
              })}
            </div>
          </>}
        </section>}
      </div>
      <div className="controls input-dock">
        {tab === 0 && <form onSubmit={e => {
          e.preventDefault();
          if (!busy && draft.trim()) {send(draft); setDraft('')}
        }}>
          <input placeholder="Escribe una pregunta…" aria-label="Pregunta libre" value={draft}
            onChange={e => setDraft(e.target.value)} enterKeyHint="send"/>
          <button type="submit" aria-label="Preguntar" disabled={busy || !draft.trim()}><Send size={20}/></button>
        </form>}
        <nav>{navigation.map(([title,Icon],i) => <button key={title} aria-pressed={tab===i} onClick={() => setTab(i)}>
          <Icon size={21}/>{title}</button>)}</nav>
      </div>
    </> : <div className={screen==='result' ? 'subpage study-result' : 'subpage'}>
      {screen==='result' ? <div className="result-bar">{back}<time>{selected?.timestamp}</time></div> : back}
      {screen === 'record' && <>
        <h1>Ficha y registro</h1>
        <small>{last.timestamp}{!provisional && ' · Eficiencia '+efficiency+'/100'}</small>
        <h3>{patient.patientName} · {patient.age} años{!scene?.intake && ' · '+patient.gender}</h3>
        <p>{patient.chiefComplaint}</p>{monitor}
        {!scene?.intake && <p>Presión arterial {vitals.bpSystolic}/{vitals.bpDiastolic} mmHg</p>}
        <details><summary>Antecedentes y síntomas de ingreso</summary>
          {Object.values(patient.history).filter(h => h !== 'Sin datos en el pase.').map(h => <p key={h}>{h}</p>)}
          <p>{patient.currentSymptoms.onset} {[patient.currentSymptoms.painLocation,patient.currentSymptoms.painQuality,patient.currentSymptoms.painIrradiation].filter(v => v !== 'Sin datos en el pase.').join(' ')}</p>
          <p>{patient.currentSymptoms.associatedSymptoms.join(' · ')}</p>
        </details>
        <h2>{logs[0].timestamp} · {logs[0].orderText}</h2><p>{logs[0].responseText}</p>
        <RecordLog speaker={scene?.speaker} logs={visibleLogs} messages={messages}/>
      </>}
      {screen === 'result' && selected && <>
        <h1>{selected.orderText}</h1>
        <StudyMedia key={selected.id} patient={patient} log={selected}/>
        <section className="study-report">
          <h2>Informe</h2>
          <p>{selected.responseText}</p>
          {selected.changes && <b>{selected.changes}</b>}
          {Object.entries(selected.valores || {}).map(([name,value]) =>
            <div key={name}><small>{name}</small><p>{value}</p></div>)}
        </section>
        <footer>{selected.department}
          {!scene && <div>{selected.waitTimeMin} min simulados · Coste de eficiencia {selected.cost}</div>}
        </footer>
      </>}
      {legacy && screen === 'solve' && <>
        <h1>¿Qué sospechas y cuál es tu siguiente paso?</h1>
        <p>Elige o escribe. El plan no se ejecuta. Solo se puntúan las conductas ya realizadas.</p>
        {[{title:'Hipótesis',items:scene?.hypotheses || hypotheses,value:hypothesis,set:setHypothesis},
          {title:'Siguiente paso',items:scene?.plans || plans,value:plan,set:setPlan}].map(({title,items,value,set}) =>
          <section key={title}><small>{title}</small>
            <div className="picks">{items.map(item => <button key={item} aria-pressed={value===item} onClick={() => set(item)}>{item}</button>)}</div>
            <input aria-label={title} value={value} placeholder="O escribe tu respuesta…" onChange={e => set(e.target.value)}/>
          </section>)}
        <button className="primary" disabled={!plan.trim() || !hypothesis.trim()}
          onClick={() => submit({plan,hypothesis})}>Confirmar entrega <ArrowRight size={18}/></button>
      </>}
      {screen !== 'result' && back}
    </div>}
  </main>;
}
