import { mission, type Draft } from './respiratory';

const references = {
  cardio:['08 · Hipotensión arterial y síncope','ESC 2018 · Síncope'],
  digestivo:['37 · Pancreatitis aguda','ACG 2024 · Pancreatitis'],
  neuro:['51 · Accidente cerebrovascular','AHA/ASA 2026 · Isquemia'],
  bleed:['51 · Accidente cerebrovascular','AHA/ASA 2022 · Hemorragia'],
};
type ScenarioCard = Omit<Draft,'accepted'|'evidence'|'plans'|'system'> & {
  source:keyof typeof references; intake:string;
  sections:string;
  expected:string; alternative:string; distractor:string; secondDistractor?:string;
};

function card(c:ScenarioCard,index:number) {
  const [document,guide] = references[c.source];
  const plans:Draft['plans'] = [
    ['main',c.expected],['other',c.distractor],['equivalent',c.alternative],
  ];
  if (c.secondDistractor) plans.push(['other2',c.secondDistractor]);
  const offset = index % plans.length;
  const entry = mission({...c,system:c.source==='bleed'?'neuro':c.source,
    plans:[...plans.slice(offset),...plans.slice(0,offset)],
    accepted:['main','equivalent'],evidence:[document,c.sections,guide].join(' · ')});
  return entry;
}

const before = /antes|previo|prodrom|aviso|sintio|sintoma|nausea|sudor|vista|vision/;
const family = /famil|pariente|muerte|subita|herman|padre|madre/;
const onset = /cuando|tiempo|inicio|empez|comenz|ultimo|ultima|normal|bien|hora|momento|brusc|repent/;
const radiation = /dolor|duele|irradia|espalda|corre|localiz|donde|abdomen/;
const ecg:Draft['studies'][number] = ['ecg','Electrocardiograma','Sin hallazgos de riesgo.','ECG'];
const glucose:Draft['studies'][number] = ['glucose','Glucemia capilar','Glucemia normal.'];
const ct:Draft['studies'][number] = ['ct','TC sin contraste','Sin hemorragia.','TC'];
const neuroHypotheses = ['Origen vascular','Alteración metabólica','Origen periférico'];
const cardioHypotheses = ['Mecanismo reflejo','Origen cardíaco','Cambio postural'];

