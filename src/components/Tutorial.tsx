import { useLayoutEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronRight } from 'lucide-react';
import type { ClinicalCase } from '../types/clinical';
import { processStudentInteraction } from '../utils/clinicalEngine';
import { Monitor, questions, tabs } from './Mission';

export type TutorialChoice = 'complete' | 'skipped';

const steps = [
  {hint:'Pregunta cuándo empezó la fiebre.', action:questions[0], label:'Paciente'},
  {hint:'Revisa un hallazgo del examen físico.', action:'Examinar la piel', label:'Exploración'},
  {hint:'Abre el informe del laboratorio.', action:'Resultado listo · Hemograma', label:'Hemograma'},
  {hint:'Registra la conducta antes de entregar.', action:'Registrar conducta', label:'Conducta registrada'},
];

export function Tutorial({patient,finish}:{patient:ClinicalCase; finish:(choice:TutorialChoice)=>void}) {
  const [index,setIndex] = useState(0);
  const [results,setResults] = useState<string[]>([]);
  const [title,Icon] = tabs[index];
  const step = steps[index];
  const last = index === steps.length-1;
  const result = results[index];

  useLayoutEffect(() => { window.scrollTo(0,0); },[index]);

  // Practice stays local. Moving between pages never calls this handler.
  function practice() {
    const response = [
      () => processStudentInteraction(questions[0],patient,patient.initialVitals,'initial',[]).reply,
      () => patient.physicalExam.skin.replaceAll('*',''),
      () => patient.complementaryStudies.hemogram.replaceAll('*',''),
      () => 'Medida de práctica',
    ][index]();
    const next = [...results];
    next[index] = response;
    setResults(next);
  }

  return <main className="mission practice">
    <header>
      <img src="/hipocrates.svg" alt="" width="30" height="35"/>
      <span>Práctica · Sin puntaje</span>
    </header>
    <article>
      <div aria-live="polite" aria-atomic="true">
        <small>Paso {index+1} de {steps.length}</small>
        <div className="track" aria-hidden="true">{steps.map(({label},i) =>
          <span key={label} className={i<=index ? 'filled' : ''}/>)}</div>
        <h1><Icon/>{title}</h1>
        <p>{step.hint}</p>
      </div>
      {last ? <>
        <small>Qué sospechas</small>
        <p>Causa por determinar</p>
        <small>Qué vas a hacer</small>
        <p>Medida de práctica</p>
      </> : <>
        <div className="arrival">
          <img src="/paciente.svg" alt="" width="50" height="55"/>
          <b>Paciente de {patient.age} años</b>
        </div>
        <Monitor vitals={patient.initialVitals} initial={patient.initialVitals}/>
      </>}
      <button key={title} className="try-action" disabled={!!result} onClick={practice}>
        {step.action}{result ? <Check size={18}/> : <ChevronRight size={18}/>}
      </button>
      <div aria-live="polite">
        {result && <div className="feedback"><small>{step.label}</small>{result}</div>}
      </div>
      {last && <div className="handover">
        <small>Revisar y entregar</small>
        {result ? 'En la guardia, revisa el resumen y toca «Confirmar entrega».' :
          'Solo las conductas registradas aparecen en el resumen de «Confirmar entrega».'}
      </div>}
    </article>
    <footer>
      <div>
        <button disabled={index===0} onClick={() => setIndex(index-1)}><ArrowLeft size={18}/> Atrás</button>
        <button className="primary" onClick={() => last ? finish('complete') : setIndex(index+1)}>
          {last ? 'Terminar' : 'Siguiente'} <ArrowRight size={18}/>
        </button>
      </div>
      <button onClick={() => finish('skipped')}>Omitir tutorial</button>
    </footer>
  </main>;
}
