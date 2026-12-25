import {expansion} from './expansion';
import {linkFacts} from './facts';
// Only imported by the server and offline faculty export. V1 supplies the
// approved observations, not the v2 score or a list of privileged answers.
import {respiratoryBank} from '../src/data/drafts/respiratory';
import {approvedBank} from '../src/data/drafts/approved';
import {studyResult} from '../src/data/studyMedia';
import {category,patientArt} from '../src/components/Monitor';
import type {NursingLogEntry} from '../src/types/clinical';
import {catalog} from '../src/interview/catalog';

export const version='2.0-draft.1';
export const weights={ask:20,exam:15,study:20,reason:20,care:25};
export const names={ask:'Anamnesis',exam:'Examen físico',study:'Estudios',reason:'Razonamiento',care:'Manejo inicial'};
type Rule=[points:number,ids:string,title:string,why:string];
type Definition={
 id:string;system:string;level:string;goal:string;source:string;guide:[string,string];conflict:string;pearl:string;
 questions:[topic:string,polarity:'+'|'-'|'±',points:number,why:string][];
 exam:[key:string,points:number,why:string][];
 interpretation:{options:string[];correct:number;why:string};
 priority:string; evidence:Rule[]; diagnosis:string[]; differential:string[];reason:string;
 measures:Record<string,string>; care:Rule[]; critical:Record<string,string>; incompatible:string[][];
 requires:Record<string,string>; scale?:'qSOFA'; lab?:Record<string,[string,string,string,string]>;
};
const cases:Definition[]=[
{
 id:'PLE-02',system:'Respiratorio',level:'Avanzado',goal:'Distinguir una complicación local de una evolución sin foco y decidir la prioridad.',
 source:'01 · Pleura §§ 3.1, 6.1–6.2 · Modificaciones 8',
 guide:['BTS 2023 · Pleural infection, initial drainage, antibiotics','https://doi.org/10.1136/thorax-2022-219784'],
 conflict:'El apunte conserva sensibilidades históricas. El drenaje y la estrategia antimicrobiana proceden del escenario aprobado y BTS. No puntuar elección de antibiótico, vía, calibre ni técnica.',
 pearl:'¿Qué distingue el empiema de un derrame simple? La purulencia, incluso sin cultivo disponible.',
 questions:[['pain','+',6,'Localiza el dolor derecho pese al tratamiento.'],['trauma','-',2,'El antecedente traumático fue negado.'],['breath','+',6,'La disnea empeoró pese al tratamiento.'],['fever','+',6,'La fiebre persiste durante el tratamiento.']],
 exam:[['pulmonary',6,'Matidez y disminución del murmullo localizan el problema en la base derecha.']],
 interpretation:{options:['Proceso bilateral difuso','Compromiso basal derecho','Compromiso basal izquierdo'],correct:1,why:'La matidez y el murmullo disminuido coinciden en la misma base.'},
 priority:'tap',evidence:[[8,'eco','Caracterizar la colección','Los septos aportan información que no da la opacidad basal.'],[12,'tap','Interpretar el líquido','La purulencia cambia la prioridad del manejo.']],
 diagnosis:['empiema','empiema pleural','piotorax','derrame pleural purulento','infección pleural purulenta'],
 differential:['derrame paraneumónico simple','derrame paraneumónico no complicado','derrame parapneumónico simple','derrame pleural simple'],
 reason:'Un derrame paraneumónico simple no explica el líquido francamente purulento.',
 measures:{a:'Indicar estrategia antimicrobiana',b:'Observar hasta recibir el cultivo',c:'Coordinar drenaje pleural sin esperar cultivo',d:'Alta con control ambulatorio',e:'Activar valoración urgente por el equipo de drenaje'},
 care:[[15,'c|e','Control del foco','Drenar o activar de inmediato al equipo responsable aborda la colección purulenta.'],[10,'a','Cobertura antimicrobiana','El control del foco se complementa con tratamiento de la infección.']],
 critical:{b:'Esperar el cultivo demora la decisión sobre el foco.',d:'El alta no aborda el foco purulento.'},
 incompatible:[['b','c','d','e']],requires:{},scale:'qSOFA'
},
{
 id:'SIN-02',system:'Cardiovascular',level:'Intermedio',goal:'Relacionar el contexto del episodio con mediciones obtenidas en distintas condiciones.',
 source:'08 · Hipotensión y síncope §§ 2.1–2.2, 6.1–6.3 · Modificaciones 4–8',
 guide:['ESC 2018 · Syncope §§ 4.2.2 y 5.3','https://doi.org/10.1093/eurheartj/ehy037'],
 conflict:'El algoritmo está reconstruido en Modificaciones. No se deduce hipovolemia confirmada ni se ordena suspender automáticamente el diurético. Verificar medidas preventivas locales.',
 pearl:'¿Qué aporta repetir la presión de pie? Vincula el cambio tensional con la reproducción del síntoma.',
 questions:[['medication','+',8,'El ajuste reciente puede contribuir al cuadro.'],['intake','+',6,'La baja ingesta orienta la evaluación de volumen.'],['vertigo','±',6,'Diferencia aturdimiento al incorporarse de sensación de giro, que niega.']],
 exam:[['general',3,'La TA acostada es el punto de comparación, no un descarte.'],['neurological',3,'No se documentó focalidad.']],
 interpretation:{options:['Focalidad neurológica','Presión baja ya en reposo','La medición aislada no explica los síntomas de pie'],correct:2,why:'La presión acostada no reproduce la situación en la que aparece el aturdimiento.'},
 priority:'posture',evidence:[[14,'posture','Contrastar posición y síntomas','De pie se reproduce el malestar al bajar la presión.'],[6,'ecg','Valorar riesgo eléctrico','No hay hallazgos de riesgo en este ECG. No explica por sí solo el episodio.']],
 diagnosis:['hipotensión ortostática','hipotensión postural','hipotensión ortostática sintomática','presíncope ortostático'],
 differential:['vértigo','vértigo periférico','síndrome vestibular','arritmia','causa arrítmica','síncope arrítmico'],
 reason:'La reproducción postural orienta a hipotensión. No hay giro y el ECG no aporta hallazgos de riesgo.',
 measures:{a:'Alta según la presión en reposo',b:'Revisar la medicación habitual',c:'Evaluar la volemia',d:'Acordar prevención de caídas',e:'Revisar el ajuste reciente del diurético'},
 care:[[9,'c','Evaluar volumen','La baja ingesta obliga a considerar su contribución.'],[9,'b|e','Revisión farmacológica','Revisar el tratamiento o específicamente el diurético aborda el cambio reciente.'],[7,'d','Seguridad al incorporarse','El aturdimiento aparece al levantarse.']],
 critical:{a:'La presión acostada aislada omite el cambio sintomático.'},incompatible:[['a','c'],['b','e']],requires:{}
},
{
 id:'PAN-01',system:'Digestivo',level:'Inicial',goal:'Decidir qué datos permiten orientar el diagnóstico y qué intervención necesita valoración durante el ingreso.',
 source:'37 · Pancreatitis §§ 4.1–4.4, 6.1, 6.5 · Modificaciones sobre presentación y gravedad',
 guide:['ACG 2024 · Diagnosis, etiology, surgery','https://webfiles.gi.org/links/journals/AJG-Clinical-Guidelines-Highlights-Acute-Pancreatitis-2024-FINAL.pdf'],
 conflict:'No usar el plazo de CPRE de la cátedra como criterio universal. Aquí no se documentan colangitis ni obstrucción. Estabilidad inicial no confirma evolución leve. Excluir escalas con inconsistencias del material.',
 pearl:'¿Por qué no exigir TC? El dolor típico y la elevación enzimática ya sustentan el diagnóstico.',
 questions:[['radiation','+',12,'La irradiación dorsal caracteriza el dolor epigástrico.'],['vomit','+',8,'Los vómitos acompañan al dolor, sin determinar la etiología.']],
 exam:[['general',3,'Se documentaron estabilidad y ausencia de fiebre.'],['skin',3,'No hay ictericia en el examen.']],
 interpretation:{options:['Estabilidad inicial sin ictericia','Obstrucción demostrada al examen','Gravedad definitiva establecida al ingreso'],correct:0,why:'La exploración inicial no establece por sí sola la gravedad evolutiva ni demuestra una obstrucción.'},
 priority:'lipase',evidence:[[12,'lipase','Integrar la lipasa','840 U/L con límite superior de 60 U/L aporta el criterio enzimático.'],[8,'us','Investigar el origen','La litiasis sugiere origen biliar sin dilatación de la vía.']],
 diagnosis:['pancreatitis aguda','pancreatitis biliar','pancreatitis aguda biliar','pancreatitis aguda de origen biliar','pancreatitis litiásica'],
 differential:['colangitis','colangitis aguda','colecistitis','colecistitis aguda','obstrucción biliar','coledocolitiasis'],
 reason:'Contrasta otras causas biliares con dolor y lipasa. La litiasis aislada no documenta infección ni obstrucción del colédoco.',
 measures:{a:'Exigir TC antes de confirmar el cuadro',b:'Iniciar medidas de soporte',c:'Valorar colecistectomía durante el ingreso si evoluciona como leve',d:'Coordinar CPRE urgente por litiasis vesicular',e:'Consultar a cirugía antes del alta para resolución vesicular si el curso es leve'},
 care:[[13,'b','Soporte inicial','Es la medida inicial del escenario estable.'],[12,'c|e','Plan biliar condicionado','La valoración quirúrgica durante el mismo ingreso es pertinente si se confirma evolución leve.']],
 critical:{a:'No hace falta una TC sistemática para confirmar con estos datos.',d:'La litiasis vesicular sola no justifica CPRE urgente.'},
 incompatible:[['c','d','e']],requires:{},lab:{lipase:['Lipasa','840','U/L','Límite superior 60 U/L']}
},
{
 id:'ACV-03',system:'Neurológico',level:'Avanzado',goal:'Integrar focalidad, evolución y medicación antes de elegir una intervención urgente.',
 source:'51 · ACV §§ 5, 7, 8.1, 9 · Modificaciones 25, 48, 50',
 guide:['ESO/EANS 2025 · Spontaneous ICH, haemostatic therapies','https://doi.org/10.1177/23969873251340815'],
 conflict:'Las modificaciones conservan diferencias de saturación, temperatura y NIHSS. El protocolo y el anticoagulante no constan. No calificar reversor, objetivo de TA ni ventana. Glasgow y NIHSS incompletos.',
 pearl:'¿Qué impide elegir un reversor concreto? Falta identificar el anticoagulante y aplicar el protocolo local.',
 questions:[['medication','+',11,'Anticoagulante oral reciente sin agente especificado.'],['consciousness','+',9,'El deterioro de conciencia acompaña la debilidad izquierda.']],
 exam:[['general',2,'Documentar la TA sin imponer una meta no validada.'],['neurological',4,'La hemiparesia izquierda y el deterioro requieren integración urgente.']],
 interpretation:{options:['Debilidad derecha aislada','Compromiso focal izquierdo y de conciencia','Alteración de conciencia sin focalidad'],correct:1,why:'La hemiparesia se suma al deterioro de la conciencia.'},
 priority:'ct',evidence:[[6,'glucose','Comprobar glucemia','La glucemia es normal en el escenario.'],[14,'ct','Revisar TC sin contraste','La TC documenta hemorragia derecha y cambia el manejo.']],
 diagnosis:['hemorragia intracerebral','hemorragia intraparenquimatosa','acv hemorrágico','ictus hemorrágico','hematoma intraparenquimatoso','hemorragia cerebral','hemorragia intraparenquimatosa derecha'],
 differential:['acv isquémico','ictus isquémico','infarto cerebral','evento isquémico','hipoglucemia'],
 reason:'La focalidad también puede ser isquémica. La TC muestra sangre intraparenquimatosa y la glucemia es normal.',
 measures:{a:'Valorar reversión específica según fármaco y protocolo',b:'Estabilizar a la paciente',c:'Iniciar trombólisis por la focalidad',d:'Activar al equipo de emergencia',e:'Identificar el anticoagulante y consultar reversión protocolizada'},
 care:[[8,'b','Estabilización','El deterioro de conciencia exige priorizar la estabilización.'],[8,'d','Activar al equipo','Se requiere atención urgente coordinada.'],[9,'a|e','Evaluar reversión dirigida','Identificar el anticoagulante permite valorar la estrategia específica con el equipo.']],
 critical:{c:'La hemorragia documentada es incompatible con trombólisis.'},incompatible:[['a','c','e']],requires:{}
}
];

