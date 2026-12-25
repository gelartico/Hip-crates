import {Trust} from '../components/Trust';
import {ShareCard} from '../account/ShareCard';
import {stages,recordGuest,guestHistory,saveRound,type Round} from '../account/play';
import {stats} from '../account/stats';
import {db} from '../account/backend';
import {useEffect,useState,useRef} from 'react';
import {ArrowRight, Award, Check, CheckCircle2, CircleAlert, CircleHelp, RotateCcw, Trophy, X} from 'lucide-react';
import type {ClinicalCase, NursingLogEntry, ChatMessage,VitalSigns} from '../types/clinical';
import type {Scenario} from '../data/drafts/topic04';
import {changes,RecordLog,type Decision,type Attempt} from './Guardia';
import {evaluateCase} from './ClinicalDebrief';
import {useAccount} from '../account/Session';
import {standings} from '../account/backend';
import {movement,type Standing,type Receipt} from '../account/rewards';

function Places({saved,before,go}:{saved:Receipt;before:Standing[];go:(page:'profile'|'ranking')=>void}){
  const {profile,schools}=useAccount();
  const [rows,setRows]=useState<Standing[]>();
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    let mounted=true;
    standings(profile).then(data=>{if(mounted)setRows(data)});
    return ()=>{mounted=false};
  },[profile,attempt]);
  if(!profile?.competing)return <div className="standings">
    <p>El ranking es voluntario. Participa con tu alias desde tu perfil.</p>
    <button onClick={()=>go('profile')}>Configurar participación →</button>
  </div>;
  const school=schools.find(s=>s.id===profile.institution)?.label;
  return <div className="standings" aria-live="polite">
    <small>Ranking mensual</small>
    {!rows && <p>Consultando posiciones…</p>}
    {rows?.map(row=>{
      const gain=movement(before,row,saved.result.finished_at);
      return <div key={row.scope}>
        <b>{row.place?row.place+'.º':'—'}</b>
        <span>{row.scope==='stage'?stages[profile.study_stage!]:row.scope==='global'?'Global':row.scope==='school'?school:school+' · '+profile.campus}</span>
        {gain>0 && <em>↑ Subiste {gain} {gain===1?'puesto':'puestos'}</em>}
      </div>
    })}
    {rows?.some(r=>r.unavailable)?<button onClick={()=>{setRows(undefined);setAttempt(n=>n+1)}}>Posición sin actualizar · Reintentar</button>:
      rows?.some(r=>!r.place)&&<p>Sin posición este mes.</p>}
    <button onClick={()=>go('ranking')}>Ver ranking completo <ArrowRight size={16}/></button>
  </div>;
}

type Props={
  round?:Round; patient:ClinicalCase; scene?:Scenario; logs:NursingLogEntry[]; messages:ChatMessage[]; vitals:VitalSigns;
  decision:Decision; previous?:Attempt; saved?:Receipt; before:Standing[]; saving:boolean;
  resend:()=>void; retry:()=>void; go:(page:'home'|'profile'|'ranking'|'progress'|'next')=>void;
};

