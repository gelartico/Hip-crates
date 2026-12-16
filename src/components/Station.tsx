import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ClipboardList, MessagesSquare, Microscope, Pill, X } from 'lucide-react';
import type { ClinicalCase, NursingLogEntry, ChatMessage, ClinicalStage, VitalSigns } from '../types/clinical';
import { ChatTerminal } from './ChatTerminal';
import { HospitalOrderTerminal } from './HospitalOrderTerminal';
import { LeftRobotColumn } from './LeftRobotColumn';
import type { OrderResolution } from '../utils/orderSystem';
import './station.css';
import { respiratoryId } from './Guardia';

interface Props {
  patient: ClinicalCase;
  vitals: VitalSigns;
  stage: ClinicalStage;
  messages: ChatMessage[];
  logs: NursingLogEntry[];
  busy: boolean;
  send: (text: string) => void;
  order: (resolution: OrderResolution, text: string) => void;
  ecg: () => void;
  radiology: () => void;
  evaluate: () => void;
}

const views = [
  {id:'entrevista', label:'Entrevista', icon:MessagesSquare},
  {id:'estudios', label:'Estudios', icon:Microscope},
  {id:'tratamiento', label:'Conducta', icon:Pill},
] as const;

export function Station({patient, vitals, stage, messages, logs, busy, send, order, ecg, radiology, evaluate}: Props) {
  const [view, setView] = useState<typeof views[number]['id'] | 'enfermeria'>('entrevista');
  const [showFile, setShowFile] = useState(false);
  const guard = patient.id === respiratoryId;
  const [guiding, setGuiding] = useState(guard);
  const [highlight, setHighlight] = useState<string>();
  const step = views.findIndex(tab => tab.id === view);
  const guide = guiding && step >= 0 && !showFile && <div className="play-tip">
    <span aria-live="polite"><small>{step+1} / 3</small>
      {['Pregunta aquí', 'Solicita y revisa resultados aquí', 'Registra tu plan aquí'][step]} ↓</span>
    <button onClick={() => setGuiding(false)}>Saltar</button>
    <button className="guide-next" onClick={() => {
      if (step === 2) setGuiding(false);
      else setView(views[step+1].id);
    }}>{step === 2 ? 'Entendido' : 'Siguiente'}</button>
  </div>;
  const root = useRef<HTMLElement>(null);

  // The document scrolls normally. Only the input dock needs to follow the
  // part of the layout viewport obscured by the iOS keyboard.
  useEffect(() => {
    const viewport = window.visualViewport;
    const station = root.current;
    if (!viewport || !station) return;
    let frame = 0;
    const resize = () => {
      const covered = Math.max(0, document.documentElement.clientHeight - viewport.height - viewport.offsetTop);
      station.style.setProperty('--keyboard', viewport.scale === 1 ? covered + 'px' : '0px');
      station.toggleAttribute('data-short', viewport.height < 480);
      cancelAnimationFrame(frame);
      if (viewport.scale !== 1 || !station.querySelector('input:focus')) return;
      // A sticky footer cannot travel above its parent on a very short screen.
      frame = requestAnimationFrame(() => {
        const dock = document.activeElement?.closest('.input-dock');
        if (!dock) return;
        const clipped = dock.getBoundingClientRect().bottom - viewport.offsetTop - viewport.height;
        if (clipped > 1) window.scrollBy(0, Math.ceil(clipped));
      });
    };
    resize();
    viewport.addEventListener('resize', resize);
    viewport.addEventListener('scroll', resize);
    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener('resize', resize);
      viewport.removeEventListener('scroll', resize);
    };
  }, []);

  useLayoutEffect(() => {
    if (!window.matchMedia('(max-width: 950px)').matches) return;
    const tabs = root.current?.querySelector('.station-navigation');
    // Keep the tabs within reach when switching from far down a long record.
    const top = tabs instanceof HTMLElement && !showFile
      ? tabs.parentElement?.getBoundingClientRect().top ?? 0 : -window.scrollY;
    window.scrollTo(0, window.scrollY + Math.min(0, top));
  }, [view, showFile]);

  const latest = logs[logs.length - 1];
  useEffect(() => {
    if (guard && logs.length > 1 && latest.tipo === 'tratamiento') {
      setHighlight(latest.id);
      setView('entrevista');
    }
  }, [guard, latest, logs.length]);

  const deliver = <button className="evaluate" disabled={guard && busy} onClick={evaluate}>
    {guard ? 'Entregar mi caso' : 'Evaluación'}
  </button>;

  return <main data-guard={guard || undefined} ref={root} className={showFile ? 'station file-open' : 'station'}>
    <section className="patient-line">
      <div className="identity">
        <h1>{patient.patientName}</h1>
        <span>{patient.age} años · {patient.gender}</span>
      </div>
      <div className="reason-line"><small>Motivo de consulta</small>{patient.chiefComplaint}</div>
      <button className="file-toggle" onClick={() => setShowFile(!showFile)} aria-expanded={showFile}>
        {showFile ? <X/> : <ClipboardList/>} Ficha
      </button>
      {deliver}
    </section>
    <LeftRobotColumn clinicalCase={patient} vitals={vitals} stage={stage}
      onSelectAction={query => { setShowFile(false); setView('entrevista'); send(query); }}
      onLogs={() => { setShowFile(false); setView('enfermeria'); }} />
    <section className="workbench">
      <div className="station-navigation">
      {guard && <div className="shift-tools">
        <small>02 / 03 · Atender</small>
        {deliver}
        <button onClick={() => { setView('entrevista'); setGuiding(true); }}>Cómo jugar</button>
      </div>}
      <nav aria-label="Actividad clínica">
        {views.map(({id,label,icon:Icon}) => <button key={id} aria-pressed={view===id}
          onClick={() => setView(id)}><Icon size={18}/>{label}</button>)}
      </nav>
      </div>
      <div className="interview" hidden={view!=='entrevista'}>
        <ChatTerminal guide={view === 'entrevista' && guide} highlight={highlight} clinicalCase={patient} messages={messages} logs={logs}
          isSimulating={busy} onSendMessage={send} visible={view==='entrevista' && !showFile}/>
      </div>
      {(['estudios','tratamiento','enfermeria'] as const).map(tab =>
        (guard || view === tab) && <div key={tab} className="order-view" hidden={view !== tab}>
          <HospitalOrderTerminal clinicalCase={patient} activeTab={tab} guide={view === tab && guide}
            logs={logs} onOrderProcessed={order} onOpenEcg={ecg} onOpenRadiology={radiology}/>
        </div>
      )}
    </section>
  </main>;
}
