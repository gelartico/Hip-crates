import type {ClinicalCase,VitalSigns} from '../types/clinical';

const groups:Record<string,string>={
  ecg:'Electrocardiografía · Cardiología',posture:'Evaluación hemodinámica',tap:'Procedimientos',
  function:'Función respiratoria',prior:'Laboratorio · Informe previo',
  rx:'Diagnóstico por imágenes',tc:'Diagnóstico por imágenes',ct:'Diagnóstico por imágenes',
  angio:'Diagnóstico por imágenes',hrct:'Diagnóstico por imágenes',eco:'Diagnóstico por imágenes',
  us:'Diagnóstico por imágenes',rx_torax_pneumo:'Diagnóstico por imágenes',
  renal:'Laboratorio',lipase:'Laboratorio',liver:'Laboratorio',glucose:'Laboratorio',
  hemograma_resp:'Laboratorio',gasometria_resp:'Laboratorio'
};
export function category(id:string){
  if(/cultivo/.test(id))return 'Microbiología';
  if(/lcr|puncion/.test(id))return 'Procedimientos';
  return groups[id]??'Estudio complementario';
}
export function patientArt({gender,age}:ClinicalCase){
  const sex=gender==='femenino'?'f':gender==='masculino'?'m':'';
  const band=age>=60?'mayor':age>=35?'adulto':age>=18?'joven':'';
  return '/pacientes/'+(sex&&band?sex+'-'+band:'neutral')+'.svg';
}

type Props={vitals:VitalSigns;initial:VitalSigns;intubated?:boolean;intake?:string;exam?:string;posture?:string;glucose?:string};
export function Monitor({vitals:v,initial:i,intubated,intake='',exam='',posture,glucose}:Props){
  const ta=(p:VitalSigns)=>Number.isFinite(p.bpSystolic)&&Number.isFinite(p.bpDiastolic)?p.bpSystolic+'/'+p.bpDiastolic:undefined;
  const documented=(intake+' '+exam).match(/TA (?:acostada )?([0-9]+\/[0-9]+)/)?.[1];
  const cells:[string,string|number|undefined,string,boolean?][]=[
    ['TA',ta(v)??documented??posture?.match(/(\d+\/\d+)/)?.[1],'mmHg',ta(v)!==ta(i)],
    ['FC',Number.isFinite(v.heartRate)?v.heartRate:intake.match(/FC (\d+)/)?.[1],'lpm',v.heartRate!==i.heartRate],
    ['FR',v.respRate,'rpm',v.respRate!==i.respRate],
    ['SpO₂',v.oxygenSat,'%',v.oxygenSat!==i.oxygenSat],
    ['Temp.',Number.isFinite(v.temperature)?v.temperature:intake.match(/Temperatura (\d+)/)?.[1],'°C',v.temperature!==i.temperature],
    ['Dolor',intubated?undefined:v.painScore,'/ 10',v.painScore!==i.painScore]
  ];
  return <div className="telemetry" aria-label="Monitor" aria-live="polite">
    {cells.map(([label,value,unit,changed])=><div key={label+value} className={changed&&!intake?'changed':''}>
      <span>{label} · {unit}</span><strong>{value==null||Number.isNaN(value)?'—':value}</strong></div>)}
    {posture&&<p>TA · {posture}</p>}
    {glucose&&<p>{glucose.startsWith('Glucemia')?glucose:'Glucemia · '+glucose}</p>}
    {!intake&&cells.some(c=>c[3])&&<p>◆ Cambio respecto al ingreso</p>}
  </div>
}