export function Completion({round,patient,scene,logs,messages,vitals,decision,previous,saved,before,saving,resend,retry,go}:Props){
  const {user,leave}=useAccount();
  const actions=logs.filter(l=>l.actionId && l.caseId===patient.id);
  const ids=actions.map(l=>l.actionId!);
  const last=actions.at(-1);
  const single=scene?.provisional;
  const accepted=single?.accepted??[];
  const options=patient.ordenes_disponibles.estudios.filter(o=>o.actionId && accepted.includes(o.actionId));
  const local=evaluateCase(patient,ids);
  const total=saved?.result.criteria??(single?1:local.criteria.length);
  const passed=saved?.result.passed??(single?Number(accepted.includes(last?.actionId??'')):local.passedCount);
  const outcome=saved?.result.outcome??(!last?'sin responder':passed===total?'acertada':passed?'parcial':'no acertada');
  const unresolved=!!user&&!saved;
  const [streak,setStreak]=useState(0);
  const [localError,setLocalError]=useState(false);
  const stored=useRef(false);
  const played=!!last&&!unresolved;
  const done=!!round&&played&&round.at===round.ids.length-1;
  useEffect(()=>{
    if(!played||stored.current)return;
    stored.current=true;
    if(!user){
      if(!recordGuest(patient.id,passed,total))setLocalError(true);
      setStreak(stats(guestHistory()).streak);
    }
    if(round&&!saveRound(user,{...round,at:round.at+1}))setLocalError(true);
  },[played,user,round,passed,total,patient.id]);
  const criteria=patient.expectedActions.filter(a=>a.isMandatory&&a.isCorrect);
  const missed=criteria.filter(a=>!ids.includes(a.id));
  const pending='Explicación clínica pendiente de validación.';
  const reasons=(done:boolean)=>criteria.filter(a=>ids.includes(a.id)===done).map(a=>
    <article key={a.id}><small>{done?'Acertada':'Omitida'}</small><b>{actions.find(l=>l.actionId===a.id)?.orderText||a.name}</b><p>{a.rationale||pending}</p></article>);
  const systems:Record<string,string>={respiratorio:'Respiratorio',cardio:'Cardiovascular',digestivo:'Digestivo',neuro:'Neurológico'};
  return <main className="report completion">
    <header><button aria-label="Volver al inicio" disabled={unresolved} onClick={()=>go('home')}>
      <img width="30" src="/hipocrates.svg" alt=""/> Hipócrates</button>
      <span>{systems[patient.clinicalModule!]}</span></header>
    <div className="scorecard">
      <small><CheckCircle2 size={17}/> Guardia completada</small>
      <h1>{outcome[0].toUpperCase()+outcome.slice(1)}</h1>
      <div className="grade" aria-label="Rendimiento clínico"><strong>{Math.round(100*passed/total)}%</strong>
        <span>{passed} de {total} {total===1?'criterio cumplido':'criterios cumplidos'}</span></div>
      <div className="reward" aria-live="polite">
        {!user?<><b>Práctica de invitado</b><p>Tu práctica es local. Con una cuenta puedes guardar futuras guardias y ganar XP.</p></>:
          !saved?<><b>{saving?'Guardando en el servidor…':'Pendiente de guardar'}</b>
            <p>XP y posición sin actualizar. Mantén abierta esta pantalla.</p>
            {!saving&&<button onClick={resend}>Reintentar envío</button>}</>:
          <><b>+{saved.earned} XP nuevos</b>
            {!saved.earned && <p>{saved.result.xp===100?'Ya alcanzaste el máximo de este caso.':'Para sumar XP, supera tu mejor resultado en este caso.'}</p>}
            <div>Nivel {saved.current.level}<span>{saved.current.xp%300} / 300 XP</span></div>
            <div className="meter"><i style={{width:(saved.current.xp%300)/3+'%'}}/></div>
            {saved.levelUp&&<div className="achievement"><Trophy/>¡Subiste al nivel {saved.current.level}!</div>}
            {saved.badge&&<div className="achievement"><Award/>Dominio de {systems[saved.result.system_id]}</div>}
            <div className="stored"><Check size={16}/>Guardada en el servidor</div>
          </>}
      </div>
    </div>
    {saved && <Places saved={saved} before={before} go={go}/>}
    {localError&&<p role="alert">No se pudo guardar la práctica o pausa en este navegador.</p>}
    {!unresolved&&<>
      {round&&<section className="end-round"><b>{done?'¡Guardia completa!':'Guardia completa · '+(round.at+1)+' de '+round.ids.length}</b>
        <p>{done?'Recorriste los cuatro sistemas. Revisa tu progreso.':played?'Puedes continuar ahora o pausar entre casos.':'Para avanzar registra al menos una conducta en el reintento.'}</p>
        {played&&!done&&<button className="primary" onClick={()=>go('next')}>Continuar guardia completa</button>}
        {!done&&<button onClick={()=>go('home')}>Pausar y volver al inicio</button>}
        {done&&<button className="primary" onClick={()=>go('progress')}>Revisar progreso</button>}
      </section>}
      {!round&&<button className="journey" onClick={()=>go('progress')}>Mi progreso <ArrowRight size={17}/></button>}
      {played&&<p className="day-status">Racha de estudio · {saved?.current.streak??streak} {(saved?.current.streak??streak)===1?'día':'días'} · Sin XP extra</p>}
      <ShareCard system={systems[patient.clinicalModule!]} score={Math.round(100*passed/total)} streak={saved?.current.streak??streak}/>
      {!user&&db&&<button className="journey" onClick={()=>leave()}>Crear cuenta o iniciar sesión</button>}
    </>}
    <div className="learning">
      <small>Hipótesis · No se califica</small>
      <b>{decision.hypothesis||'Sin formular'}</b>
      <p>El resultado mide {single?'solo el plan final.':'las conductas acumuladas.'}</p>
      <h2><Check/>Lo que hiciste bien</h2>
      {!passed?<p>Sin criterios cumplidos en esta guardia.</p>:single?
        <article><small>Acertada · Plan final</small>{last?.orderText}</article>:reasons(true)}
      <h2><X/>Lo que debías mejorar</h2>
      {!last?<p>Sin conductas registradas.</p>:single?
        passed?<p>El plan final cumplió el único criterio.</p>:<article><small>No acertada · Plan final</small>{last.orderText}</article>:
        <>
          {actions.filter(l=>!criteria.some(a=>a.id===l.actionId)).map(l=>{
            const harm=patient.contraindicatedActions.find(a=>a.id===l.actionId);
            return <article key={l.id}><small>{harm?'No acertada':'No evaluada'}</small>{l.orderText}<p>{harm?.harmRationale}</p></article>
          })}
          {ids.every(id=>criteria.some(a=>a.id===id))&&<p>{missed.length?'Tu plan quedó incompleto.':'Cumpliste todos los criterios.'}</p>}
        </>}
      {single&&actions.slice(0,-1).map(l=><article key={l.id}><small>Reemplazada · No evaluada</small>{l.orderText}</article>)}
      <h2><CircleAlert/>Conductas importantes que omitiste</h2>
      {passed===total?<p>No quedaron criterios pendientes.</p>:single?
        <article><small>Omitida · Un solo criterio</small>{options.map((o,i)=><p key={o.id}>{i>0&&<b>Otra opción · </b>}{o.titulo}</p>)}</article>:reasons(false)}
      <h2><CircleHelp/>Por qué importa</h2>
      <p>{scene?.outcome||patient.debriefNotes?.clinicalPearl||pending}</p>
      {!single && <><b>{patient.targetDiagnosis}</b><p>{changes(patient.initialVitals,vitals)}</p></>}
      {previous && <p>Intento anterior · {previous.decision?.plan||'Sin conductas'}</p>}
    </div>
    <details><summary>Ver detalles</summary>
      <p>{patient.title} · {scene?.evidence||patient.debriefNotes?.guidelineReference}</p>
      {saved&&<p>Rúbrica {saved.result.version} · Valor del intento {saved.result.xp} XP</p>}
      <RecordLog messages={messages} logs={logs} speaker={scene?.speaker}/>
    </details>
    <Trust result caseId={patient.id} version={saved?.result.version}/>
    <footer>
      {!round&&<button disabled={unresolved||saving} className="primary" onClick={()=>go('next')}>Siguiente guardia <ArrowRight size={18}/></button>}
      <button disabled={unresolved||saving} onClick={retry}><RotateCcw size={17}/>Reintentar esta guardia</button>
      <button disabled={unresolved||saving} onClick={()=>go('progress')}>Ver mi progreso</button>
    </footer>
  </main>
}
