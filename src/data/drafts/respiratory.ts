import type { AvailableOrder, ClinicalCase } from '../../types/clinical';
import { option, type Scenario } from './topic04';

export type Draft = {
  system?:ClinicalCase['clinicalModule']; speaker?:string; intake?:string;
  id:string; title:string; difficulty:'Inicial'|'Intermedio'|'Avanzado';
  age:number; gender:ClinicalCase['gender']; complaint:string;
  vitals?:[number,number,number,number,number,number];
  interview:Scenario['interview']; exam:Partial<ClinicalCase['physicalExam']>;
  studies:[string,string,string,AvailableOrder['modality']?][];
  unlock?:Record<string,string>;
  hypotheses:string[]; plans:[string,string][];
  accepted:string[]; outcome:string; evidence:string;
};

const missing = 'Sin datos en el pase.';
export function mission(d:Draft) {
  const [bpSystolic,bpDiastolic,heartRate,respRate,oxygenSat,temperature] = d.vitals ?? Array<number>(6).fill(NaN);
  const studies = d.studies.map(([id,title,report,modality]) => {
    const item = option(id,title,report);
    if (modality) {
      item.modality = modality;
      item.department = 'Radiología & Imagen';
      item.tipo = 'imagen';
    }
    return item;
  });
  const patient:ClinicalCase = {
    id:d.id, code:d.id, title:d.title, clinicalModule:d.system ?? 'respiratorio',
    age:d.age, gender:d.gender, patientName:'Paciente', colorTheme:'blue', chiefComplaint:d.complaint,
    history:{hypertension:missing, smoking:missing, allergies:missing, medications:missing, pastSurgeries:missing, familyHistory:missing},
    currentSymptoms:{painLocation:missing,painQuality:missing,painIrradiation:missing,painIntensity:0,
      associatedSymptoms:[],onset:d.complaint,dyspneaLevel:'none'},
    initialVitals:{bpSystolic,bpDiastolic,heartRate,respRate,oxygenSat,temperature,painScore:0},
    physicalExam:{general:missing,cardiac:missing,pulmonary:missing,skin:missing,abdomen:missing,
      extremities:missing,neckVessels:missing,neurological:missing,...d.exam},
    complementaryStudies:{
      ecg:{rhythm:missing, summary:missing, stElevationLeads:[], stElevationMm:0, detailedDescription:missing},
      troponins:missing, cpkCkmb:missing, hemogram:missing, biochemistry:missing, coagulation:missing,
      arterialBloodGas:missing, otherDefault:missing, chestXray:studies.find(o=>o.modality==='RX')?.reporte ?? missing,
    },
    ordenes_disponibles:{estudios:[...studies,...d.plans.map(([id,title])=>option(id,title))]},
    expectedActions:[], contraindicatedActions:[], targetDiagnosis:d.outcome,
    debriefNotes:{clinicalPearl:d.outcome,guidelineReference:d.evidence,keyPitfalls:[]},
  };
  const scene = {
    caseId:d.id,setting:d.title,difficulty:d.difficulty,intake:d.intake,speaker:d.speaker ?? 'Paciente',interview:d.interview,
    objective:'Investiga el cuadro y registra tu plan en Decidir.',
    hypotheses:d.hypotheses,plans:[],requiredStudy:'',evidence:d.evidence,outcome:d.outcome,
    provisional:{accepted:d.accepted,unlock:d.unlock},
  };
  return {patient,scene} satisfies {patient:ClinicalCase;scene:Scenario};
}

const position = /almohad|acost|tumbad|horizontal|recost|ortopnea|duerm|dormir|decubito|tendid/;
const weight = /peso|kilo|adelgaz|engord|baj[oó] de|masa corporal/;
const fever = /fiebre|febril|temperatura|calentura/;
const pain = /dolor|duele|puntad|molesta.*respir/;
const background = /antecedent|enfermedad|padec|corazon|cardiac|cardiop|problema.*prev/;
const meds = /medic[aio]|remedio|tratamiento|farmac|pastill|droga|que (?:esta )?tom(?:a|ando)|toma (?:algo|alguna? medic)|tomas algo|antiarritm|recet|amiodaron|comprimido/;
const exposure = /\baves?\b|pajaro|palom|mascota|animales?|\bcasa\b|hogar|vivienda|domicilio|donde vive|trabaj|laboral|ocupacion|profesion|dedica|expos|expuest|ambient|entorno|polvo|moho|oficio|empleo|granja|criadero/;
const course = /evolu|sintoma|falta de aire|disnea|respir|ahog|que le pasa|desde cuando (?:le pasa|esta asi|se siente asi)|cuanto (?:tiempo )?lleva|cuando (?:empezo|comenzo) (?:esto|el cuadro)/;

