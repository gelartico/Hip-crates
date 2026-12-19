import { approvedBank, approvedScenarios } from './approved';

const references = {
  cardio: ['Cardiovascular','08 · Hipotensión arterial y síncope','ESC 2018 · Síncope','https://academic.oup.com/eurheartj/article/39/21/1883/4939241'],
  digestivo: ['Digestivo','37 · Pancreatitis aguda','ACG 2024 · Pancreatitis','https://pubmed.ncbi.nlm.nih.gov/38857482/'],
  neuro: ['Neurológico','51 · Accidente cerebrovascular','AHA/ASA 2026 · Isquemia','https://doi.org/10.1161/STR.0000000000000513'],
  bleed: ['Neurológico','51 · Accidente cerebrovascular','AHA/ASA 2022 · Hemorragia','https://doi.org/10.1161/STR.0000000000000407'],
} as const;

const notes:Record<string,{equivalent:string;check:string}> = {
  'SIN-01':{equivalent:'Explicar desencadenantes y criterios de consulta cubre prevención y alarmas.',check:'ESC §§ 4 y 5.2 complementa la educación tras estratificar el riesgo. No convertir porcentajes del apunte en umbrales individuales.'},
  'SIN-02':{equivalent:'La revisión dirigida del diurético conserva la evaluación de volumen y la prevención de caídas.',check:'ESC §§ 4.2.2 y 5.3. La viñeta pide revisar la medicación. No se exige retirarla ni modificar una dosis.'},
  'SIN-03':{equivalent:'Se conserva la urgencia y la vigilancia, independientemente del circuito asistencial.',check:'El § 2.2 deriva a cardiología con ECG normal y riesgo. ESC § 4.1.2 y la viñeta resaltan la urgencia. Validar el circuito monitorizado local, sin exigir una unidad concreta ni asumir arritmia.'},
  'PAN-01':{equivalent:'La consulta quirúrgica expresa la misma intención durante este ingreso y mantiene la condición de evolución leve.',check:'ACG, diagnóstico y cirugía. La estabilidad inicial no confirma por sí sola el curso leve. Sin puntuar escalas o pautas de fluidos.'},
  'PAN-02':{equivalent:'Activar endoscopia para descomprimir por CPRE mantiene los tres componentes del plan.',check:'El intervalo del § 6.5 es más amplio que el del ACG para colangitis. Solo se evalúa la urgencia, sin plazo rígido ni esquema antimicrobiano.'},
  'PAN-03':{equivalent:'Vigilar activamente y estudiar nuevos indicios de infección conserva el soporte sin profilaxis.',check:'ACG, antibióticos. No confundir el tratamiento ante infección sospechada con profilaxis. No se puntúa el gas como prueba de exclusión.'},
  'ACV-01':{equivalent:'Movilizar al equipo de ictus con evaluación de reperfusión cubre el mismo circuito.',check:'AHA/ASA 2026 amplía la selección respecto a criterios clásicos del § 8. No se califican edad, escalas, ventanas, dosis ni las metas discordantes de saturación o temperatura.'},
  'ACV-02':{equivalent:'La alerta inmediata al equipo con foco vertebrobasilar equivale a activar el circuito especializado.',check:'AHA/ASA 2026 detalla la selección en oclusión basilar. El apunte no desarrolla esa selección. No se puntúa trombectomía automática ni se infiere NIHSS.'},
  'ACV-03':{equivalent:'Identificar el anticoagulante dentro de la respuesta urgente permite valorar la reversión sin asumir un agente.',check:'El § 9 clasifica la hemorragia, sin un esquema de reversión. La viñeta y AHA/ASA 2022 complementan la evaluación. Validar protocolo local. Sin reversor, dosis o meta de TA puntuables.'},
};

export function facultyBank() {
  const scenarios = approvedScenarios();
  return approvedBank().map((entry,index)=>{
    const c = scenarios[index];
    const [system,document,guide,url] = references[c.source];
    return {...entry,route:'guardia-'+(index+1),system,document,guide,url,card:{...c,...notes[c.id]}};
  });
}
