import type { AvailableOrder, ClinicalCase } from '../../types/clinical';

type Interview = [question: string, match: RegExp, answer: string];
export interface Scenario {
  intake?:string;
  provisional?: { accepted:string[]; unlock?:Record<string,string> };
  setting: string;
  difficulty: string;
  objective: string;
  speaker: string;
  interview: Interview[];
  hypotheses: string[];
  plans: string[];
  requiredStudy: string;
  evidence: string;
  outcome: string;
}

export function interviewAnswer(scene: Scenario, text: string) {
  const normalized = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (scene.provisional) {
    const exact = scene.interview.find(([q]) => q === text);
    if (exact) return exact[2];
    const answers = scene.interview.filter(([,match]) => match.test(normalized));
    return answers.map(([, ,answer]) => answer).join(' ') || 'No hay información disponible sobre esa pregunta.';
  }
  return scene.interview.find(([q,match]) => q === text || match.test(normalized))?.[2]
    ?? 'No hay más datos en el pase sobre esa pregunta.';
}

// IDs are exact catalog keys. No elapsed time, resource cost or physiological
// response has been inferred from the teaching notes.
export function option(id: string, titulo: string, report?: string): AvailableOrder {
  return {
    id, keywords:[id], titulo, reporte:report ?? 'Decisión registrada para la entrega.',
    department: report ? 'Laboratorio central' : 'Enfermería de Urgencias',
    tipo:report ? 'valores' : 'tratamiento', actionId:report ? undefined : id,
    costo_puntos:0, tiempo_espera_min:0, es_pertinente:true,
  };
}

const missing = 'Sin datos en el pase.';
function inpatient(vent: boolean): ClinicalCase {
  const finding = vent ? 'Nueva opacidad alveolar basal derecha.' : 'Infiltrado alveolar nuevo en la base izquierda.';
  return {
    id:vent ? 'resp_04_03' : 'resp_04_02', clinicalModule:'respiratorio',
    code:vent ? '04-03' : '04-02', title:vent ? 'Cambio en UCI' : 'Fiebre en sala',
    patientName:vent ? 'Paciente C' : 'Paciente B', gender:'femenino', age:vent ? 61 : 73, colorTheme:'pink',
    chiefComplaint:vent ? 'Fiebre y aumento de secreciones por el tubo endotraqueal.' : 'Fiebre y tos productiva nuevas durante la internación.',
    history:{hypertension:missing, smoking:missing, allergies:missing, medications:missing, pastSurgeries:missing, familyHistory:missing},
    currentSymptoms:{
      painLocation:missing, painQuality:missing, painIrradiation:missing, painIntensity:0,
      associatedSymptoms:vent ? ['Secreciones purulentas'] : ['Disnea al caminar'],
      onset:'Comenzó esta mañana.', dyspneaLevel:'none',
    },
    initialVitals:vent
      ? {bpSystolic:118,bpDiastolic:71,heartRate:106,respRate:22,oxygenSat:93,temperature:38.6,painScore:0}
      : {bpSystolic:122,bpDiastolic:74,heartRate:98,respRate:23,oxygenSat:94,temperature:38.3,painScore:0},
    physicalExam:{
      general:vent ? 'Intubada, con secreciones purulentas.' : 'Lúcida, sin ventilación mecánica.',
      pulmonary:vent ? 'Crepitantes en la base derecha.' : 'Matidez y crepitantes en la base izquierda.',
      skin:'Diaforesis.', cardiac:missing, abdomen:missing, extremities:missing, neckVessels:missing, neurological:missing,
    },
    complementaryStudies:{
      ecg:{rhythm:missing, summary:missing, stElevationLeads:[], stElevationMm:0, detailedDescription:missing},
      troponins:missing, cpkCkmb:missing, hemogram:missing, biochemistry:missing, coagulation:missing,
      arterialBloodGas:missing, otherDefault:missing, chestXray:finding,
    },
    ordenes_disponibles:{estudios:[]}, expectedActions:[], contraindicatedActions:[],
    targetDiagnosis:vent ? 'Neumonía asociada a ventilación mecánica (NAV)' : 'Neumonía adquirida en el hospital (NAH)',
    debriefNotes:{clinicalPearl:'',guidelineReference:'',keyPitfalls:[]},
  };
}

function build(base: ClinicalCase, scene: Scenario, orders: AvailableOrder[], answer: string, rationale: string) {
  const patient: ClinicalCase = {
    ...base,
    ordenes_disponibles:{estudios:orders},
    expectedActions:[{id:answer,name:orders.find(o => o.id === answer)!.titulo,category:'monitoring',
      isMandatory:true,isCorrect:true,rationale}],
    contraindicatedActions:[],
    debriefNotes:{clinicalPearl:scene.outcome,guidelineReference:'Tema 04 · '+scene.evidence,keyPitfalls:[]},
  };
  return {patient,scene};
}

