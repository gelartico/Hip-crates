export type ConductOption = {id:string; title:string; detail?:string; registered:boolean};

export function ConductControls({options,selected,select,register,busy=false,singlePlan=false}: {
  options:ConductOption[]; selected:string; select:(id:string)=>void; register:()=>void; busy?:boolean; singlePlan?:boolean;
}) {
  const pending = options.find(o => o.id === selected && !o.registered);
  return <>
    {options.map(o => <button key={o.id} className="treatment" disabled={o.registered || busy}
      aria-pressed={selected===o.id} onClick={() => select(selected===o.id ? '' : o.id)}>
      {o.title}<span>{o.registered ? 'Registrada' : o.detail}</span>
    </button>)}
    <div className="register-tip">
      {pending && <strong>Pendiente · {pending.title}</strong>}
      <p>{singlePlan ? 'Solo cuenta el último plan registrado.' : 'Repite esto por cada conducta que quieras aplicar'}</p>
    </div>
    <button className="primary" disabled={!pending || busy} onClick={register}>Registrar conducta</button>
  </>;
}
