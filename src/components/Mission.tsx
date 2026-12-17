import type { Scenario } from '../data/drafts/topic04';
import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, CircleHelp, ClipboardList, FlaskConical, MessagesSquare, Send, Stethoscope } from 'lucide-react';
import type { ChatMessage, ClinicalCase, NursingLogEntry, VitalSigns } from '../types/clinical';
import { resolveHospitalOrder, type OrderResolution } from '../utils/orderSystem';
import { metrics, RecordLog, type Decision } from './Guardia';
import { useKeyboard } from './useKeyboard';

export const tabs = [
  ['Hablar', MessagesSquare, 'Toca una pregunta o escribe la tuya.'],
  ['Explorar', Stethoscope, 'Elige qué parte del examen revisar.'],
  ['Ordenar', FlaskConical, 'Pide un estudio o indica una conducta.'],
] as const;
export const questions = ['¿Desde cuándo tiene la fiebre?', '¿Cómo es la tos?', '¿Se le corre el dolor?'];
const exams = {
  general:'Aspecto general', cardiac:'Corazón', pulmonary:'Pulmones', skin:'Piel',
  abdomen:'Abdomen', extremities:'Extremidades', neckVessels:'Cuello', neurological:'Neurológico',
};
const labels: Record<string,string> = {
  rx_torax_pneumo:'Rx de tórax', hemograma_resp:'Hemograma', gasometria_resp:'Gasometría basal',
  oxigenoterapia_resp:'Oxígeno nasal · 2 L/min', antibiotico_resp:'Ceftriaxona + azitromicina IV',
  antipiretico_resp:'Paracetamol · 1 g IV', alta_error_resp:'Alta sin estabilización',
};
const hypotheses = ['Infección pulmonar','Obstrucción bronquial','Origen cardíaco','Origen vascular'];
const plans = ['Dar soporte respiratorio','Tratar la infección','Controlar fiebre y dolor','Ampliar estudios','Dar el alta'];
type Props = {
  scene?: Scenario;
  patient: ClinicalCase; vitals: VitalSigns; messages: ChatMessage[]; logs: NursingLogEntry[];
  busy:boolean; efficiency:number; send:(text:string) => void; examine:(title:string, finding:string) => void;
  order:(resolution:OrderResolution, title:string) => void; radiology:() => void; submit:(decision:Decision) => void;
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

export function Mission({scene,patient,vitals,messages,logs,busy,efficiency,send,examine,order,radiology,submit}:Props) {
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
  const show = (l:NursingLogEntry) => {setSelected(l); setScreen('result')};
  const current = latestOrder ? tab === 2 : tab === (msg.isPhysicalExam ? 1 : 0);
  const choices = patient.ordenes_disponibles.estudios;
  const required = scene && choices.find(o => o.id === scene.requiredStudy);
  const pending = required && !logs.some(l => l.orderId === required.id);
  const decided = scene && logs.some(l => choices.some(o => o.actionId && o.id === l.orderId));
  const monitor = <Monitor intubated={scene?.speaker === 'Enfermería'} vitals={vitals} initial={patient.initialVitals}/>;
  const back = <button className="back" onClick={() => setScreen('play')}><ArrowLeft size={18}/> Volver al box</button>;
  useLayoutEffect(() => {
    window.scrollTo(0,0);
  }, [screen,tab,last.id,msg.id]);

  return <main className="mission" ref={root}>
    {screen === 'play' ? <>
      <header>
        <img src="/hipocrates.svg" width="32" height="38" alt="Hipócrates"/>
        <button aria-label="Cómo jugar" onClick={() => setGuide(!guide)}><CircleHelp size={20}/></button>
        <button onClick={() => setScreen('record')}><ClipboardList size={17}/> Ficha y registro</button>
        <button className="primary" disabled={busy} onClick={() => setScreen('solve')}>Resolver <ArrowRight size={16}/></button>
      </header>
      <div className="play-area">
        <section>
          <div className="arrival">
            <img alt="" width="78" height="86" src="/paciente.svg"/>
            <div><small>{scene ? 'Borrador · '+scene.setting : 'Box 01 · Enfermería'}</small><h1>Paciente de {patient.age} años</h1>
              <p>{!scene && 'Ya está monitorizada.'} {patient.chiefComplaint}</p></div>
          </div>
          {monitor}
          {(current || (messages.length === 1 && logs.length === 1)) && <div aria-live="polite" className="feedback" key={last.id+msg.id}>
            {latestOrder ? study ?
              <button onClick={() => show(last)}><FlaskConical/><span><small>Resultado listo</small>{last.orderText}</span><ChevronRight/></button>
              : <><small>{last.orderText}</small><p>{last.responseText}</p><b>{last.changes}</b></>
              : messages.length === 1 ? <><small>Tu misión</small><p>{scene ? scene.difficulty+' · '+scene.objective : 'Descubre por qué le falta el aire y decide cómo atenderla. Cuando tengas una hipótesis, toca Resolver.'}</p></>
              : <><small>{busy ? 'Escuchando…' : msg.isPhysicalExam ? 'Exploración de ingreso' : msg.type === 'treatment' ? 'Conducta' : scene?.speaker || 'Paciente'}</small>
                <p>{msg.text.replaceAll('*','')}</p><b>{msg.changes}</b></>}
          </div>}
        </section>
        <section className="choices">
          {guide && <div className="hint"><span>{tabs[tab][2]}</span><button onClick={() => setGuide(false)}>Saltar</button></div>}
          {tab === 0 && (scene?.interview.map(([q]) => q) || questions).map(q => <button key={q} disabled={busy} onClick={() => send(q)}>
            {q}<ChevronRight size={17}/></button>)}
          {tab === 1 && <div className="exams">{(Object.keys(exams) as (keyof typeof exams)[]).filter(k => !scene || patient.physicalExam[k] !== 'Sin datos en el pase.').map(k =>
            <button key={k} disabled={busy} onClick={() => examine(exams[k],patient.physicalExam[k])}>{exams[k]}</button>)}</div>}
          {tab === 2 && <>
            <div className="order-kind">
              <button aria-pressed={!treatment} onClick={() => setTreatment(false)}>Estudios</button>
              <button aria-pressed={treatment} onClick={() => setTreatment(true)}>Conductas</button>
            </div>
            <p>{scene ? treatment ? pending ? 'Antes de decidir, consulta en Estudios · '+required.titulo
              : decided ? 'Decisión registrada. Puedes revisarla en la ficha.' : 'Elige una sola conducta para este intento.'
              : 'Toca para consultar el informe.' : 'Minutos y coste de eficiencia. No restan puntaje clínico.'}</p>
            <div>
              {patient.ordenes_disponibles?.estudios.filter(o => !!o.actionId === treatment).map(o => {
                const existing = logs.find(l => l.orderId === o.id);
                const title = labels[o.id] || o.titulo;
                return <button key={o.id} disabled={busy || !!(scene && treatment && (pending || (decided && !existing)))} onClick={() => existing ? show(existing)
                  : order(resolveHospitalOrder(o.keywords[0],patient),title)}>
                  {title}<span>{existing ? treatment ? 'Registrada' : 'Resultado listo'
                    : scene ? '' : o.tiempo_espera_min+' min · '+(o.costo_puntos ? '−'+o.costo_puntos : '0')}</span>
                </button>;
              })}
            </div>
          </>}
        </section>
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
        <nav>{tabs.map(([title,Icon],i) => <button key={title} aria-pressed={tab===i} onClick={() => setTab(i)}>
          <Icon size={21}/>{title}</button>)}</nav>
      </div>
    </> : <div className="subpage">
      {back}
      {screen === 'record' && <>
        <h1>Ficha y registro</h1>
        <small>{last.timestamp} · Eficiencia {efficiency}/100</small>
        <h3>{patient.patientName} · {patient.age} años · {patient.gender}</h3>
        <p>{patient.chiefComplaint}</p>{monitor}
        <p>Presión arterial {vitals.bpSystolic}/{vitals.bpDiastolic} mmHg</p>
        <details><summary>Antecedentes y síntomas de ingreso</summary>
          {Object.values(patient.history).filter(h => h !== 'Sin datos en el pase.').map(h => <p key={h}>{h}</p>)}
          <p>{patient.currentSymptoms.onset} {[patient.currentSymptoms.painLocation,patient.currentSymptoms.painQuality,patient.currentSymptoms.painIrradiation].filter(v => v !== 'Sin datos en el pase.').join(' ')}</p>
          <p>{patient.currentSymptoms.associatedSymptoms.join(' · ')}</p>
        </details>
        <h2>{logs[0].timestamp} · {logs[0].orderText}</h2><p>{logs[0].responseText}</p>
        <RecordLog speaker={scene?.speaker} logs={logs} messages={messages}/>
      </>}
      {screen === 'result' && selected && <>
        <small>{selected.timestamp} · {selected.department}</small>
        <h1>{selected.orderText}</h1><p>{selected.responseText}</p><b>{selected.changes}</b>
        {Object.entries(selected.valores || {}).map(([name,value]) => <section key={name}><small>{name}</small><p>{value}</p></section>)}
        {selected.imageType === 'xray' && <button className="primary" onClick={radiology}>Ver radiografía</button>}
        {!scene && <p>{selected.waitTimeMin} min simulados · Coste de eficiencia {selected.cost}</p>}
      </>}
      {screen === 'solve' && <>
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
      {back}
    </div>}
  </main>;
}