export function respiratoryBank() {
  return [
    mission({
      id:'PLE-01',title:'Cada noche me cuesta acostarme',difficulty:'Inicial',age:71,gender:'masculino',
      complaint:'Disnea progresiva en cinco días.',vitals:[132,78,94,22,94,36.6],
      interview:[
        ['¿Cómo duerme por la noche?',position,'Duermo con tres almohadas.'],
        ['¿Cambió de peso?',weight,'Subí 3 kg en una semana.'],
        ['¿Tiene antecedentes médicos?',background,'Tengo insuficiencia cardíaca.'],
        ['¿Tuvo fiebre?',fever,'No tuve fiebre.'],
        ['¿Le duele al respirar?',pain,'No tengo dolor al respirar.'],
        ['¿Cómo evolucionó la disnea?',course,'Me falta cada vez más el aire desde hace cinco días.'],
      ],
      exam:{neckVessels:'Ingurgitación yugular.',extremities:'Edema bilateral con fóvea.',pulmonary:'Murmullo vesicular disminuido en ambas bases.'},
      studies:[
        ['rx','Rx de tórax','Cardiomegalia, congestión y derrames pequeños bilaterales.','RX'],
        ['eco','Ecografía pleural','Líquido libre a ambos lados.','Ecografía'],
        ['renal','Creatinina y electrolitos','Disponibles para el seguimiento. El caso no especifica valores.'],
      ],
      hypotheses:['Proceso inflamatorio','Sobrecarga de volumen','Origen vascular'],
      plans:[
        ['puncture','Punción bilateral inicial de rutina'],
        ['volume','Descongestionar y reevaluar los derrames'],
        ['conditional','Descongestionar y estudiar la pleura si no mejora o hay rasgos atípicos'],
      ],
      accepted:['volume','conditional'],
      outcome:'Derrames probablemente trasudativos por insuficiencia cardíaca. La ortopnea, el aumento de peso y la congestión bilateral orientan a descongestionar y reevaluar. No todos los derrames requieren una punción inicial.',
      evidence:'01 §§ 1.2 y 2.3 · Modificaciones 4–5 · BTS, evaluación del derrame.',
    }),
    mission({
      id:'PLE-02',title:'La fiebre no cede',difficulty:'Intermedio',age:57,gender:'femenino',
      complaint:'Fiebre persistente y dolor pleurítico tras varios días de tratamiento por neumonía.',vitals:[112,68,112,26,93,38.7],
      interview:[
        ['¿Dónde le duele?',pain,'Me duele más del lado derecho, pese al tratamiento.','pain'],
        ['¿Recibió algún golpe?',/trauma|golpe|caida|accidente|lesion/,'No tuve ningún traumatismo.','trauma'],
        ['¿Cómo respira desde que inició el tratamiento?',course,'Me falta más el aire a pesar del tratamiento.','breath'],
        ['¿Cómo sigue la fiebre?',fever,'Sigo con fiebre.','fever'],
      ],
      exam:{pulmonary:'Matidez y disminución del murmullo en la base derecha.'},
      studies:[
        ['rx','Rx de tórax','Opacidad basal y derrame derecho.','RX'],
        ['eco','Ecografía pleural','Colección septada a la derecha.','Ecografía'],
        ['tap','Punción guiada simulada','Líquido francamente purulento.'],
      ],unlock:{tap:'eco'},
      hypotheses:['Reacción pleural simple','Foco pleural complicado','Causa vascular'],
      plans:[
        ['drain','Drenaje pleural sin esperar cultivo y estrategia antimicrobiana'],
        ['wait','Antibiótico y observación hasta el cultivo'],
        ['team','Activar ahora al equipo de drenaje y definir cobertura antimicrobiana'],
        ['home','Alta con seguimiento ambulatorio'],
      ],accepted:['drain','team'],
      outcome:'Empiema. El pus distingue esta infección de un derrame paraneumónico simple. Hay que controlar el foco con drenaje y definir la estrategia antimicrobiana sin esperar el cultivo para decidir el drenaje.',
      evidence:'01 §§ 3.1, 6.1–6.2 · Modificaciones 8 · BTS, infección pleural y drenaje inicial.',
    }),
    mission({
      id:'PLE-03',title:'El líquido volvió',difficulty:'Intermedio',age:66,gender:'masculino',
      complaint:'Reaparece la disnea tras una evacuación pleural reciente.',vitals:[124,74,96,22,95,36.5],
      interview:[
        ['¿Fuma o fumó?',/fum|tabac|tabaqu|cigarr|habitos/,'Tengo antecedentes de tabaquismo.'],
        ['¿Notó cambios de peso?',weight,'Bajé 6 kg sin proponérmelo en dos meses.'],
        ['¿Le falta el aire al acostarse?',position,'No me falta el aire al acostarme.'],
        ['¿Tuvo fiebre?',fever,'No tuve fiebre.'],
        ['¿Qué pasó tras la evacuación?',/evacua|extraj|sacaron|liquido|puncion|drenaj|disnea|ahog/,'Hace poco me sacaron líquido y volví a sentir falta de aire.'],
      ],
      exam:{pulmonary:'Matidez y murmullo disminuido en base izquierda.',extremities:'Sin signos de congestión periférica.'},
      studies:[
        ['rx','Rx de tórax','Derrame izquierdo.','RX'],
        ['tc','TC de tórax','Engrosamiento pleural nodular.','TC'],
        ['prior','Informe previo del líquido','Compatible con exudado. Citología inicial negativa.'],
      ],
      hypotheses:['Origen congestivo','Proceso pleural infiltrativo','Origen infeccioso'],
      plans:[
        ['close','Cerrar el estudio con la citología inicial'],
        ['repeat','Repetir solo la evacuación si vuelve la disnea'],
        ['tissue','Derivar para obtener tejido mediante biopsia guiada'],
        ['scope','Derivar para valorar toracoscopia y obtener tejido'],
      ],accepted:['tissue','scope'],
      outcome:'Derrame exudativo recurrente con sospecha de malignidad pleural. La pérdida de peso y la nodularidad justifican buscar tejido aunque la citología inicial sea negativa. No hay cáncer confirmado.',
      evidence:'01 §§ 1.3 y 6.3 · Modificaciones 14 · BTS, citología y biopsia pleural.',
    }),
    mission({
      id:'EPI-01',title:'Me falta el aire en la subida',difficulty:'Inicial',age:70,gender:'masculino',
      complaint:'Tos seca y disnea de esfuerzo progresivas en 12 meses.',vitals:[128,76,86,20,95,36.5],
      interview:[
        ['¿Qué exposiciones tuvo en casa o en el trabajo?',exposure,'No reconozco ninguna exposición relevante.'],
        ['¿Tiene síntomas autoinmunes?',/autoinmun|articula|reumat|raynaud|conectivo/,'No refiero síntomas autoinmunes.'],
        ['¿Usa medicación asociada a estos síntomas?',meds,'No uso fármacos asociados a este cuadro.'],
        ['¿Desde cuándo tiene tos?',/\btos\b|esfuerzo|disnea|respir|subir|ahog|desde cuando/,'La tos seca y la falta de aire al hacer esfuerzo han ido a más en estos doce meses.'],
      ],
      exam:{pulmonary:'Crepitantes finos bibasales.'},
      studies:[
        ['function','Función pulmonar','Restricción y DLCO reducida.'],
        ['hrct','TCAR','Reticulación basal y subpleural, bronquiectasias de tracción y panalización, sin rasgos dominantes de otro patrón.','TC'],
      ],
      hypotheses:['Obstrucción crónica','Patrón fibrosante basal','Proceso infeccioso'],
      plans:[
        ['obstruction','Orientar el manejo a obstrucción crónica por la edad'],
        ['integrate','Revisar causas secundarias y derivar a evaluación multidisciplinaria especializada'],
        ['close','Fijar la etiología a partir del patrón de la TCAR'],
      ],accepted:['integrate'],
      outcome:'Patrón de neumonía intersticial usual (NIU/UIP) en la TCAR. La hipótesis principal es fibrosis pulmonar idiopática. El patrón no define la etiología. Corresponde revisar causas secundarias e integrar los hallazgos en equipo.',
      evidence:'02 §§ 3.3, 6–8 · Modificaciones 6 y 78–79 · ATS/ERS/JRS/ALAT 2022, tabla 3 y figura 10.',
    }),
    mission({
      id:'EPI-02',title:'Los domingos me pasa más',difficulty:'Intermedio',age:44,gender:'femenino',
      complaint:'Tos seca y disnea intermitentes desde hace tres meses.',vitals:[118,72,90,20,96,36.7],
      interview:[
        ['¿Cómo es la tos?',/\btos\b|tose|flema/,'Es una tos seca, va y viene.'],
        ['¿Qué hay en su ambiente de casa o trabajo?',exposure,'Cuido palomas. Empeoro tras limpiar el palomar y mejoro si paso varios días fuera.'],
        ['¿Cuánto tiempo lleva así?',course,'Hace tres meses que me pasa por momentos.'],
      ],
      exam:{pulmonary:'Crepitantes finos dispersos, sin sibilancias predominantes.'},
      studies:[['hrct','TCAR inspiratoria y espiratoria','Nódulos centrilobulillares mal definidos, atenuación en mosaico y atrapamiento aéreo, sin signos claros de fibrosis.','TC']],
      hypotheses:['Obstrucción bronquial','Origen ambiental','Origen vascular'],
      plans:[
        ['avoid','Evitar temporalmente la exposición sospechosa y derivar para confirmar'],
        ['image','Cerrar el diagnóstico con el patrón de atenuación'],
        ['unchanged','Continuar la rutina sin investigar exposiciones'],
        ['assess','Interrumpir temporalmente el contacto y solicitar valoración especializada de la exposición'],
      ],accepted:['avoid','assess'],
      outcome:'Sospecha de neumonitis por hipersensibilidad no fibrótica. La relación con el palomar y el conjunto de hallazgos en TCAR orientan la investigación. El mosaico aislado no la demuestra. Conviene evitar temporalmente el contacto y derivar para confirmar.',
      evidence:'02 §§ 4.2, 5.2 y 7 · Modificaciones 50, 63 y 71 · ATS/JRS/ALAT 2020, tabla 5 y dominios diagnósticos.',
    }),
    mission({
      id:'EPI-03',title:'Desde hace unas semanas me ahogo más',difficulty:'Avanzado',age:69,gender:'masculino',
      complaint:'Tos seca y disnea subaguda de varias semanas.',vitals:[122,74,82,22,93,36.8],
      interview:[
        ['¿Se le hinchan las piernas?',/edema|hinch|pierna|tobillo/,'No tengo hinchazón.'],
        ['¿Usa algún medicamento?',meds,'Tomo amiodarona por una arritmia desde hace nueve meses.'],
        ['¿Tuvo contacto con alguien enfermo?',/contacto|contagi|enfermo|infeccion/,'No recuerdo un contacto respiratorio claro.'],
        ['¿Le falta el aire al acostarse?',position,'No tengo dificultad para respirar al acostarme.'],
        ['¿Desde cuándo nota el cambio?',/tos seca|disnea|ahog|falta de aire|el cambio|sintomas/,'Desde hace unas semanas me ahogo más. Tengo tos seca.'],
      ],
      exam:{pulmonary:'Crepitantes bilaterales.',general:'Sin signos manifiestos de congestión.'},
      studies:[['rx','Rx de tórax','Opacidades bilaterales.','RX'],['hrct','TCAR','Vidrio deslustrado bilateral y reticulación.','TC']],
      hypotheses:['Congestión','Efecto de un tratamiento','Infección respiratoria'],
      plans:[
        ['age','Atribuir la disnea a la edad y controlar en consulta'],
        ['continue','Mantener la medicación sin revisarla y estudiar infección'],
        ['review','Revisar urgentemente la medicación, coordinar posible retiro y alternativa con cardiología y evaluar infección y congestión'],
      ],accepted:['review'],
      outcome:'Sospecha de toxicidad pulmonar farmacológica. Importa la cronología de la amiodarona. La TCAR es inespecífica. Hay que evaluar infección y congestión y coordinar con cardiología la revisión urgente del fármaco y sus alternativas.',
      evidence:'02 §§ 5.1 y 8.1–8.3 · Modificaciones 1 y 6 · ACC/AHA/ACCP/HRS 2023, tabla 24.',
    }),
  ];
}
