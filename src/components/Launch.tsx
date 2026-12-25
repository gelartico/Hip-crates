import type {Round} from '../account/play';
import {Trust} from '../components/Trust';
import { useLayoutEffect, useState } from 'react';
import { Tutorial, type TutorialChoice } from './Tutorial';
import { RotateCcw, GraduationCap, ArrowLeft, ArrowRight, Brain, ChevronRight, HeartPulse, Hospital, Layers, Shuffle, Stethoscope, Wind } from 'lucide-react';
import type { ClinicalCase } from '../types/clinical';
import type { Scenario } from '../data/drafts/topic04';
import { Dashboard, type Page } from '../account/Dashboard';
import { respiratoryId } from './Guardia';

const systems = [
  ['Respiratorio', Wind], ['Cardiovascular', HeartPulse], ['Neurológico', Brain],
  ['Digestivo', Stethoscope], ['Trauma', Hospital],
] as const;

// One explicit allowlist for both paths. Legacy modules and the review bank
// are not student missions, even if they have a ClinicalCase.
const systemLabels = {respiratorio:'Respiratorio',cardio:'Cardiovascular',digestivo:'Digestivo',neuro:'Neurológico'};
const original = [
  {id: respiratoryId, system:'Respiratorio', title:'Una puntada al respirar', difficulty:'Inicial'},
];

const completionKey = 'hipocrates.tutorial.v1';

function savedChoice(): TutorialChoice | null {
  try {
    const value = localStorage.getItem(completionKey);
    return value === 'complete' || value === 'skipped' ? value : null;
  } catch { return null; }
}

export function Launch({initialPage,patient, scene, start, approved, selectCase}: {
  initialPage:Page|'intake';
  approved:ReturnType<typeof import('../data/drafts/respiratory').respiratoryBank>;
  selectCase:(id:string,round?:Round)=>void;
  patient:ClinicalCase; scene?:Scenario; start:()=>void;
}) {
  const enabled = [...original,...approved.map(({patient,scene})=>({
    id:patient.id,system:systemLabels[patient.clinicalModule!],title:patient.title,difficulty:scene.difficulty,
  }))];
  const intake = scene?.intake ?? approved.find(m=>m.patient.id===patient.id)?.scene.intake;
  const [choice,setChoice] = useState(savedChoice);
  const [storageFailed,setStorageFailed] = useState(false);
  const [page,setPage] = useState<Page|'tutorial'|'systems'|'cases'|'intake'>(scene ? 'intake' : initialPage);
  const [system,setSystem] = useState('');
  const [selected,setSelected] = useState<typeof enabled[number]|undefined>(()=>initialPage==='intake'?enabled.find(c=>c.id===patient.id):undefined);
  const choose = (item:typeof enabled[number],round?:Round) => {
    if (!choice) remember('skipped');
    selectCase(item.id,round);
    setSelected(item);
    setPage('intake');
  };
  useLayoutEffect(() => { window.scrollTo(0,0); },[page]);
  function remember(value:TutorialChoice) {
    // Leaving a voluntary replay doesn't undo an earlier completion.
    if (choice === 'complete') return;
    try { localStorage.setItem(completionKey,value); }
    catch { setStorageFailed(true); }
    setChoice(value);
  }
  function finish(value:TutorialChoice) {
    remember(value);
    setPage('select');
  }
  if (page === 'tutorial') return <Tutorial patient={patient} finish={finish}/>;

  const back = page === 'select' ? 'home' : page === 'cases' ? 'systems' : 'select';
  const menu = <main className="report launch">
    {(import.meta.env.FACULTY || import.meta.env.TEACHER_BUILD) && scene ? <a href={scene.provisional ? '?' : '?revision=04'}><ArrowLeft/> Panel docente</a> :
      <button onClick={() => {selectCase(respiratoryId); setPage(back)}}><ArrowLeft size={18}/>
        {back === 'home' ? 'Portada' : back === 'systems' ? 'Volver a sistemas' : 'Volver al selector'}</button>}
    <small>{import.meta.env.FACULTY && scene?.provisional ? 'Borrador · Revisión docente' : scene ? 'Borrador · '+scene.setting : 'Hipócrates · Guardia'}</small>
    {page === 'select' && <>
      <h1>Elige tu guardia</h1>
      {storageFailed && <p>No se pudo guardar tu preferencia en este navegador.</p>}
      {!choice && <div className="intro">
        <small>Opcional · 4 pasos</small>
        <button className="option" onClick={() => setPage('tutorial')}><GraduationCap/> Iniciar tutorial <ChevronRight/></button>
        <button onClick={() => finish('skipped')}>Omitir tutorial</button>
      </div>}
      <button className="primary" onClick={() => {
        if (!choice) remember('skipped');
        setPage('systems');
      }}><Layers/> Elegir sistema</button>
      <button className="option" onClick={() => choose(enabled.length === 1 ? enabled[0] : enabled[Math.floor(Math.random()*enabled.length)])}>
        <Shuffle/> Caso aleatorio <ChevronRight/></button>
      {enabled.length === 1 && <p>Solo hay una misión habilitada. El caso aleatorio abrirá esa misma guardia.</p>}
      {choice && <button onClick={() => setPage('tutorial')}><RotateCcw size={17}/> Repetir tutorial</button>}
    </>}
    {page === 'systems' && <>
      <h1>Elegir sistema</h1>
      {systems.map(([name,Icon]) => enabled.some(m => m.system === name)
        ? <button className="option" key={name} onClick={() => {setSystem(name); setPage('cases')}}><Icon/>{name}<ChevronRight/></button>
        : <div key={name} className="option upcoming"><Icon/>{name}<span>Próximamente</span></div>)}
    </>}
    {page === 'cases' && <>
      <h1>{system}</h1>
      {enabled.filter(m => m.system === system).map(m =>
        <button key={m.id} className="option" onClick={() => choose(m)}>
          <span>{m.title}<small>{m.difficulty}</small></span><ChevronRight/>
        </button>)}
      <button onClick={() => setPage('select')}><ArrowLeft size={18}/> Volver al selector</button>
    </>}
    {(scene || selected) && page === 'intake' && <>
      <h1>Recibir paciente</h1>
      <section>
        <small>{scene?.difficulty || selected?.difficulty}{!intake && " · "+patient.age+" años"}</small>
        <h2>{scene?.provisional ? patient.title : selected?.title || 'Pase de enfermería'}</h2>
        <p>{patient.chiefComplaint}</p>
        {intake && <p>{intake}</p>}
        {!scene && !intake && patient.id!==respiratoryId && <p>{patient.gender === 'masculino' ? 'Hombre' : 'Mujer'} · TA {patient.initialVitals.bpSystolic}/{patient.initialVitals.bpDiastolic} · FC {patient.initialVitals.heartRate} · FR {patient.initialVitals.respRate} · SpO₂ {patient.initialVitals.oxygenSat} % al aire ambiente · {patient.initialVitals.temperature} °C</p>}
      </section>
      <button className="primary" onClick={() => {if (scene || selected) start()}}>Atender <ArrowRight/></button>
    </>}
    {page!=='select'&&<Trust/>}
  </main>;
  if(page==='intake'||page==='systems'||page==='cases') return menu;
  return <Dashboard play={(id,round)=>choose(enabled.find(c=>c.id===id)!,round)} page={page} catalog={enabled} go={tab=>{selectCase(respiratoryId);setPage(tab)}}>{menu}</Dashboard>;
}
