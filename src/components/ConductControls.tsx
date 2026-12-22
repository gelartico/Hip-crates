import {CheckCircle2, Plus, RefreshCw} from 'lucide-react';
import {useState} from 'react';

type Option = {id:string; title:string; registered:boolean; detail?:string};

export function ConductControls({options,register,busy=false,singlePlan=false}: {
  options:Option[]; register:(id:string)=>void; busy?:boolean; singlePlan?:boolean;
}) {
  const [replacement,setReplacement]=useState<Option>();
  const current=singlePlan && options.find(o=>o.registered);
  return <>
    <p>{singlePlan ? 'Se evalúa solo el último plan registrado. Puedes reemplazarlo antes de finalizar.' :
      'Las conductas registradas se acumulan. Toca Aplicar en cada tarjeta.'}</p>
    {options.map(o=><article key={o.id} className="treatment" data-applied={o.registered}>
      <strong>{o.title}</strong>
      {o.detail && <small>{o.detail}</small>}
      {o.registered ? <div role="status"><CheckCircle2 size={18}/>Conducta registrada{singlePlan?' · Plan actual':''}</div> :
        <button disabled={busy} onClick={()=>current?setReplacement(o):register(o.id)}>
          {current?<><RefreshCw size={16}/>Reemplazar plan</>:<><Plus size={17}/>{singlePlan?'Registrar plan':'Aplicar'}</>}
        </button>}
    </article>)}
    {replacement && current && <dialog className="delivery-warning" aria-labelledby="replace"
      ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={()=>setReplacement(undefined)}>
      <h2 id="replace">¿Reemplazar el plan?</h2>
      <small>Plan actual</small>{current.title}
      <p>Solo se evaluará el nuevo plan.</p>
      <small>Nuevo plan</small>{replacement.title}
      <button className="primary" disabled={busy} onClick={()=>{register(replacement.id);setReplacement(undefined)}}>Confirmar reemplazo</button>
      <button onClick={()=>setReplacement(undefined)}>Conservar plan actual</button>
    </dialog>}
  </>;
}
