import {ArrowRight,ArrowUpRight,CalendarDays,Check,ChevronRight,Flame,Layers3,LockKeyhole,Play,Sunrise,TrendingUp,Wind,Brain,HeartPulse,Stethoscope} from 'lucide-react';
import {useEffect,useState} from 'react';
import {useAccount} from './Session';
import {daily,dayKey,guestHistory,getRound,newRound,practice,saveRound,clearPractice,type Catalog,type Round} from './play';
import {stats} from './stats';
import type {Page} from './Dashboard';

export function PlayHome({catalog,go,play}:{catalog:Catalog;go:(page:Page)=>void;play:(id:string,round?:Round)=>void}){
  const {profile,history,user}=useAccount();
  const [,tick]=useState(0);
  const [problem,error]=useState('');
  useEffect(()=>{
    let current=dayKey();
    const reset=()=>{if(dayKey()!==current){current=dayKey();tick(n=>n+1)}};
    const timer=setInterval(reset,30000);
    window.addEventListener('focus',reset);
    return ()=>{clearInterval(timer);window.removeEventListener('focus',reset)};
  },[]);
  const rows=user?history:guestHistory();
  const {day,today,streak,groups,focus,weak,completed,badges}=practice(catalog,rows);
  const {level,xp}=stats(history);
  const paused=getRound(user,catalog);
  const route=paused??newRound(catalog,rows);
  function start(){
    if(!saveRound(user,route)){error('El navegador no permite guardar la pausa. Habilita el almacenamiento local.');return}
    play(route.ids[route.at],route);
  }
  return <div className="play-home">
    <div className="hub-hero">
    <section className="night">
      <div className="eyeline"><span><CalendarDays size={16}/> Guardia del día</span><b><Flame size={16}/>{streak} {streak===1?'día':'días'}</b></div>
      <h1>{day.title}</h1>
      <div className="day-caption">{day.system} · {today?'Completada hoy':'Caso de hoy'}</div>
      <button className="today" onClick={()=>play(daily(catalog).id)}>{today?'Volver a practicar':'Atender ahora'} <ArrowRight size={18}/></button>
    </section>
    {profile&&<button className="tier" aria-label="Consultar mi nivel y progreso" onClick={()=>go('progress')}><span>Nivel {level}</span><progress value={xp%300} max={300}/><span>{xp} XP</span><ChevronRight size={16}/></button>}
    <button className="primary" onClick={()=>go('select')}>Jugar guardia <ArrowRight size={18}/></button></div>
    {route.ids.length>=3?<button className="journey" onClick={start}><Layers3/><span>
      <b>{paused?'Reanudar guardia completa':'Guardia completa'}</b><small>{paused?route.at+' de '+route.ids.length+' completadas':route.ids.length+' sistemas · Pausa entre casos'}</small>
      </span><Play size={17}/></button>:<p>Faltan sistemas para una guardia completa.</p>}
    {problem&&<p role="alert">{problem}</p>}
    {focus&&<><h2>{weak?'Para reforzar':'Siguiente desafío'}</h2>
      <button className="journey" onClick={()=>play(focus.id)}><TrendingUp/><span>{focus.title}<small>{focus.system} · {weak?'Vuelve a intentarlo':'Pendiente'}</small></span><ArrowUpRight size={18}/></button></>}
    <h2>Dominio por sistema</h2>
    <div className="system-grid">{groups.map(g=>{
      const Icon=({Respiratorio:Wind,Cardiovascular:HeartPulse,Digestivo:Stethoscope,Neurológico:Brain})[g.name]??Stethoscope;
      return <div key={g.name}><Icon size={22}/><b>{g.name}</b>
      <progress max={g.cases.length} value={g.done}/><span>{g.done} de {g.cases.length} al 100 %</span></div>
    })}</div>
    <h2>Insignias</h2>
    <div className="medals">{badges.map(({title,why,earned},i)=>{
      const Icon=[Sunrise,TrendingUp,Flame,CalendarDays,Wind,HeartPulse,Stethoscope,Brain][i]??Check;
      return <div key={title} className={earned?'earned':''}><i><Icon size={22}/></i><b>{title}</b>
        <span>{earned?<Check size={12}/>:<LockKeyhole size={12}/>}{earned?'Lograda':'Pendiente'}</span><p>{why}</p></div>
    })}</div>
    <p>Racha por días con al menos una conducta registrada. El día cambia a medianoche en Argentina. Las insignias son de práctica y no suman XP.</p>
    {!user&&completed>0&&<button className="outline" onClick={()=>{if(confirm('¿Borrar práctica y pausa de invitado de este navegador?')){clearPractice();tick(n=>n+1)}}}>Borrar práctica local</button>}
    <button className="progress-link track" onClick={()=>go('progress')}>
      <span><b>{profile?'Nivel '+level:'Mi progreso'}</b>
        {profile?<><small>{xp} XP clínicos · {300-xp%300} para subir</small><progress value={xp%300} max="300"/></>:
        <small>{completed?completed+' prácticas en este dispositivo':'Practica a tu ritmo, sin cuenta'}</small>}</span>
      {profile&&<strong>Historial</strong>}<ChevronRight size={18}/>
    </button>
  </div>
}
