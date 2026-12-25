import {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ArrowRight,BookOpen,Check,ClipboardCheck,FlaskConical,MessagesSquare,Send,Stethoscope} from 'lucide-react';
import type {Card} from './bank';
import type {Step,grade,Delivery} from './engine';
import {Monitor} from '../src/components/Monitor';
import {useKeyboard} from '../src/components/useKeyboard';
import type {VitalSigns} from '../src/types/clinical';
import {qsofa} from './scale';
import '../src/components/mission.css';
import {Trust} from '../src/components/Trust';
import '../src/components/completion.css';
import './pilot.css';

type Line={options?:string[];type:Step;id:string;label:string;text:string;image?:{src:string;source:string};table?:string[]};
type Result=ReturnType<typeof grade>;
const tabs=[['Hablar',MessagesSquare],['Explorar',Stethoscope],['Estudios',FlaskConical],['Decidir',ClipboardCheck]] as const;
const empty:Delivery={primary:'',differential:'',anchor:'',interpretation:''};
const post=async(payload:object)=>{
  const r=await fetch('/api/pilot',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),cache:'no-store'});
  if(!r.ok)throw Error(String(r.status));
  return r.json();
};

function Report({line}:{line:Line}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [failed,fail]=useState(false);
  const [scale,zoom]=useState(2);
  return <section className="paper">
    <small>{line.id==='optional'?'Disponibilidad':'Resultado revisado'}</small><h2>{line.label}</h2>
    {line.id==='optional'?null:line.image&&!failed?<figure className="study-media">
      <button onClick={()=>dialog.current?.showModal()} aria-label="Ampliar imagen"><img alt="Imagen simulada" src={line.image.src} onError={()=>fail(true)}/></button>
      <figcaption>Imagen simulada · {line.image.source} <button onClick={()=>dialog.current?.showModal()}>Ampliar</button></figcaption>
      <dialog className="study-zoom" ref={dialog} aria-label="Imagen simulada">
        <div><button onClick={()=>dialog.current?.close()}>Cerrar</button>
          <button aria-label="Reducir" disabled={scale<=1} onClick={()=>zoom(scale-1)}>−</button>{scale}×
          <button aria-label="Aumentar" disabled={scale>=4} onClick={()=>zoom(scale+1)}>+</button></div>
        <div className="study-pan"><img src={line.image.src} style={{width:scale*100+'%'}} alt="Imagen simulada ampliada"/></div>
      </dialog></figure>:<small>{failed?'No se pudo cargar la imagen':'Solo informe · Sin imagen validada disponible'}</small>}
    {line.table?<table><thead><tr><th>Prueba</th><th>Valor</th><th>Referencia</th></tr></thead>
      <tbody><tr><td>{line.table[0]}</td><td>{line.table[1]} {line.table[2]}</td><td>{line.table[3]}</td></tr></tbody></table>:<p>{line.text}</p>}
  </section>;
}

function Summary({result:r,delivery:d}:{result:Result;delivery:Delivery}){
  return <>
    <section className="score"><small>Guardia completada · Sin XP</small>
      <h1>{r.total}<em> / 100</em></h1>
      {r.groups.map(g=><div className="stat" key={g.key}><span>{g.title}</span><progress value={g.earned} max={g.max}/><b>{g.percent}%</b></div>)}
    </section>
    <h2>Desenlace clínico</h2><p>{r.outcome}</p>
    <p>Tu interpretación · {d.interpretation||'Sin registrar'}</p>
    <p>Tu hipótesis · {d.primary||'Sin formular'}<br/>Diferencial · {d.differential||'Sin formular'}</p>
    <h2>Manejo registrado</h2>
    <p>{r.applied.join(' · ')||'Sin medidas'}</p>
    {r.flags.map(f=><div className="notice" key={f.action}><b>Revisar · {f.action}</b><p>{f.reason}</p></div>)}
    <p>Omisiones de manejo · {r.criticalOmissions.join(' · ')||'Ninguna'}</p>
    <p>Los errores críticos se señalan sin penalización adicional hasta la validación docente.</p>
    <section className="paper"><small>Para el examen oral</small><p>{r.pearl}</p></section>
    <h2>Rúbrica docente · {r.version}</h2>
    <p>Propuesta para revisión. Una respuesta no reconocida requiere revisión humana.</p>
    {r.groups.map(g=><section className="paper" key={g.key}><b>{g.title} · {g.earned}/{g.max}</b>
      {g.items.map(i=><article key={i.title}><small>{i.earned?'✓ Acreditado':'Pendiente'} · {i.earned}/{i.points}</small>
        <b>{i.title}</b><p>{i.why}</p><details><summary>Fuente del criterio</summary>{i.source}</details>{!!i.options.length&&<p>Se acepta · {i.options.join(' · ')}</p>}</article>)}</section>)}
    <h2>Fuentes y límites</h2><p>{r.source}</p>
    <a target="_blank" rel="noreferrer" href={r.guide[1]}>{r.guide[0]} ↗</a>
    <p>{r.conflict}</p>
  </>;
}