const exams:Record<string,string>={general:'Estado general',pulmonary:'Pulmones',neurological:'Neurológico',skin:'Piel y mucosas'};
const approved=[...respiratoryBank(),...approvedBank()];
const legacy=cases.map((d,index)=>{
  const {patient:p,scene}=approved.find(e=>e.patient.id===d.id)!;
  const studies=p.ordenes_disponibles.estudios.filter(o=>!o.actionId).map(o=>{
    const media=studyResult(p,{caseId:p.id,orderId:o.id,responseText:o.reporte} as NursingLogEntry)?.media;
    return {id:o.id,label:o.titulo,category:category(o.id),needs:scene.provisional?.unlock?.[o.id],
      report:o.reporte!,table:d.lab?.[o.id],duration:o.tiempo_espera_min||null,
      source:'Viñeta '+d.id+' · estudios',image:media?{src:media.src,source:media.source}:undefined};
  });
  const facts=linkFacts(d.questions,scene.interview);
  const exam=d.exam.map(([key,points,why])=>({id:key,points,why,label:exams[key],
    finding:p.physicalExam[key as keyof typeof p.physicalExam] as string}));
  const orders=Object.entries(d.measures).map(([id,label])=>({id,label}));
  const vitals=Object.entries(p.initialVitals).filter(([k,v])=>Number.isFinite(v)&&k!=='painScore');
  const card={prompts:facts.map(f=>f.prompt),key:index+1,version,title:p.title,system:d.system,level:d.level,goal:d.goal,complaint:p.chiefComplaint,
    speaker:scene.speaker,patient:scene.intake??(p.gender==='femenino'?'Mujer':p.gender==='masculino'?'Hombre':'Paciente')+' · '+p.age+' años',art:patientArt(p),opening:catalog[p.id].opening,
    vitals:Object.fromEntries(vitals) as Record<string,number>,scale:d.scale,orders,
    exam:exam.map(({id,label})=>({id,label})),studies:studies.map(({id,label,category,needs})=>({id,label,category,needs}))};
  return {...d,card,version,studies,facts,exam,scene,outcome:scene.outcome,
    unknown:'Todo dato sin respuesta autorizada queda sin documentar.'};
});
type Legacy=typeof legacy[number];
export type Card=Legacy['card'] & {prompts?:string[];requires?:Record<string,string>;optional?:string};
export type Case=Omit<Legacy,'scene'|'card'> & {
  card:Card; scene:Pick<Legacy['scene'],'speaker'|'caseId'|'interview'> & {caseId:string};
  other?:string;imaging?:string
};
export const bank:Case[]=[...legacy.map(item=>({...item,scene:{...item.scene,caseId:item.id}})),...expansion(version)];

