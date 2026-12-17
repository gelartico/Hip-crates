import { useLayoutEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Brain, ChevronRight, HeartPulse, Hospital, Layers, Shuffle, Stethoscope, Wind } from 'lucide-react';
import type { ClinicalCase } from '../types/clinical';
import type { Scenario } from '../data/drafts/topic04';
import { Reception, respiratoryId } from './Guardia';

const systems = [
  ['Respiratorio', Wind], ['Cardiovascular', HeartPulse], ['Neurológico', Brain],
  ['Digestivo/Hepático', Stethoscope], ['Trauma', Hospital],
] as const;

// One explicit allowlist for both paths. Legacy modules and the review bank
// are not student missions, even if they have a ClinicalCase.
const enabled = [
  {id: respiratoryId, system:'Respiratorio', title:'Una puntada al respirar', difficulty:'Inicial'},
];

export function Launch({patient, scene, start}: {
  patient:ClinicalCase; scene?:Scenario; start:()=>void;
}) {
  const [page,setPage] = useState<'home'|'select'|'systems'|'cases'|'intake'>(scene ? 'intake' : 'home');
  const [system,setSystem] = useState('');
  const [selected,setSelected] = useState<typeof enabled[number]>();
  const choose = (item:typeof enabled[number]) => {
    setSelected(item);
    setPage('intake');
  };
  useLayoutEffect(() => { window.scrollTo(0,0); },[page]);
  if (page === 'home') return <Reception start={() => setPage('select')}/>;
  const back = page === 'select' ? 'home' : page === 'cases' ? 'systems' : 'select';
  return <main className="report launch">
    {scene ? <a href="?revision=04"><ArrowLeft/> Panel docente</a> :
      <button onClick={() => setPage(back)}><ArrowLeft size={18}/>
        {back === 'home' ? 'Portada' : back === 'systems' ? 'Volver a sistemas' : 'Volver al selector'}</button>}
    <small>{scene ? 'Borrador · '+scene.setting : 'Hipócrates · Guardia'}</small>
    {page === 'select' && <>
      <h1>Elige tu guardia</h1>
      <button className="primary" onClick={() => setPage('systems')}><Layers/> Elegir sistema</button>
      <button className="option" onClick={() => choose(enabled.length === 1 ? enabled[0] : enabled[Math.floor(Math.random()*enabled.length)])}>
        <Shuffle/> Caso aleatorio <ChevronRight/></button>
      {enabled.length === 1 && <p>Solo hay una misión habilitada. El caso aleatorio abrirá esa misma guardia.</p>}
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
      <button onClick={() => setPage('select')}>Volver al selector</button>
    </>}
    {page === 'intake' && <>
      <h1>Recibir paciente</h1>
      <section>
        <small>{scene?.difficulty || selected?.difficulty} · {patient.age} años</small>
        <h2>{selected?.title || 'Pase de enfermería'}</h2>
        <p>{patient.chiefComplaint}</p>
      </section>
      <button className="primary" onClick={start}>Atender <ArrowRight/></button>
    </>}
  </main>;
}