type Menu=Pick<Card,'title'|'key'|'system'|'level'>[];
function Pilot(){
  const [area,setArea]=useState('');
  const [menu,setMenu]=useState<Menu>([]);
  const [card,setCard]=useState<Card>();
  const [tab,select]=useState(0);
  const [busy,setBusy]=useState(false);
  const [problem,error]=useState('');
  const [lines,setLines]=useState<Line[]>([]);
  const [answer,setAnswer]=useState('');
  const [query,setQuery]=useState('');
  const [delivery,setDelivery]=useState(empty);
  const [result,setResult]=useState<Result>();
  const [opened,setOpened]=useState<Line>();
  const [guided,guide]=useState(false);
  const token=useRef('');
  const shell=useRef<HTMLElement>(null),confirm=useRef<HTMLDialogElement>(null);
  const field=useRef<HTMLInputElement>(null);
  const retry=useRef<()=>void>(undefined);
  useKeyboard(shell);
  async function request(data:object,success:(r:any)=>void){
    if(busy)return;
    setBusy(true);error('');
    try{
      const r=await post(data);
      if(r.token)token.current=r.token;
      retry.current=undefined;success(r);
    }catch(e){
      const status=(e as Error).message;
      retry.current=status==='409'?undefined:()=>request(data,success);
      error(status==='409'?'Hay medidas incompatibles. Corrige primero el registro anterior.':
        status==='400'?'Acción no disponible o intento vencido. Revisa la secuencia o inicia otra guardia.':
        'No se recibió confirmación. Conservamos el intento en esta pantalla.');
    }finally{setBusy(false)}
  }
  useEffect(()=>{request({op:'menu'},setMenu)},[]);
  function start(id:number){
    request({op:'start',id},r=>{
      setCard(r.card);setLines([]);select(0);setAnswer('');setQuery('');setResult(undefined);
      setOpened(undefined);setDelivery(empty);window.scrollTo(0,0);
    });
  }
  function home(){
    if(busy||(!result&&(lines.length||query||delivery.primary||delivery.differential)&&!window.confirm('¿Descartar este intento de práctica?')))return;
    retry.current=undefined;setCard(undefined);setResult(undefined);setLines([]);error('');token.current='';window.scrollTo(0,0);
  }
  function run(type:Step,id:string,label:string){
    request({op:type,token:token.current,id},r=>{
      const line:Line={type,options:r.options,id:type==='question'?'':id,label:type==='question'?card!.speaker:label,text:r.text,image:r.image,table:r.table};
      setLines(prev=>[...prev,line]);
      if(type==='question'){setAnswer(r.text);setQuery('')}
      if(type==='read'){setOpened(line);window.scrollTo(0,0)}
    });
  }
  const form=(key:keyof Delivery,value:string)=>setDelivery({...delivery,[key]:value});
  const applied=(id:string)=>lines.filter(x=>x.id===id&&['apply','withdraw'].includes(x.type)).at(-1)?.type==='apply';
  const find=(type:Step,id:string)=>lines.find(x=>x.type===type&&x.id===id);
  const choices=lines.find(l=>l.options)?.options;
  const read=lines.filter(x=>x.type==='read'&&x.id!=='optional');
  const registered=card?.orders.filter(o=>applied(o.id))??[];
  const v=card?.vitals as unknown as VitalSigns;
  const scale=qsofa(v?.respRate,v?.bpSystolic);
  const status=<div role="status" className="state">{busy?'Consultando…':problem}
    {problem&&retry.current&&<button onClick={()=>retry.current?.()}>Reintentar conexión</button>}</div>;
  return <div className="station-frame game pilot"><main ref={shell}>
    <header><button onClick={home}><img alt="" src="/hipocrates.svg" width="33"/>Hipócrates</button><small>Piloto · Docencia</small></header>
    {!card?<section className="menu">
      <small>Laboratorio clínico · v2</small><h1>Guardias de<br/>razonamiento</h1>
      <p>Investiga, contrasta una hipótesis y decide cómo actuar. La devolución explica cada criterio.</p>
      <button aria-pressed={guided} className="toggle" onClick={()=>guide(!guided)}><BookOpen size={18}/> Modo guiado · {guided?'Activo':'Desactivado'}</button>
      <label>Sistema<select value={area} onChange={e=>setArea(e.target.value)}><option value="">Todos · {menu.length}</option>
        {[...new Set(menu.map(m=>m.system))].map(s=><option key={s}>{s}</option>)}</select></label>
      {menu.filter(m=>!area||area===m.system).map(m=><button className="case" disabled={busy} key={m.key} onClick={()=>start(m.key)}>
        <b>{String(m.key).padStart(2,'0')}</b><span><small>{m.system} · {m.level}</small>{m.title}</span><ArrowRight size={19}/></button>)}
      {status}<p>Solo revisión docente · Casos ficticios. Sin XP ni ranking. No sirve para decisiones asistenciales. No introduzcas datos personales. Las respuestas libres se procesan en el servidor de la simulación y no se guardan.</p>
    </section>:result?<><Summary result={result} delivery={delivery}/><Trust caseId={result.caseId} version={result.version} result/>
      <button className="primary" onClick={()=>start(card.key)} disabled={busy}>Reintentar guardia</button>
      <button className="wide" onClick={home}>Volver a las guardias</button>{status}</>:<>
      <div className="patient"><img alt="" src={card.art} width="58"/><div><small>{card.system} · {card.level}</small>
        <strong>{card.patient}</strong><div>{card.complaint}</div></div></div>
      {Object.keys(card.vitals).length===0?<div className="handover">
        <small>Signos vitales · Sin cifras en el pase</small>
        {lines.filter(l=>l.type==='exam').map(l=><div key={l.id}>{l.label} · {l.text}</div>)}
      </div>:<Monitor vitals={v} initial={v} intake={card.patient}
        exam={lines.filter(l=>l.type==='exam').map(l=>l.text).join(' ')}
        glucose={find('read','glucose')?.text} posture={find('read','posture')?.text}/> }
      <details className="timeline"><summary>Registro de guardia · {lines.length} · {registered.length} medidas</summary>
        <p>Orden de eventos. Las medidas se registran sin simular efectos fisiológicos ni tiempos no documentados.</p>
        {lines.map((l,i)=><article key={i}><small>{i+1} · {l.label}</small><p>{l.text}</p></article>)}</details>
      <Trust compact caseId={card.key>4?'SIM-0'+(card.key+12):'Piloto '+card.key} version={card.version}/>
      {card.scale&&<details><summary>Calcular qSOFA · Adultos fuera de UCI</summary>
        <p>Ante sospecha de infección. No establece diagnóstico ni indica tratamiento.</p>
        {scale.items.map(i=><p key={i.label}>{i.label} · {i.value==null?'No registrado':i.value?'Sí':'No'}</p>)}
        <p>{scale.total==null?'Puntuación incompleta':scale.total+' / 3'}</p>
        <a href="https://doi.org/10.1001/jama.2016.0287" target="_blank" rel="noreferrer">Sepsis-3 · 2016, recuadro 4</a></details>}
      {tab===0&&<>
        <p>{guided?card.goal:'Investiga el motivo de consulta y define el manejo inicial.'}</p>
        <section className="paper" aria-live="polite"><small>{card.speaker}</small>{answer||card.opening}</section>
        <details open={guided||card.level==='Inicial'}><summary>Preguntas sugeridas</summary><div className="hint-list">
          {card.prompts.map(q=><button key={q} disabled={busy} onClick={()=>run('question',q,q)}>{q}</button>)}</div></details>
        <p>Pregunta con tus palabras. Solo cuentan los datos pertinentes que descubras.</p></>}
      {tab===1&&<><h2>Examen físico</h2><p>Explora los sistemas documentados en el pase.</p>
        {card.exam.map(e=><section key={e.id} className="paper"><button className="wide" disabled={busy||!!find('exam',e.id)} onClick={()=>run('exam',e.id,e.label)}>{e.label} {find('exam',e.id)&&<Check size={18}/>}</button>
          {find('exam',e.id)?.text}</section>)}
        {choices&&<fieldset><legend>¿Qué interpretación respalda el examen?</legend>
          {choices.map(v=><button key={v} className="wide" aria-pressed={delivery.interpretation===v}
            onClick={()=>form('interpretation',delivery.interpretation===v?'':v)}>{v}</button>)}</fieldset>}</>}
      {tab===2&&<><h2>Estudios</h2>
        {opened&&<Report line={opened} key={opened.id}/>}
        <small>Revisados · {read.length} de {lines.filter(x=>x.type==='order'&&x.id!=='optional').length} pedidos</small>
        {card.studies.map(s=>{
          const ordered=find('order',s.id),seen=find('read',s.id);
          const need=s.needs&&!find('read',s.needs)&&card.studies.find(t=>t.id===s.needs);
          return <section className="paper" key={s.id}><small>{s.category}</small><strong>{s.label}</strong>
            {need?<p>Revisa antes · {need.label}</p>:<button className="wide" disabled={busy} onClick={()=>{
              if(seen){setOpened(seen);window.scrollTo(0,0)}
              else run(ordered?'read':'order',s.id,s.label);
            }}>{s.id==='optional'&&ordered?'Ver disponibilidad':seen?'Reabrir informe':ordered?'Ver resultado':'Solicitar'}</button>}</section>;
        })}</>}
      {tab===3&&<>
        <h2>1. Razonamiento</h2>
        <p>Formula una hipótesis y un diagnóstico alternativo. Puedes entregar sin responder.</p>
        <label>Hipótesis principal<input maxLength={160} autoComplete="off" value={delivery.primary} onChange={e=>form('primary',e.target.value)}/></label>
        <label>Diferencial crítico<input maxLength={160} autoComplete="off" value={delivery.differential} onChange={e=>form('differential',e.target.value)}/></label>
        <label>Estudio que más pesa en tu decisión<select value={delivery.anchor} onChange={e=>form('anchor',e.target.value)}>
          <option value="">{read.length?'Sin elegir':'Primero revisa un resultado'}</option>{read.map(l=><option key={l.id} value={l.id}>{l.label}</option>)}</select></label>
        <h2>2. Manejo inicial</h2><p>Las medidas se acumulan. Corregir un registro lo excluye de tu entrega, sin borrar el evento.</p>
        {card.orders.map(o=><section className="paper" key={o.id}><b>{o.label}</b>
          {card.requires?.[o.id]&&!find('read',card.requires[o.id])?<button className="wide" onClick={()=>{select(2);window.scrollTo(0,0)}}>Revisa primero · {card.studies.find(t=>t.id===card.requires?.[o.id])?.label} → Estudios</button>:applied(o.id)?<><p role="status">✓ Medida registrada</p><button className="wide" disabled={busy} onClick={()=>run('withdraw',o.id,o.label)}>Corregir registro</button></>:
            <button className="wide" disabled={busy} onClick={()=>run('apply',o.id,o.label)}>Aplicar</button>}</section>)}
        <button className="primary" disabled={busy} onClick={()=>confirm.current?.showModal()}>Revisar y entregar · {registered.length}</button>
        <dialog ref={confirm} aria-label="Entrega"><h2>Tu decisión</h2>
          <p>{delivery.interpretation||'Sin interpretación del examen'}</p>
          <p>{delivery.primary||'Sin hipótesis'} · {delivery.differential||'Sin diferencial'}</p>
          <p>{read.find(l=>l.id===delivery.anchor)?.label||'Sin estudio prioritario'}</p>
          {registered.map(o=><p key={o.id}>✓ {o.label}</p>)}
          {!registered.length&&<p>Sin medidas registradas</p>}
          <button className="primary" onClick={()=>{
            confirm.current?.close();
            request({op:'submit',token:token.current,delivery},r=>{setResult(r.result);window.scrollTo(0,0)});
          }}>Confirmar entrega</button>
          <button className="wide" onClick={()=>confirm.current?.close()}>Volver a decidir</button>
        </dialog></>}
      <footer className="input-dock">{status}
        {tab===0&&<form onSubmit={e=>{e.preventDefault();if(query.trim()&&!busy){run('question',query,'');field.current?.focus()}}}>
          <input aria-label="Pregunta libre" ref={field} autoComplete="off" enterKeyHint="send" maxLength={360} placeholder="Pregunta libre…" value={query} onChange={e=>setQuery(e.target.value)}/>
          <button aria-label="Preguntar" disabled={busy||!query.trim()} onMouseDown={e=>e.preventDefault()}><Send size={20}/></button></form>}
        <nav>{tabs.map(([title,Icon],i)=><button key={title} aria-pressed={tab===i} onClick={()=>{select(i);window.scrollTo(0,0)}}><Icon size={19}/>{title}</button>)}</nav>
      </footer>
    </>}
  </main></div>;
}
createRoot(document.getElementById('root')!).render(<Pilot/>);