export function approvedScenarios() {
  const cases:ScenarioCard[] = [
    {
      source:'cardio',id:'SIN-01',title:'Me desmayé en la fila',difficulty:'Inicial',
      age:22,gender:'masculino',complaint:'Pérdida de conciencia en una fila.',intake:'Joven de 22 años · TA 116/72 mmHg · FC 72 lpm',
      interview:[
        ['¿Qué hacía en ese momento?',/hac[ií]|fila|calor|ambiente|lugar|de pie|parad|circunstancia/,'Estaba de pie en un lugar caluroso.'],
        ['¿Qué sintió antes?',before,'Tuve náuseas, sudé y se me oscureció la visión.'],
        ['¿Cómo se recuperó?',/recuper|despues|acost|tumb|despert|volvio/,'Al quedar acostado me recuperé rápido y por completo.'],
        ['¿Sintió dolor de pecho o palpitaciones?',/pecho|torac|palpit|latid/,'No tuve dolor de pecho ni palpitaciones.'],
        ['¿Hay antecedentes familiares relevantes?',family,'No hay antecedentes familiares de muerte súbita.'],
      ],
      exam:{general:'Examen normal.',neurological:'Sin signos neurológicos.'},studies:[ecg],hypotheses:cardioHypotheses,
      expected:'Tras evaluar, educar sobre prevención y signos de alarma',
      alternative:'Explicar los desencadenantes, cómo prevenir recurrencias y cuándo volver a consultar',
      distractor:'Solicitar TC cerebral de rutina antes de orientar al paciente',
      outcome:'Compatible con síncope reflejo de bajo riesgo. El calor, los pródromos y la recuperación completa orientan el episodio. La evaluación inicial no aporta indicios que justifiquen una TC cerebral rutinaria.',
      sections:'§§ 2.2, 4.1, 5.2 y 6.1–6.2 · Modificaciones 4–8',
    },
    {
      source:'cardio',id:'SIN-02',title:'Todo gira cuando me levanto',difficulty:'Intermedio',
      age:74,gender:'femenino',complaint:'Aturdimiento al ponerse de pie.',intake:'Mujer · 74 años',
      interview:[
        ['¿Qué cambió en su medicación?',/medic|remedio|pastilla|farmac|diuretic|tratamiento|toma|recet/,'Hace poco me ajustaron un diurético.','medication'],
        ['¿Cómo ha sido su ingesta?',/ingesta|beb|comid|come|liquid|agua|hidrat|alimenta/,'He ingerido poco.','intake'],
        ['¿Siente que gira el entorno?',/gir|vertig|mareo|vueltas|aturd/,'Es aturdimiento al levantarme, no siento que todo gire.','vertigo'],
      ],
      exam:{general:'TA acostada 142/78 mmHg.',neurological:'Sin focalidad.'},
      studies:[['posture','Presión en decúbito y de pie','Acostada 142/78 mmHg. A los 3 minutos de pie 110/65 mmHg, con reproducción de los síntomas.'],ecg],
      hypotheses:cardioHypotheses,expected:'Evaluar volemia, revisar medicación y prevenir caídas',
      alternative:'Revisar el diurético y el estado de volumen con un plan de seguridad al levantarse',
      distractor:'Dar el alta basándose solo en la presión acostada',
      outcome:'Hipotensión ortostática sintomática. La caída de presión reproduce el malestar. Importan la poca ingesta y el ajuste reciente de medicación.',
      sections:'§§ 2.1–2.2 y 6.3 · Modificaciones 4–8',
    },
    {
      source:'cardio',id:'SIN-03',title:'Caí a mitad del partido',difficulty:'Avanzado',
      age:28,gender:'masculino',complaint:'Pérdida brusca de conciencia durante un partido.',intake:'Hombre de 28 años · Ya recuperado',
      interview:[
        ['¿En qué momento del partido fue?',/partido|momento|esfuerzo|ejercicio|jugaba|deporte|durante|corria/,'Fue en pleno esfuerzo.'],
        ['¿Notó algo antes de caer?',before,'Fue de golpe, sin aviso.'],
        ['¿Qué antecedentes hay en la familia?',family,'Un familiar de primer grado murió de forma súbita siendo joven.'],
      ],
      exam:{general:'Recuperó la conciencia.'},studies:[['ecg','Electrocardiograma','ECG inicial sin hallazgos concluyentes.','ECG']],
      hypotheses:cardioHypotheses,expected:'Monitorizar y solicitar evaluación cardiológica urgente',
      alternative:'Activar valoración urgente por cardiología en una unidad con monitorización',
      distractor:'Autorizar el regreso al deporte por el primer ECG',
      outcome:'Síncope de alto riesgo. El esfuerzo, la ausencia de aviso y la muerte súbita familiar exigen evaluación urgente aunque el primer ECG no sea concluyente. No se ha demostrado una causa específica.',
      sections:'§§ 2.2 y 6.1–6.3 · Modificaciones 4–8 y revisión del ECG',
    },
    {
      source:'digestivo',id:'PAN-01',title:'El dolor me atraviesa',difficulty:'Inicial',
      age:45,gender:'femenino',complaint:'Dolor epigástrico persistente.',intake:'Mujer de 45 años · Estable',
      interview:[
        ['¿Hacia dónde va el dolor?',radiation,'Me duele en la boca del estómago y se me va a la espalda.','radiation'],
        ['¿Tuvo vómitos?',/vomit|devolv|digesti/,'Sí, tuve vómitos.','vomit'],
      ],
      exam:{general:'Estable, afebril.',skin:'Sin ictericia.'},
      studies:[['lipase','Lipasa','840 U/L. Límite normal 60 U/L.'],['us','Ecografía abdominal','Litiasis vesicular sin dilatación de la vía biliar.','Ecografía']],
      hypotheses:['Proceso gastroduodenal','Origen pancreatobiliar','Origen vascular'],
      expected:'Iniciar soporte y valorar colecistectomía en este ingreso si la evolución es leve',
      alternative:'Dar soporte y consultar a cirugía para resolución vesicular antes del alta si se confirma curso leve',
      distractor:'Exigir TC como condición para confirmar el diagnóstico',
      secondDistractor:'Coordinar CPRE urgente por el hallazgo vesicular aislado',
      outcome:'Pancreatitis aguda probablemente biliar. El dolor típico y la elevación de lipasa sustentan el diagnóstico. No se requiere TC sistemática ni hay datos de obstrucción o colangitis que justifiquen CPRE urgente.',
      sections:'§§ 4.1–4.4, 6.1 y 6.5 · Modificaciones sobre presentación clínica y gravedad',
    },
    {
      source:'digestivo',id:'PAN-02',title:'Dolor, escalofríos y ojos amarillos',difficulty:'Intermedio',
      age:61,gender:'masculino',complaint:'Dolor epigástrico y escalofríos.',intake:'Hombre de 61 años · Temperatura 39 °C',
      interview:[
        ['¿Cómo es el dolor?',radiation,'Me duele en la boca del estómago y se corre a la espalda.'],
        ['¿Notó cambios de color?',/amarill|ojos|color|icter/,'Tengo los ojos amarillos.'],
      ],
      exam:{general:'Fiebre de 39 °C.',skin:'Ictericia.'},
      studies:[['lipase','Lipasa','Lipasa elevada.'],['liver','Perfil hepático','Bilirrubina directa y fosfatasa alcalina elevadas.'],['us','Ecografía abdominal','Vía biliar dilatada y cálculo en colédoco.','Ecografía']],
      hypotheses:['Inflamación vesicular','Proceso obstructivo con infección','Inflamación sin obstrucción'],
      expected:'Estabilizar, iniciar antimicrobianos y coordinar drenaje biliar urgente por CPRE',
      alternative:'Activar endoscopia urgente para CPRE de drenaje mientras se estabiliza y se inicia cobertura antimicrobiana',
      distractor:'Esperar el descenso de la lipasa para activar el drenaje',
      outcome:'Pancreatitis biliar con sospecha de colangitis. La fiebre, ictericia y obstrucción orientan a infección biliar. La activación del drenaje no depende del descenso de la lipasa.',
      sections:'§§ 4.2–4.4, 6.1 y 6.5 · Modificaciones, reorganización etiológica',
    },
    {
      source:'digestivo',id:'PAN-03',title:'La tomografía cambió la guardia',difficulty:'Avanzado',
      age:55,gender:'masculino',complaint:'Dolor persistente al cuarto día de internación.',intake:'Hombre de 55 años · Signos vitales estables',
      interview:[
        ['¿Por qué está internado?',/intern|ingres|motivo|antecedente|diagnostico/,'Me internaron por pancreatitis hace cuatro días.'],
        ['¿Cómo evolucionó el dolor?',/dolor|mejor|evolu|empeor/,'El dolor sigue sin mejorar.'],
      ],
      exam:{general:'Afebril, estable y sin deterioro clínico. No hay evidencia clínica de infección.'},
      studies:[['ct','TC abdominal por falta de mejoría','Necrosis pancreática sin gas.','TC']],
      hypotheses:['Complicación local','Infección sobreañadida','Obstrucción biliar'],
      expected:'Mantener soporte sin profilaxis antibiótica y reevaluar si aparecen signos de infección',
      alternative:'Continuar soporte y vigilancia clínica, investigar infección ante cambios y evitar antibióticos preventivos',
      distractor:'Indicar carbapenémico preventivo por la necrosis en la TC',
      outcome:'Necrosis pancreática sin evidencia actual de infección. La ausencia de gas no descarta infección por sí sola. La evolución clínica guía la reevaluación. La necrosis aislada no justifica profilaxis antibiótica.',
      sections:'§§ 5.1, 7.2–7.4 · Modificaciones 56–57',
    },
    {
      source:'neuro',id:'ACV-01',title:'Dejó de hablar durante el almuerzo',difficulty:'Inicial',
      age:68,gender:'femenino',speaker:'Familia',complaint:'Dificultad persistente para hablar y debilidad derecha.',intake:'Mujer · 68 años',
      interview:[
        ['¿Cuándo la vieron bien por última vez?',onset,'La vimos sin síntomas por última vez hace 65 minutos.'],
        ['¿Se recuperó el habla?',/recuper|habla|persist|continua|mejor|debilidad/,'Sigue sin poder hablar y con debilidad del lado derecho.'],
      ],
      exam:{neurological:'Afasia y debilidad derecha persistentes.'},
      studies:[['glucose','Glucemia capilar','112 mg/dL.'],ct,['angio','Angio-TC','Oclusión proximal de la cerebral media izquierda.','TC']],
      hypotheses:neuroHypotheses,
      expected:'Activar código ACV urgente y valorar reperfusión, incluida evaluación endovascular si se confirma oclusión',
      alternative:'Movilizar ya al equipo de ictus para valorar elegibilidad y opciones endovasculares según imagen vascular',
      distractor:'Esperar a ver un infarto en TC simple antes de activar al equipo',
      outcome:'Sospecha de ACV isquémico. La focalidad persistente y la última vez sin síntomas requieren activación urgente. La TC sin hemorragia no excluye isquemia. Si se documenta oclusión proximal, corresponde valoración endovascular, sin presumir elegibilidad.',
      sections:'§§ 4–5, 7 y 8.1–8.3 · Modificaciones 25, 48 y 50',
    },
    {
      source:'neuro',id:'ACV-02',title:'La sala no deja de girar',difficulty:'Intermedio',
      age:63,gender:'masculino',complaint:'Vértigo continuo de inicio brusco.',intake:'Hombre · 63 años',
      interview:[
        ['¿Cómo empezó?',onset,'De golpe. La sensación de giro no se detiene.'],
        ['¿Cómo ve?',/vista|vision|veo|\bve\b|doble|diplop|ojos/,'Veo doble.'],
        ['¿Puede caminar?',/camin|marcha|equilibr|andar|pasos/,'Me cuesta caminar.'],
      ],
      exam:{neurological:'Disartria y marcada ataxia troncal.'},
      studies:[glucose,ct,['angio','Angio-TC','Oclusión de la arteria basilar.','TC']],
      hypotheses:neuroHypotheses,
      expected:'Activar código ACV y valoración especializada urgente de circulación posterior',
      alternative:'Alertar al equipo de ictus de inmediato para evaluación vertebrobasilar',
      distractor:'Con TC sin hemorragia, orientar a vértigo periférico y dar el alta',
      outcome:'Los signos centrales obligan a considerar un ACV de circulación posterior. Diplopía, disartria y ataxia troncal no se explican por una TC simple sin hemorragia. La oclusión basilar exige valoración especializada urgente.',
      sections:'§§ 4.3–4.4, 5 y 7 · Modificaciones sobre escalas y 25, 48 y 50',
    },
    {
      source:'bleed',id:'ACV-03',title:'Cayó con dolor de cabeza',difficulty:'Avanzado',
      age:73,gender:'femenino',speaker:'Pase clínico',complaint:'Debilidad izquierda y deterioro de conciencia.',intake:'Mujer · 73 años',
      interview:[
        ['¿Qué medicamentos usa?',/medic|tratamiento|toma|pastilla|farmac|remedio|anticoagu|sangre|dosis/,'Usa un anticoagulante oral. La última toma fue reciente. No se especifica el fármaco.','medication'],
        ['¿Cómo cambió su estado?',/conciencia|estado|debilidad|lado|fuerza/,'Empeoró la conciencia y presenta debilidad izquierda.','consciousness'],
      ],
      exam:{general:'TA 186/102 mmHg.',neurological:'Hemiparesia izquierda y deterioro de conciencia.'},
      studies:[glucose,['ct','TC sin contraste','Hemorragia intraparenquimatosa derecha.','TC']],
      hypotheses:['Evento isquémico','Alteración metabólica','Evento hemorrágico'],
      expected:'Estabilizar, activar al equipo urgente y evaluar reversión según anticoagulante y protocolo',
      alternative:'Movilizar al equipo de emergencia, estabilizar e identificar el fármaco para valorar reversión específica',
      distractor:'Iniciar trombólisis por la focalidad sin integrar el informe de TC',
      outcome:'Hemorragia intracerebral. La TC cambia la conducta ante la focalidad. La exposición reciente a anticoagulación requiere identificar el fármaco y evaluar reversión específica con el equipo. No corresponde trombólisis.',
      sections:'§§ 5, 7, 8.1 y 9 · Modificaciones 25, 48 y 50',
    },
  ];
  return cases;
}

export function approvedBank() {
  return approvedScenarios().map(card);
}
