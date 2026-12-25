import {PlayHome} from './PlayHome';
import {stages,guestHistory,type Round} from './play';
import './play.css';
import {Trust} from '../components/Trust';
import { useState,useEffect,type ReactNode } from 'react';
import { ArrowRight, Award, Flame, GraduationCap, Home, ShieldCheck, Stethoscope, Trophy, UserRound } from 'lucide-react';
import { useAccount } from './Session';
import { Portrait } from './PhotoEditor';
import { Avatar,Profile } from './Profile';
import { stats,zone } from './stats';
import { db,google,rpc,type Position } from './backend';

export type Catalog={id:string;title:string;system:string}[];
export type Page='home'|'select'|'ranking'|'profile'|'progress';
type Navigate=(page:Page)=>void;
const links=[['home','Inicio',Home],['select','Guardias',Stethoscope],['ranking','Ranking',Trophy],['profile','Perfil',UserRound]] as const;

function Podium({rows}:{rows:Position[]}){
  const leaders=rows.filter(r=>r.place<=3);
  return <div className="podium" aria-label="Podio">{[2,1,3].map(place=>{
    const at=leaders.filter(r=>r.place===place);
    if(!at.length)return null;
    return <div key={place} className={'place p'+place}>
      <Trophy size={place===1?28:19}/><b>{place}.º</b>
      <strong>{at.length===1?at[0].handle:'Empate'}</strong>
      <span>{at[0].points} XP</span>
    </div>
  })}</div>;
}

function League({go}:{go:Navigate}){
  const {profile,schools,leave}=useAccount();
  const [sum,summary]=useState<{players:number;completed:number}>();
  const [period,setPeriod]=useState('month');
  const [scope,setScope]=useState('global');
  type Face={handle:string;avatar:number;revision:string|null};
  const [faces,setFaces]=useState<Face[]>([]);
  const [board,setBoard]=useState<Position[]>();
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let current=true;
    if(!profile?.competing){
      summary(undefined);setFailed(false);
      if(db)rpc<{players:number;completed:number}[]>('league_summary',{period}).then(([r])=>{if(current)summary(r)}).catch(()=>{if(current)setFailed(true)});
      return ()=>{current=false};
    }
    setBoard(undefined);setFailed(false);setFaces([]);
    if(profile.photo_revision!==undefined){
      rpc<Face[]>('league_faces',{period,scope}).then(rows=>{if(current)setFaces(rows)}).catch(()=>{});
    }
    rpc<Position[]>('league',{period,scope}).then(rows=>{if(current)setBoard(rows)})
      .catch(()=>{if(current)setFailed(true)});
    return ()=>{current=false};
  },[period,scope,profile]);
  const mine=board?.find(row=>row.mine);
  return <>
    <small>Temporadas · Hora argentina</small><h1>Ranking</h1>
    <div className="period">{[['month','Mensual'],['year','Anual']].map(([id,name])=><button key={id} aria-pressed={period===id} onClick={()=>setPeriod(id)}>{name}</button>)}</div>
    <p>Cada guardia aporta hasta 100 XP según los criterios cumplidos. Solo suma tu mejor intento por caso en cada temporada. Entregar sin conducta no da posición.</p>
    {!profile?.competing?<div className="empty"><Trophy size={36}/>
      <h2>{profile?'Tu participación es opcional':'Modo invitado'}</h2>
      <p>{profile?'Activa la participación en tu perfil para comparar tus resultados.':'Crea tu perfil para competir con tu alias. Participar es opcional.'}</p>
      {sum?<p>{sum.players?sum.players+' participantes · '+sum.completed+' casos completados en total, sin contar repeticiones individuales.':'Todavía no hay participantes con entregas este período.'}</p>:<p>{!db?'Esta vista no consulta cuentas ni estadísticas de la liga.':failed?'No fue posible actualizar las estadísticas.':'Consultando la liga…'}</p>}
      {!profile&&db&&<button className="primary" onClick={()=>leave()}>Crear cuenta o iniciar sesión</button>}
      <button className="outline" onClick={()=>go('profile')}>Ir al perfil</button></div>
    :<>
      <div className="league-filters">
        <label>Grupo<select value={scope} onChange={e=>setScope(e.target.value)}>
          <option value="global">Global</option><option value="school">Universidad</option>
          {profile.campus&&<option value="campus">Sede</option>}
          {profile.study_stage&&<option value="stage">Etapa académica</option>}</select></label>
      </div>
      <p>{scope==='stage'?stages[profile.study_stage!]:scope==='campus'?profile.campus:scope==='school'?schools.find(s=>s.id===profile.institution)?.label:'Todas las instituciones'} · Datos autodeclarados.</p>
      {!profile.study_stage&&<button className="outline" onClick={()=>go('profile')}>Añadir etapa académica</button>}
      <small>{new Date().toLocaleDateString('es-AR',{timeZone:zone,month:period==='month'?'long':undefined,year:'numeric'})}</small>
      {failed?<p role="alert">No se pudo cargar el ranking.</p>:!board?<p>Consultando posiciones…</p>:<>
        <div className="league"><Trophy/><b>{mine?'Tu posición · '+mine.place+'º':'Sin posición todavía'}</b><span>{mine&&mine.points+' XP'}</span></div>
        {!board.length?<p>Aún no hay entregas en este grupo.</p>:<><h2>Primeros puestos</h2>
          <Podium rows={board.slice(0,10)}/>
          <p>El mismo XP comparte puesto. El tiempo de respuesta no influye.</p>
          {board.slice(0,10).map(row=>{
            const face=faces.find(f=>f.handle===row.handle);
            return <div className={'line league-entry '+(row.mine?'is-me':'')} key={row.handle}>
            <b>{row.place}º</b>
            {face&&<Portrait revision={face.revision} period={period} scope={scope}><Avatar index={face.avatar}/></Portrait>}
            <span className="player-name">{row.handle}{row.mine?' · Tú':''}</span><b>{row.points} XP</b></div>})}</>}
      </>}
    </>}
  </>;
}