export function validateBank(items:Case[]){
  const unique=(values:string[])=>values.every(Boolean)&&new Set(values).size===values.length;
  if(!unique(items.map(c=>c.id))||!unique(items.map(c=>String(c.card.key))))throw Error('Duplicate mission');
  for(const c of items){
    const exams=c.exam.map(e=>e.id),studies=c.studies.map(s=>s.id),choices=Object.keys(c.measures);
    const sum=(values:number[])=>values.reduce((a,b)=>a+b,0);
    if(!unique(c.facts.map(f=>f.id))||!c.source||!c.guide[1].startsWith('https://')||!c.reason||!c.diagnosis.length||!c.differential.length||
      !c.interpretation.options[c.interpretation.correct]||!unique(exams)||!unique(studies)||
      sum(c.facts.map(f=>f.points))!==20||sum(c.exam.map(e=>e.points))!==6||
      sum(c.evidence.map(e=>e[0]))!==20||sum(c.care.map(e=>e[0]))!==25||
      c.facts.some(f=>!f.why)||c.exam.some(e=>!e.finding||!e.why)||
      c.studies.some((s,i)=>!s.report||!s.source||(s.needs&&!studies.slice(0,i).includes(s.needs)))||
      c.evidence.some(e=>!e[3]||!studies.includes(e[1]))||!c.evidence.some(e=>e[1]===c.priority)||
      c.care.some(e=>!e[3]||!e[1].split('|').every(id=>choices.includes(id)&&!Object.hasOwn(c.critical,id)))||
      c.incompatible.flat().some(id=>!choices.includes(id))||
      Object.entries(c.requires).some(([id,s])=>!choices.includes(id)||!studies.includes(s)))throw Error('Invalid case definition');
    linkFacts(c.questions,c.scene.interview);
  }
}
validateBank(bank);
