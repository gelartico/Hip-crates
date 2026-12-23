import {Trust} from '../components/Trust';
import { ConductControls } from './ConductControls';
import { useLayoutEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronRight } from 'lucide-react';
import type { ClinicalCase } from '../types/clinical';
import { processStudentInteraction } from '../utils/clinicalEngine';
import {patientArt} from './Monitor';
import { Monitor, questions, tabs } from './Mission';

export type TutorialChoice = 'complete' | 'skipped';

const steps = [
  {hint:'Pregunta cuándo empezó la fiebre.', action:questions[0], label:'Paciente'},
  {hint:'Revisa un hallazgo del examen físico.', action:'Examinar la piel', label:'Exploración'},
  {hint:'Abre el informe del laboratorio.', action:'Resultado listo · Hemograma', label:'Hemograma'},
  {hint:'Prueba las dos reglas de registro. Cada guardia usa una.', action:'Aplicar', label:'Conducta registrada'},
];

export function Tutorial({patient,finish}:{patient:ClinicalCase; finish:(choice:TutorialChoice)=>void}) {
  const [index,setIndex] = useState(0);

  const [plan,setPlan]=useState('');
  const [registered,setRegistered] = useState<string[]>([]);
  const [results,setResults] = useState<string[]>([]);
  const [title,Icon] = tabs[index];
  const step = steps[index];
  const last = index === steps.length-1;
  const result = last ? registered.at(-1) : results[index];

  useLayoutEffect(() => { window.scrollTo(0,0); },[index]);
  useLayoutEffect(() => {
    if (registered.length) document.querySelector('.practice .feedback')?.scrollIntoView({block:'center'});
  }, [registered]);

  // Practice stays local. Moving between pages never calls this handler.
  function practice() {
    const response = [
      () => processStudentInteraction(questions[0],patient,patient.initialVitals,'initial',[]).reply,
      () => patient.physicalExam.skin.replaceAll('*',''),
      () => patient.complementaryStudies.hemogram.replaceAll('*',''),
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
        <h2>Medidas acumulativas</h2>
        <p>En un cuadro respiratorio, practica dos medidas independientes.</p>
        <p>Repite esto por cada conducta que quieras aplicar.</p>
        <ConductControls
          options={['Oxígeno nasal','Control de la fiebre'].map(title => ({
            id:title, title, registered:registered.includes(title),
          }))}
          register={choice => {
            if (!choice || registered.includes(choice)) return;
            setRegistered([...registered,choice]);

          }}/>
        <div aria-live="polite">
          {result && <div className="feedback">Conducta registrada · {result}</div>}
          <small>Conductas registradas</small>
          {result ? <ul>{registered.map(title => <li key={title}>{title}</li>)}</ul> : 'Ninguna'}
        </div>
        <h2>Plan único</h2>
        <p>Tras un desmayo, registra un plan y prueba a cambiarlo. Son ejemplos de práctica, sin indicación de cuál elegir.</p>
        <ConductControls singlePlan register={setPlan} options={['Evaluación urgente monitorizada','Educación y medidas preventivas'].map(title=>({title,id:title,registered:title===plan}))}/>
        <p aria-live="polite">Plan actual · {plan||'Sin registrar'}</p>
      </> : <>
        <div className="arrival">
          <img src={patientArt(patient)} alt="" width="50" height="55"/>
          <b>Paciente de {patient.age} años</b>
        </div>
        <Monitor vitals={patient.initialVitals} initial={patient.initialVitals}/>
      </>}
      {!last && <><button key={title} className="try-action" disabled={!!result} onClick={practice}>
        {step.action}{result ? <Check size={18}/> : <ChevronRight size={18}/>}
      </button>
      <div aria-live="polite">
        {result && <div className="feedback"><small>{step.label}</small>{result}</div>}
      </div>
      </>}
      {last && <div className="handover">
        <small>Revisar y entregar</small>
        {result ? 'En la guardia, revisa el resumen y toca «Finalizar guardia».' :
          'Solo las conductas registradas aparecen en el resumen de «Finalizar guardia».'}
      </div>}
      <Trust/>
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
