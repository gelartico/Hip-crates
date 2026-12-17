import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronRight, FlaskConical } from 'lucide-react';
import type { ClinicalCase } from '../types/clinical';
import { processStudentInteraction } from '../utils/clinicalEngine';
import { Monitor, questions, tabs } from './Mission';

const steps = [
  ['Hablar', 'Toca Hablar para entrevistar.'],
  ['ask', 'Pregunta cuándo empezó la fiebre.'],
  ['Explorar', 'Toca Explorar para examinar.'],
  ['skin', 'Revisa la piel de la paciente.'],
  ['Ordenar', 'Toca Ordenar para pedir estudios.'],
  ['order', 'Solicita el hemograma.'],
  ['open', 'Abre el resultado del hemograma.'],
  ['solve', 'Toca Resolver para preparar la entrega.'],
  ['hypothesis', 'Elige la hipótesis de práctica.'],
  ['plan', 'Elige el siguiente paso.'],
  ['deliver', 'Confirma tu entrega de práctica.'],
] as const;
type Action = typeof steps[number][0];

export function Tutorial({patient,finish}:{patient:ClinicalCase; finish:()=>void}) {
  const [index,setIndex] = useState(0);
  const [action,hint] = steps[index];
  const root = useRef<HTMLElement>(null);
  const [answer,setAnswer] = useState('');
  const [finding,setFinding] = useState('');
  const [report,setReport] = useState('');
  const [hypothesis,setHypothesis] = useState('');
  const [plan,setPlan] = useState('');
  const solving = ['hypothesis','plan','deliver'].includes(action);

  useLayoutEffect(() => {
    const target = root.current?.querySelector<HTMLButtonElement>('button:enabled');
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:'nearest'});
  }, [index]);

  function control(id:Action) {
    return {
      disabled: action !== id,
      'aria-describedby': action === id ? 'practice-step' : undefined,
      onClick: () => {
        if (id !== action) return;
        switch (id) {
          case 'ask':
            setAnswer(processStudentInteraction(questions[0],patient,patient.initialVitals,'initial',[]).reply);
            break;
          case 'skin': setFinding(patient.physicalExam.skin.replaceAll('*','')); break;
          case 'order': setReport(patient.complementaryStudies.hemogram.replaceAll('*','')); break;
          case 'hypothesis': setHypothesis('Causa por determinar'); break;
          case 'plan': setPlan('Ampliar estudios'); break;
          case 'deliver': finish(); return;
        }
        setIndex(index+1);
      },
    };
  }

  const feedback = report ? (action === 'open' ? 'Hemograma solicitado.' : report)
    : finding || answer || 'Tengo fiebre y tos. Me falta el aire.';
  return <main className="mission practice" ref={root}>
    <header>
      <img src="/hipocrates.svg" alt="" width="29" height="34"/>
      <span>Práctica · Sin puntaje</span>
      {!solving && <button className="primary" {...control('solve')}>Resolver <ArrowRight size={16}/></button>}
    </header>
    <div className="coach" id="practice-step" aria-live="polite" aria-atomic="true">
      <small>Paso {index+1} de {steps.length}</small>
      <div className="track" aria-hidden="true">{steps.map(([id],i) =>
        <span key={id} className={i<=index ? 'filled' : ''}/>)}</div>
      <strong>{hint}</strong>
    </div>
    {solving ? <section className="practice-plan">
      <h2>¿Qué sospechas y cuál es tu siguiente paso?</h2>
      <p>Ensaya la entrega con estas opciones de ejemplo.</p>
      <small>Hipótesis</small>
      <button {...control('hypothesis')}>{hypothesis || 'Causa por determinar'} {hypothesis && <Check/>}</button>
      <small>Siguiente paso</small>
      <button {...control('plan')}>{plan || 'Ampliar estudios'} {plan && <Check/>}</button>
      <button className="primary" {...control('deliver')}>Confirmar entrega <ArrowRight size={18}/></button>
    </section> : <>
      <article aria-live="polite">
        <div className="arrival">
          <img src="/paciente.svg" alt="" width="50" height="55"/>
          <h1>Paciente de {patient.age} años</h1>
        </div>
        <Monitor vitals={patient.initialVitals} initial={patient.initialVitals}/>
        <div className="feedback" key={feedback}>
          <small>{report ? 'Laboratorio' : finding ? 'Exploración' : 'Paciente'}</small>
          {feedback}
        </div>
      </article>
      <div className="controls">
        {action === 'ask' && <button {...control('ask')}>{questions[0]} <ChevronRight/></button>}
        {action === 'skin' && <button {...control('skin')}>Piel <ChevronRight/></button>}
        {action === 'order' && <button {...control('order')}>Hemograma <ChevronRight/></button>}
        {action === 'open' && <button {...control('open')}><FlaskConical/> Resultado listo <ChevronRight/></button>}
        <nav>{tabs.map(([id,Icon]) => <button key={id} {...control(id)}><Icon size={21}/>{id}</button>)}</nav>
      </div>
    </>}
  </main>;
}
