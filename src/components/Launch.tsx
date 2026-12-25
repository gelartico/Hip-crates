import {guestHistory,type Round,practice} from '../account/play';
import {filters,matchCases} from '../account/catalog';
import {useAccount} from '../account/Session';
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
  const account=useAccount();
  const history=account?.user ? account.history : guestHistory();
  const [filter,update]=useState(filters);
  const matching=matchCases(enabled,history,filter);
  const active=Object.values(filter).some(Boolean);
  const suggestion=practice(matching,history);
  const options=[
    ['system','Sistema',systems.map(([s])=>s).filter(s=>enabled.some(m=>m.system===s))],
    ['level','Dificultad',['Inicial','Intermedio','Avanzado']],
    ['state','Estado',['Pendiente','Jugado','Completado','Por reforzar']],
    ['year','Año recomendado',['3.º','4.º','5.º o posterior']]
  ] as const;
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
    {!scene&&page!=='select'&&<button className="launch-home" aria-label="Hipócrates · Inicio" onClick={()=>{selectCase(respiratoryId);setPage('home')}}><img src="/hipocrates.svg" alt="" width="36"/></button>}
    <small>{import.meta.env.FACULTY && scene?.provisional ? 'Borrador · Revisión docente' : scene ? 'Borrador · '+scene.setting : 'Hipócrates · Guardia'}</small>
    {page === 'select' && <>
      <h1>Elige tu guardia</h1>
      {storageFailed && <p>No se pudo guardar tu preferencia en este navegador.</p>}
      {!choice && <div className="intro">
        <small>Opcional · 4 pasos</small>
        <button className="option" onClick={() => setPage('tutorial')}><GraduationCap/> Iniciar tutorial <ChevronRight/></button>
        <button onClick={() => finish('skipped')}>Omitir tutorial</button>
      </div>}
      <section className="catalog">
        <label>Buscar por título o tema<input type="search" placeholder="Ej. dolor, pleura…" value={filter.text} onChange={e=>update({...filter,text:e.target.value})}/></label>
        <details><summary>Filtrar guardias · {matching.length} de {enabled.length}</summary>
          <div>{options.map(([key,name,values])=><label key={key}>{name}
            <select value={filter[key]} onChange={e=>update({...filter,[key]:e.target.value})}><option value="">Sin filtro</option>
              {values.map(v=><option key={v}>{v}</option>)}</select></label>)}</div>
          <p>Año orientativo según dificultad. Jugado requiere una conducta. Completado indica un 100 % en algún intento.</p>
        </details>
        {active&&<><button onClick={()=>update(filters)}>Limpiar filtros</button>
          <p role="status">{matching.length===1?'1 coincidencia':matching.length?matching.length+' coincidencias':'Sin guardias para esta búsqueda'}</p></>}
      </section>
      <button className="primary" disabled={!matching.length} onClick={() => {
        if (!choice) remember('skipped');
        setPage('systems');
      }}><Layers/> Elegir sistema</button>
      <button className="option" disabled={!matching.length} onClick={() => choose(matching[Math.floor(Math.random()*matching.length)])}>
        <Shuffle/> Caso aleatorio <ChevronRight/></button>
      {active?matching.map(c=><button key={c.id} className="option" onClick={()=>choose(c)}><span>{c.title}<small>{c.system} · {c.difficulty}</small></span><ChevronRight/></button>):
        suggestion.focus&&history.length>0?<button className="option" onClick={()=>choose(enabled.find(m=>m.id===suggestion.focus!.id)!)}><span><small>{suggestion.weak?'Para reforzar':'Por descubrir'}</small>{suggestion.focus.title}</span><ChevronRight/></button>:null}
      {enabled.length === 1 && <p>Solo hay una misión habilitada. El caso aleatorio abrirá esa misma guardia.</p>}
      {choice && <button onClick={() => setPage('tutorial')}><RotateCcw size={17}/> Repetir tutorial</button>}
    </>}
    {page === 'systems' && <>
      <h1>Elegir sistema</h1>
      {systems.map(([name,Icon]) => matching.some(m => m.system === name)
        ? <button className="option" aria-label={name} key={name} onClick={() => {setSystem(name); setPage('cases')}}><Icon/>{name}<span className="match-count">{matching.filter(m=>m.system===name).length}</span><ChevronRight/></button>
        : <div key={name} className="option upcoming"><Icon/>{name}<span>{enabled.some(m=>m.system===name)?'Sin coincidencias':'Próximamente'}</span></div>)}
    </>}
    {page === 'cases' && <>
      <h1>{system}</h1>
      {matching.filter(m => m.system === system).map(m =>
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
    {page!=='select'&&<Trust caseId={page==='intake'?patient.id:undefined}/> }
  </main>;
  if(page==='intake'||page==='systems'||page==='cases') return menu;
  return <Dashboard play={(id,round)=>choose(enabled.find(c=>c.id===id)!,round)} page={page} catalog={enabled} go={tab=>{selectCase(respiratoryId);setPage(tab)}}>{menu}</Dashboard>;
}