function film(patient: ClinicalCase) {
  return {...option('film','Rx de tórax',patient.complementaryStudies.chestXray.replaceAll('*','')),
    department:'Radiología & Imagen' as const};
}

// The first entry reuses the original patient. The source-limited rubric is
// only applied inside this review build. Never mutate the regular case bank.
export function topic04(existing: ClinicalCase) {
  const ward = inpatient(false);
  const icu = inpatient(true);
  return [
    build({...existing, targetDiagnosis:'Neumonía adquirida en la comunidad (NAC) lobar derecha'}, {
      setting:'01 · Urgencias', difficulty:'Inicial', speaker:'Paciente',
      objective:'Investiga la disnea y elige la cobertura inicial para ingreso en sala general.',
      interview:[
        ['¿Cuándo empezó?',/cuando|inicio|tiempo|empezo/,'Hace dos días, en casa. Empecé con fiebre y escalofríos.'],
        ['¿Cómo es la tos?',/tos|flema/,'Expulso flema de color herrumbroso.'],
        ['¿Dónde le duele?',/duele|dolor/,'En el lado derecho, al respirar hondo.'],
      ],
      hypotheses:['Infección de inicio extrahospitalario','Origen vascular','Origen cardíaco'],
      plans:['Revisar estabilidad clínica','Ampliar estudios'],
      requiredStudy:'film', evidence:'§§ 2.1, 4.1–4.2, 6.2–6.4',
      outcome:'El inicio en casa y la consolidación orientan al cuadro comunitario. El aspecto del esputo no confirma por sí solo un germen.',
    }, [film(existing),option('extended','Añadir cobertura rutinaria anti-MRSA'),option('standard','Ceftriaxona y azitromicina')],
    'standard','En sala general, el apunte contempla betalactámico y macrólido. No se documentan factores que justifiquen añadir cobertura rutinaria anti-MRSA.'),
    build(ward, {
      setting:'02 · Sala',difficulty:'Intermedia',speaker:'Paciente',
      objective:'Reconstruye el inicio del cuadro y decide la amplitud del tratamiento empírico.',
      interview:[
        ['¿Cuándo ingresó?',/cuando|ingres|inicio|dias/,'Hace cuatro días. No tenía fiebre ni tos al llegar.'],
        ['¿Recibió antibióticos?',/antibiot|medic|tratamiento/,'No recibí antibióticos por vena en los últimos tres meses.'],
        ['¿Necesitó respirador?',/respirador|ventil|intub/,'No me han intubado.'],
      ],
      hypotheses:['Proceso previo al ingreso','Infección de inicio intrahospitalario','Origen cardíaco'],
      plans:['Contrastar con la epidemiología local','Ampliar estudios'],
      requiredStudy:'local', evidence:'§§ 2.1, 4.1–4.2, 7.2, 7.5–7.6',
      outcome:'El cuadro comenzó al cuarto día, sin indicios de incubación al ingreso ni ventilación invasiva. La exposición antibiótica y la epidemiología de la unidad cambian la elección del esquema.',
    }, [film(ward),option('local','Revisar antecedentes y datos de sala','Sin antibióticos IV en 90 días ni shock. La unidad no señala alta prevalencia de multirresistencia.'),
      option('single','Monoterapia bactericida IV'), option('combined','Cobertura combinada para multirresistencia')],
    'single','En esta paciente no ventilada y sin factores documentados de multirresistencia, el apunte propone monoterapia bactericida.'),
    build(icu, {
      setting:'03 · UCI',difficulty:'Avanzada',speaker:'Enfermería',
      objective:'Investiga las secreciones e interpreta el cultivo según el tipo de muestra.',
      interview:[
        ['¿Desde cuándo está intubada?',/cuando|intub|ventil|dias/,'Lleva 96 horas con ventilación invasiva. La fiebre es nueva.'],
        ['¿Qué cambió en las secreciones?',/secrecion|tos|flema/,'Hoy aumentaron y son purulentas.'],
        ['¿Se modificó el tratamiento?',/antibiot|tratamiento|muestra/,'La muestra se tomó antes de cambiar el tratamiento.'],
      ],
      hypotheses:['Colonización de la vía aérea','Infección del parénquima','Origen extrapulmonar'],
      plans:['Revisar el tratamiento con microbiología','Revisar el paquete preventivo'],
      requiredStudy:'sample', evidence:'§§ 2.1, 4.2, 7.1, 7.3–7.4',
      outcome:'El cuadro aparece tras 96 horas de ventilación. La nueva opacidad y el aspirado apoyan infección en este contexto. El umbral depende de la técnica.',
    }, [film(icu),option('sample','Aspirado endotraqueal cuantitativo','Muestra previa al cambio terapéutico. Recuento de 2 × 10⁶ UFC/mL.'),
      option('below','Registrar recuento inferior al umbral'),option('above','Registrar recuento que alcanza el umbral')],
    'above','El aspirado alcanza el umbral de 10⁶ UFC/mL del apunte. Los umbrales del lavado y del cepillado corresponden a otras técnicas.'),
  ];
}
