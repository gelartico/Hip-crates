import { useEffect, useRef, useState } from 'react';
import { ClipboardList, MessagesSquare, Microscope, Pill, X } from 'lucide-react';
import type { ClinicalCase, NursingLogEntry, ChatMessage, ClinicalStage, VitalSigns } from '../types/clinical';
import { ChatTerminal } from './ChatTerminal';
import { HospitalOrderTerminal } from './HospitalOrderTerminal';
import { LeftRobotColumn } from './LeftRobotColumn';
import type { OrderResolution } from '../utils/orderSystem';
import './station.css';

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
  const root = useRef<HTMLElement>(null);

  // Safari keeps the layout viewport tall when the keyboard covers the bottom.
  useEffect(() => {
    const viewport = window.visualViewport;
    const frame = root.current?.parentElement;
    if (!viewport || !frame) return;
    function resize() {
      if (!frame || !viewport || viewport.scale !== 1) return;
      frame.style.height = viewport.height + 'px';
      frame.style.top = viewport.offsetTop + 'px';
    }
    resize();
    viewport.addEventListener('resize', resize);
    viewport.addEventListener('scroll', resize);
    return () => {
      viewport.removeEventListener('resize', resize);
      viewport.removeEventListener('scroll', resize);
    };
  }, []);

  return <main ref={root} className={showFile ? 'station file-open' : 'station'}>
    <section className="patient-line">
      <div className="identity">
        <h1>{patient.patientName}</h1>
        <span>{patient.age} años · {patient.gender}</span>
      </div>
      <div className="reason-line"><small>Motivo de consulta</small>{patient.chiefComplaint}</div>
      <button className="file-toggle" onClick={() => setShowFile(!showFile)} aria-expanded={showFile}>
        {showFile ? <X/> : <ClipboardList/>} Ficha
      </button>
      <button className="evaluate" onClick={evaluate}>Evaluación</button>
    </section>
    <LeftRobotColumn clinicalCase={patient} vitals={vitals} stage={stage}
      onSelectAction={query => { setShowFile(false); setView('entrevista'); send(query); }}
      onLogs={() => { setShowFile(false); setView('enfermeria'); }} />
    <section className="workbench">
      <nav aria-label="Actividad clínica">
        {views.map(({id,label,icon:Icon}) => <button key={id} aria-pressed={view===id}
          onClick={() => setView(id)}><Icon size={18}/>{label}</button>)}
      </nav>
      <div className="interview" hidden={view!=='entrevista'}>
        <ChatTerminal clinicalCase={patient} messages={messages} logs={logs}
          isSimulating={busy} onSendMessage={send} visible={view==='entrevista' && !showFile}/>
      </div>
      {view!=='entrevista' && <HospitalOrderTerminal clinicalCase={patient} activeTab={view}
        logs={logs} onOrderProcessed={order} onOpenEcg={ecg} onOpenRadiology={radiology}/>}
    </section>
  </main>;
}