function Progress({catalog,go}:{catalog:Catalog;go:Navigate}){
  const {history,profile,leave}=useAccount();
  const [status,setStatus]=useState('');
  async function connect(){
    setStatus('Conectando…');
    try{
      const {error}=await db!.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/'}});
      if(error)throw error;
    }catch{setStatus('No se pudo iniciar sesión. Reintenta.')}
  }
  const local=guestHistory();
  const {level,xp,performance,streak,mastered}=stats(history);
  return <>
    <small>Trayectoria personal</small><h1>Mi progreso</h1>
    {!profile?<div className="empty"><GraduationCap size={36}/><h2>Práctica como invitado</h2>
      <p>Las últimas 64 prácticas con conducta quedan solo en este navegador. No se convierten en XP.</p>
      <p>{local.length} prácticas · {stats(local).streak} días de racha</p>
      {local.slice(0,5).map((v,i)=><div key={i} className="line"><span>{catalog.find(c=>c.id===v.case_id)?.title}</span><b>{Math.round(v.passed/v.criteria*100)}%</b></div>)}
      <p>Necesitas una cuenta para guardar el historial y sumar experiencia.</p>
      {google?<button className="primary" disabled={status==='Conectando…'} onClick={connect}>Continuar con Google</button>:db?<button className="outline" onClick={()=>leave()}>Crear cuenta local</button>:<p>Las cuentas están deshabilitadas en esta vista.</p>}
      {status&&<p role="status">{status}</p>}</div>:<>
      <section className="level"><div><span>Nivel {level}</span><b>{xp} XP</b></div>
        <progress value={xp%300} max={300}/><p>{300-xp%300} XP para subir de nivel</p></section>
      <div className="stats"><div><strong>{history.length}</strong>Guardias</div>
        <div><strong>{performance===null?'—':performance+'%'}</strong>Rendimiento</div>
        <div><strong><Flame size={19}/>{streak}</strong>Días de racha</div></div>
      <p>El rendimiento promedia los criterios cumplidos en todos tus intentos. La experiencia personal suma solo tu mejor resultado histórico por caso, hasta 100 XP por guardia.</p>
      <h2>Dominio por sistema</h2>
      <p>Consigue la insignia al completar todos los casos del sistema con todos sus criterios.</p>
      {[...new Set(catalog.map(c=>c.system))].map(system=>{
        const list=catalog.filter(c=>c.system===system);
        const count=list.filter(c=>mastered.has(c.id)).length;
        const score=stats(history.filter(r=>list.some(c=>c.id===r.case_id))).performance;
        return <div key={system} className="line">{count===list.length?<ShieldCheck aria-label="Dominado"/>:<Award className="locked"/>}
          <span>{system}<small>{count} de {list.length} dominadas</small></span><b>{score===null?'—':score+'%'}</b></div>;
      })}
      <h2>Historial</h2>
      {!history.length && <p>Tu primera guardia aparecerá aquí al entregarla.</p>}
      {history.map(r=><div className="line" key={r.id}>
        <span>{catalog.find(c=>c.id===r.case_id)?.title??r.case_id}
          <small>{new Date(r.finished_at).toLocaleString('es-AR',{dateStyle:'short',timeStyle:'short',timeZone:zone})} · {r.outcome}</small></span>
        <b>{r.passed}/{r.criteria}</b></div>)}
    </>}
    <button className="primary" onClick={()=>go('select')}>Jugar guardia <ArrowRight/></button>
  </>;
}

export function Dashboard({page,go,catalog,children,play}:{play:(id:string,round?:Round)=>void;page:Page;go:Navigate;catalog:Catalog;children:ReactNode}){
  const {profile,refresh,user}=useAccount();
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    if(page==='progress')refresh().catch(()=>setFailed(true));
  },[page]);

  return <div className="account shell">
    <div className="shell-body">
      <div className="mast">
        <button onClick={()=>go('home')} aria-label="Hipócrates: inicio"><img width="32" alt="" src="/hipocrates.svg"/>Hipócrates</button>
        <button onClick={()=>go('profile')}>{profile?.alias??'Invitado'} <Portrait user={user??undefined} revision={profile?.photo_revision}><Avatar index={profile?.avatar??0}/></Portrait></button>
      </div>
      {page==='select'?children:<main className="hub">
        {page==='home'&&<PlayHome catalog={catalog} go={go} play={play}/>}
        {page==='profile'&&<Profile/>}
        {page==='progress'&&<>{failed&&<p>No se pudo actualizar el historial.</p>}<Progress catalog={catalog} go={go}/></>}
        {page==='ranking'&&<League go={go}/>}
      </main>}
      <Trust/>
    </div>
    <nav aria-label="Principal" className="bottom">{links.map(([tab,name,Icon])=>
      <button key={tab} aria-current={page===tab||page==='progress'&&tab==='home'?'page':undefined} onClick={()=>go(tab)}><Icon size={21}/>{name}</button>)}</nav>
  </div>
}
