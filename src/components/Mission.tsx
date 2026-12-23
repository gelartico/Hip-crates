import {Trust} from '../components/Trust';
import { ConductControls } from './ConductControls';
import { StudyMedia } from './StudyMedia';
import type { Scenario } from '../data/drafts/topic04';
import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, CircleHelp, ClipboardCheck, ClipboardList, FlaskConical, MessagesSquare, Send, Stethoscope } from 'lucide-react';
import type { ChatMessage, ClinicalCase, NursingLogEntry, VitalSigns } from '../types/clinical';
import { resolveCatalogOrder, type OrderResolution } from '../utils/orderSystem';
import { RecordLog, type Decision } from './Guardia';
import { useKeyboard } from './useKeyboard';

const legacyTabs = [
  ['Hablar', MessagesSquare, 'Escribe tu pregunta o prueba una sugerencia.'],
  ['Explorar', Stethoscope, 'Elige qué parte del examen revisar.'],
  ['Ordenar', FlaskConical, 'Pide un estudio o indica una conducta.'],
] as const;
export const tabs = [
  legacyTabs[0],legacyTabs[1],
  ['Estudios', FlaskConical, 'Solicita un estudio y abre su resultado.'],
  ['Decidir', ClipboardCheck, 'Registra tu plan y comprueba el resumen antes de finalizar.'],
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

export {Monitor} from './Monitor';
import {Monitor,patientArt,category} from './Monitor';

export function Mission({scene,patient,vitals,messages,logs,busy,efficiency,canLeave,send,examine,order,submit}:Props) {
  const provisional = scene?.provisional;
  const legacy = scene && !provisional;
  const [opened,setOpened] = useState<string[]>([]);
  const navigation = legacy ? legacyTabs : tabs;
  const diagnosis=useRef<HTMLElement>(null);
  const [warning,setWarning] = useState(false);

  const treatments = useRef<HTMLElement>(null);
  const returnToChoice = () => {
    setWarning(false);
    treatments.current?.scrollIntoView({block:'start'});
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
  const question=useRef<HTMLInputElement>(null);
  const response=useRef<HTMLDivElement>(null);
  useKeyboard(root);
  const last = logs.at(-1)!;
  const recent=tab===0 ? messages.filter(m=>m.type==='anamnesis').at(-1) : undefined;
  const msg = recent || messages.at(-1)!;
  const latestOrder = logs.length > 1 && last.afterMessages === messages.length;
  const study = last.tipo === 'imagen' || last.tipo === 'valores';
  const show = (l:NursingLogEntry) => {
    const id = l.orderId;
    if (id) setOpened(prev=>[...new Set([...prev,id])]);
    setSelected(l);
    setScreen('result');
  };
  const current = !!recent || (latestOrder ? tab === 2 : tab === (msg.isPhysicalExam ? 1 : 0));
  const choices = patient.ordenes_disponibles.estudios;
  const actions = logs.filter(l => l.actionId);
  const registered = provisional ? actions.slice(-1) : actions;
  const visibleLogs = logs.map(l => l.orderId && !l.actionId && !opened.includes(l.orderId)
    ? {...l,responseText:'Resultado listo. Ábrelo en Estudios.'} : l);
  const apply = (id:string) => {
    const picked=choices.find(o=>o.id===id && o.actionId);
    if (!picked || busy || registered.some(l => l.actionId === picked.actionId)) return;
    order(resolveCatalogOrder(picked),labels[picked.id] || picked.titulo);
  };
  const deliver = () => { setWarning(false); submit({hypothesis:hypothesis.trim(), plan:registered.map(l => l.orderText).join(' · ')}); };
  const required = scene && choices.find(o => o.id === scene.requiredStudy);
  const pending = required && !logs.some(l => l.orderId === required.id);
  const decided = scene && logs.some(l => choices.some(o => o.actionId && o.id === l.orderId));
  const studies=logs.filter(l=>l.orderId && !l.actionId);
  const reviewed=studies.filter(l=>opened.includes(l.orderId!)).length;
  const monitor=<Monitor vitals={vitals} initial={patient.initialVitals} intake={scene?.intake}
    intubated={!!provisional||scene?.speaker==='Enfermería'}
    exam={messages.filter(m=>m.isPhysicalExam).map(m=>m.text).join(' ')}
    posture={opened.includes('posture')?studies.find(l=>l.orderId==='posture')?.responseText:undefined} glucose={opened.includes('glucose')?studies.find(l=>l.orderId==='glucose')?.responseText:undefined}/>;
  useLayoutEffect(()=>{
    const bar=root.current?.querySelector('.controls');
    if(!bar)return;
    const observer=new ResizeObserver(()=>root.current?.style.setProperty('--dock',bar.getBoundingClientRect().height+'px'));
    observer.observe(bar);
    return ()=>observer.disconnect();
  },[screen]);
  const back = <button className="back" onClick={() => setScreen('play')}><ArrowLeft size={18}/> Volver al box</button>;
  useLayoutEffect(() => {
    window.scrollTo(0,0);
  }, [screen,tab]);
  useLayoutEffect(() => {
    if(recent && question.current===document.activeElement){
      response.current?.scrollIntoView({block:'start'});
    }else if (tab !== 3) window.scrollTo(0,0);
  }, [last.id,msg.id]);
  useLayoutEffect(() => {
    if (warning) root.current?.querySelector<HTMLButtonElement>('.delivery-warning button')?.focus();
  }, [warning]);

  return <main className="mission" ref={root}>
    {screen === 'play' ? <>
      <header>
        <a className="brand-home" href={window.location.pathname} aria-label="Hipócrates: volver al inicio"
          onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            if ((messages.length>1||logs.length>1||hypothesis.trim()||draft.trim()) && !canLeave()) event.preventDefault();
          }}>
          <img src="/hipocrates.svg" width="32" height="38" alt=""/>
        </a>
        <button aria-label="Cómo jugar" onClick={() => setGuide(!guide)} aria-expanded={guide}><CircleHelp size={20}/></button>
        <button onClick={() => setScreen('record')}><ClipboardList size={17}/> Ficha y registro</button>
        {legacy ? <button className="primary" disabled={busy} onClick={() => setScreen('solve')}>Resolver <ArrowRight size={16}/></button>
          : tab===3 ? null : <button className="primary" aria-label="Ir a Decidir" onClick={() => {setTab(3); window.scrollTo(0,0)}}>Decidir <ArrowRight size={16}/></button>}
      </header>
      <div className={tab === 3 ? 'play-area deciding' : 'play-area'}>
        <section>
          <div className="arrival">
            <img alt="" width="78" height="86" src={patientArt(patient)}/>
            <div><small>{scene ? (provisional && !import.meta.env.FACULTY ? scene.setting : 'Borrador · '+scene.setting) : 'Box 01 · Enfermería'}</small><h1>Paciente de {patient.age} años</h1>
              <p>{!scene && 'Ya está monitorizada.'} {patient.chiefComplaint}</p></div>
          </div>
          {monitor}
          {tab===3&&<details className="round-summary" open={window.matchMedia("(min-width:900px)").matches}><summary>Resumen · {provisional?(registered.length?'Plan registrado':'Sin plan'):registered.length+' aplicadas'}</summary>
            <p>{patient.chiefComplaint}</p><p>{hypothesis||'Sin hipótesis'}</p>
            {registered.map(l=><p key={l.id}>{l.orderText}</p>)}
          </details>}
          {tab !== 3 && (current || (messages.length === 1 && logs.length === 1)) && <div ref={response} aria-live="polite" className={recent?"feedback interview-reply":"feedback"} key={last.id+msg.id}>
            {latestOrder && !recent ? study ?
              <button className="ready-study" onClick={() => show(last)}>
                <span><small>{last.orderId&&opened.includes(last.orderId)?'Resultado revisado':'Resultado listo'}</small>{last.orderText}</span>
                <strong>Ver resultado <ChevronRight size={16}/></strong>
              </button>
              : <><small>{last.orderText}</small><p>{last.responseText}</p><b>{last.changes}</b></>
              : messages.length === 1 ? <><small>Tu misión</small><p>{scene ? scene.difficulty+' · '+scene.objective : 'Descubre por qué le falta el aire y decide cómo atenderla. Cuando tengas una hipótesis, toca Decidir.'}</p></>
              : <><small>{busy ? 'Escuchando…' : msg.isPhysicalExam ? 'Exploración de ingreso' : msg.type === 'treatment' ? 'Conducta' : scene?.speaker || 'Paciente'}</small>
                <p>{msg.text.replaceAll('*','')}</p><b>{msg.changes}</b></>}
          </div>}
        </section>
        {tab === 3 ? <section className="decision-panel">
          <div className="rule">{guide&&<small>Cómo jugar · Decidir</small>}<strong>{provisional?'Plan único':'Conductas acumulativas'}</strong>
            <p>{provisional?'Cuenta solo el último plan registrado. Confirmar un reemplazo deja sin efecto el anterior.':'Cada medida aplicada cuenta una sola vez. Puedes registrar varias.'} Elegir una hipótesis o leer una tarjeta no suma puntos.</p></div>
          {guide&&<p className="decide-guide">Usa el botón de la tarjeta y verifica tu registro en «Tu entrega».</p>}
          <section ref={diagnosis}>
            <h2><b>1</b> Hipótesis diagnóstica</h2>
            <div className="picks">{(scene?.hypotheses || hypotheses).map(h =>
              <button key={h} aria-pressed={hypothesis===h} onClick={() => setHypothesis(h)}>{h}</button>)}</div>
            <input aria-label="Hipótesis" value={hypothesis} placeholder="O escribe tu hipótesis…" onChange={e => setHypothesis(e.target.value)}/>
            <p>La hipótesis no se califica.</p>
          </section>
          <section ref={treatments}>
            <h2><b>2</b> Conducta médica</h2>
            <ConductControls singlePlan={!!provisional} register={apply} busy={busy}
              options={choices.filter(o => o.actionId).map(o => ({
                id:o.id, title:labels[o.id] || o.titulo, registered:registered.some(l => l.actionId === o.actionId),
                detail:provisional ? undefined : o.tiempo_espera_min+' min · '+(o.costo_puntos ? '−'+o.costo_puntos : '0')+' eficiencia',
              }))}/>
            {last.actionId && last.changes && <div className="feedback">{last.responseText} <b>{last.changes}</b></div>}
          </section>
          <section className="submission">
            <small>Tu entrega</small>
            <b>Hipótesis</b>
            {hypothesis.trim()?<p>{hypothesis.trim()}</p>:<button onClick={()=>diagnosis.current?.scrollIntoView()}>Formular hipótesis ↑</button>}
            <b>{provisional?'Plan actual':'Conductas registradas'}</b>
            {registered.length ? <ul>{registered.map(l =>
              <li key={l.id}>{l.timestamp && l.timestamp+' · '}{l.orderText}</li>)}</ul> : <button onClick={returnToChoice}>Registrar una conducta ↑</button>}
          </section>
          {warning && <dialog ref={el => {if (el && !el.open) el.showModal()}} className="delivery-warning"
            aria-labelledby="warning-title" onCancel={() => setWarning(false)}>
            <h2 id="warning-title">{!registered.length?'No registraste ninguna conducta':'Falta tu hipótesis'}</h2>
            {!registered.length && <p>Si entregas ahora, no se acreditará ningún criterio de conducta.</p>}
            {!hypothesis.trim() && <button onClick={()=>{setWarning(false);diagnosis.current?.scrollIntoView()}}>Formular hipótesis</button>}
            {!registered.length && <button className="primary" onClick={returnToChoice}>Volver a decidir</button>}
            <button onClick={deliver}>Entregar igual</button>
          </dialog>}
        </section> : <section className="choices">
          {guide && <div className="hint"><span>{navigation[tab][2]}</span><button onClick={() => setGuide(false)}>Saltar</button></div>}
          {tab === 0 && <small className="suggested">Preguntas sugeridas</small>}
          {tab === 0 && (scene?.interview.map(([q]) => q) || questions).map(q => <button key={q} disabled={busy} onClick={() => send(q)}>
            {q}<ChevronRight size={17}/></button>)}
          {tab === 1 && <div className="exams">{(Object.keys(exams) as (keyof typeof exams)[]).filter(k => !scene || patient.physicalExam[k] !== 'Sin datos en el pase.').map(k =>
            <button key={k} disabled={busy} onClick={() => examine(exams[k],patient.physicalExam[k])}>{exams[k]}</button>)}</div>}
          {tab === 2 && <>
            {!treatment&&<p role="status" className="study-count">Estudios solicitados · {studies.length}
              {studies.length>0&&<><br/>{reviewed<studies.length?'Resultados pendientes de revisar · '+(studies.length-reviewed):'Estudios revisados ('+reviewed+'/'+studies.length+')'}</>}</p>}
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
                  <div>{title}{!treatment&&<small aria-hidden="true">{category(o.id)}</small>}</div><span>{locked ? 'Abre la ecografía' : existing ? treatment ? 'Registrada' : 'Ver resultado'
                    : scene ? 'Solicitar' : o.tiempo_espera_min+' min · '+(o.costo_puntos ? '−'+o.costo_puntos : '0')}</span>
                </button>;
              })}
            </div>
            {provisional?.unlock && Object.entries(provisional.unlock).map(([id,need])=>{
              const pre=choices.find(o=>o.id===need);
              const result=logs.find(l=>l.orderId===need);
              if(!pre || opened.includes(need))return null;
              return <aside className="prerequisite" key={id}>
                Para habilitar {choices.find(o=>o.id===id)?.titulo}, revisa {pre.titulo}.
                <button disabled={busy} onClick={()=>result?show(result):order(resolveCatalogOrder(pre),pre.titulo)}>
                  {result?'Abrir resultado':'Solicitar ahora'}</button>
              </aside>
            })}
            {!legacy && <button className="to-decide" onClick={()=>setTab(3)}>Pasar a Decidir <ArrowRight size={16}/></button>}
          </>}
        </section>}
      </div>
      <div className="controls input-dock">
        {tab === 0 && <form className="ask-patient" onSubmit={e => {
          e.preventDefault();
          if (!busy && draft.trim()) {send(draft); setDraft(''); question.current?.focus({preventScroll:true})}
        }}>
          <input ref={question} maxLength={500} autoComplete="off" autoCapitalize="sentences" placeholder="Escribe una pregunta…" aria-label="Pregunta libre" value={draft}
            onChange={e => setDraft(e.target.value)} enterKeyHint="send"/>
          <button type="submit" onMouseDown={e=>{
            if(document.activeElement===question.current)e.preventDefault();
          }} aria-label="Preguntar" disabled={busy || !draft.trim()}><Send size={20}/></button>
        </form>}
        {tab===3 && <button className="primary finalize" disabled={busy}
          onClick={()=>registered.length && hypothesis.trim()?deliver():setWarning(true)}>Finalizar guardia <ArrowRight size={18}/></button>}
        <nav>{navigation.map(([title,Icon],i) => <button key={title} aria-pressed={tab===i} onClick={() => setTab(i)}>
          <Icon size={21}/>{title}</button>)}</nav>
      </div>
    </> : <div className={screen==='result' ? 'subpage study-result' : 'subpage'}>
      {screen==='result' ? <div className="result-bar">{back}{selected?.timestamp&&<time>{selected.timestamp}</time>}</div> : back}
      {screen === 'record' && <>
        <h1>Ficha y registro</h1>
        {!scene&&<small>{last.timestamp} · Eficiencia {efficiency}/100</small>}
        <h3>{patient.age} años · {patient.gender}</h3>
        {monitor}
        <h2>Registro de la guardia</h2>
        <Trust caseId={patient.id}/>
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
        <footer>{category(selected.orderId||'')}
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
