import React from 'react';
import { Activity, ArrowRight, Shuffle, X } from 'lucide-react';

interface WelcomeStageModalProps {
  isOpen: boolean;
  onSelectModule: (moduleChoice: 1 | 2 | 3 | 4 | 5) => void;
  onClose?: () => void;
}

export const WelcomeStageModal: React.FC<WelcomeStageModalProps> = ({
  isOpen,
  onSelectModule,
  onClose,
}) => {
  if (!isOpen) return null;

  const modules = [
    {
      num: 1,
      title: 'Respiratorio',
      desc: 'Fiebre, tos herrumbrosa y dolor pleurítico derecho. Sospecha de Neumonía (NAC).',
      patientInfo: '34 años · Femenino',
    },
    {
      num: 2,
      title: 'Cardio',
      desc: 'Dolor retroesternal opresivo irradiado a brazo izquierdo y diaforesis 2h. Código Infarto.',
      patientInfo: '58 años · Masculino',
    },
    {
      num: 3,
      title: 'Neuro',
      desc: 'Déficit motor súbito en hemicuerpo derecho y afasia de Broca de 1h. Código Ictus.',
      patientInfo: '67 años · Femenino',
    },
    {
      num: 4,
      title: 'Digestivo',
      desc: 'Dolor epigástrico sordo, saciedad precoz y pérdida de 8 kg. Esófago de Barrett / VEDA.',
      patientInfo: '64 años · Masculino',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 welcome" role="dialog" aria-modal="true" aria-labelledby="start-title">
      <div className="welcome-inner">
        <div className="flex items-center gap-3">
          <Activity className="brand-mark" />
          <strong className="text-xl tracking-tight">Hipócrates</strong>
          <span className="hidden sm:block border-l border-slate-700 pl-3 text-sm text-slate-400">Simulador clínico</span>
          {onClose && <button className="ml-auto grid place-items-center size-11 rounded-xl text-slate-400 hover:bg-slate-800" onClick={onClose} title="Cerrar"><X size={21}/></button>}
        </div>
        <div className="start-heading">
          <h1 id="start-title">Iniciar caso</h1>
          <p>Selecciona un módulo para comenzar la consulta.</p>
          <svg aria-hidden="true" viewBox="0 0 320 80" className="trace">
            <path d="M0 46H40q10 -17 20 0h18l5 7 8 -44 9 61 7 -24h17q15 -31 32 0h49q10 -17 20 0h18l5 7 8 -44 9 61 7 -24h48" />
          </svg>
        </div>
        <div className="module-grid">
          {modules.map(m => (
            <button key={m.num} onClick={() => onSelectModule(m.num as 1 | 2 | 3 | 4)} className="module">
              <svg className="organ" viewBox="0 0 48 48" aria-hidden="true">
                <path d={organPaths[m.num - 1]} />
              </svg>
              <span>
                <span className="module-title">{m.title}</span>
                <span className="text-sm text-slate-400">{m.patientInfo}</span>
              </span>
              <ArrowRight className="module-arrow" size={20}/>
              <span className="module-summary">{m.desc}</span>
            </button>
          ))}
        </div>
        <button onClick={() => onSelectModule(5)} className="module random-case">
          <Shuffle size={21} className="text-cyan-300 justify-self-center" />
          <span>Caso aleatorio</span>
          <ArrowRight size={20} className="module-arrow"/>
        </button>
      </div>
    </div>
  );
};

const organPaths = [
  'M22 4v14l-9 9m13-23v14l9 9M19 14C13 9 4 29 5 39c1 6 8-1 14-2 3-1 3-9 3-14m7-9c6-5 15 15 14 25-1 6-8-1-14-2-3-1-3-9-3-14M14 26l-4 1m24-1 4 1',
  'M24 41 7 24C-4 10 14 0 24 14 34 0 52 10 41 24Z M8 23h9l4-7 5 15 4-8h10',
  'M24 10C24 2 13 3 13 11 7 11 5 17 8 21 2 24 4 32 10 33 8 40 17 44 21 40l3-3V10C24 2 35 3 35 11 41 11 43 17 40 21 46 24 44 32 38 33 40 40 31 44 27 40l-3-3M13 11q0 5 5 5m17-5q0 5-5 5M10 33q6 0 6-6m22 6q-6 0-6-6M8 21h4m28 0h-4M24 23l-5-3m5 3 5-3',
  'M16 4v5c0 7 8 7 5 14S5 24 5 37v5m17-38v5q0 5 5 3C40 4 48 23 37 34c-10 10-18-2-23 1q-3 1-3 7m18-11q8-1 8-10',
];
