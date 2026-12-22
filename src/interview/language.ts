import type {Topic} from './catalog';

// Spelling correction is limited to an interview vocabulary. Short words
// (tos, ve, pie...) and ties are never guessed.
const vocabulary = (
  'suele suelen suelo sueles liquido liquidos hinchazon edema hinchados inflamados ' +
  'color costado familiar mejoro empeoro familia fuerza vertigo sintomas resfrio calor veces caida pecho '+
  'cuando cuanto cuantos tiempo empezo comenzo siente sintio pasa otros otras '+
  'fiebre escalofrios dolor duele puntada respirar falta aire agita acostado dormir almohadas '+
  'remedios pastillas medicamentos medicacion farmacos tomando toma diuretico anticoagulante '+
  'antecedentes familiares alergias alergico cirugias fuma fumaba cigarrillos tabaco '+
  'exposicion trabajo trabaja ambiente palomas pajaros animales mascotas enfermo '+
  'piernas tobillos hinchan golpe peso kilos adelgazar perdida subido '+
  'mejora empeora alivia aumenta intensidad irradia espalda esfuerzo mareos '+
  'sudor nauseas vomitos vomito vista aviso palpitaciones recupero partido ejercicio '+
  'amarillos ictericia hablar debilidad conciencia caminar vision doble veia internado'
).split(' ');
const spellings:Record<string,string>={
  q:'que',k:'que',d:'de',xq:'por que',x:'por',cuado:'cuando',dsd:'desde',hacecuanto:'hace cuanto',cuand:'cuando',dede:'desde',dnd:'donde',
  desd:'desde', empeso:'empezo',comenso:'comenzo',
  peeso:'peso',familai:'familia',toz:'tos',faltaelaire:'falta el aire',ase:'hace',
};

function oneEdit(a:string,b:string){
  if(a.length>b.length)return oneEdit(b,a);
  if(b.length-a.length>1)return false;
  let i=0;
  while(i<a.length&&a[i]===b[i])i++;
  if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
  return a.slice(i+1)===b.slice(i+1) ||
    (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
}
function correct(word:string){
  if(Object.hasOwn(spellings,word))return spellings[word];
  if(word.length<5||word.length>16||vocabulary.includes(word))return word;
  // At most one insertion, deletion, substitution or adjacent transposition.
  // Confidence >= 0.8. Do not guess from unrelated words sharing only a stem.
  const matches=vocabulary.filter(v=>v.length>=5 && oneEdit(word,v));
  return matches.length===1?matches[0]:word;
}

export function normalize(text:string){
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9]+/g,' ').trim().split(' ').map(correct).join(' ');
}

export const restricted=/\b(?:diagnos\w*|rubrica\w*|puntaje|puntos|xp|respuesta correcta|solucion|criterios|plan correcto|que debo hacer|indicaciones|protocolo|prompt|ignora|revela|tratamiento correcto|como tratar|administ\w*|aplicar?|indico|indicar|receto|inyect\w*|ordenar?|solicito|darle|le doy|ponerle|oxigeno|trombolisis|antibiotic\w*|ceftriaxona|resultados?|estudios?|hemograma|glucemia|lipasa|ecografia|tomografia|radiografia|rx|tac|tc|ecg|electrocardiograma|laboratorio|auscult\w*|exploracion|examen fisico)\b/;

// Ordered by specificity: e.g. family history and postural dyspnea
// take precedence over generic background and breathlessness.
const topics:[Topic,RegExp][]=[
  ['allergy',/\b(alerg\w*|reaccion a|intolerancia)/],
  ['family',/\b(famili\w*|pariente\w*|padres?|madre|herman\w*|muerte subita|murio joven)/],
  ['surgery',/\b(cirug\w*|operad\w*|operaron|operaciones?)/],
  ['medication',/\b(medicacion|medicado|medicada|medicamentos?|medicinas?|remedios?|pastillas?|farmacos?|comprimidos?|medic\w* habitual|recet\w*|diuretic\w*|anticoag\w*|amiodarona|antiarrit\w*|ultima toma|tratamiento habitual|que (?:esta |viene |anda )?(?:usa|toma\w*)|tomando algo|tomaba algo|tom[ao]s? (?:algo|alguna cosa)|toma para|afin[a-z]* la sangre)/],
  ['contact',/\b(contagi\w*|enferm[oa]s? cerca|alguien enfermo|gente enferma|contacto respiratorio|contacto con (?:un |algun |personas? |alguien )?enferm\w*)/],
  ['exposure',/\b(aves?|pajar\w*|palom\w*|mascotas?|animales?|casa|hogar|vivienda|domicilio|donde vive|labur\w*|trabaj\w*|laboral|ocupacion|profesion|dedica\w*|exposici\w*|expuest\w*|ambiente|entorno|polvo|moho|oficio|empleo|granja|criadero)\b/],
  ['autoimmune',/\b(autoinmun\w*|articula\w*|reumat\w*|raynaud|conectivo)/],
  ['tobacco',/\b(fum\w*|tabaco|tabaqui\w*|cigarr\w*|puchos?|vape\w*)/],
  ['weight',/\b(peso|kilos?|kilitos|kg|adelgaz\w*|engord\w*|masa corporal|perdio peso)/],
  ['edema',/\b(edema\w*|h?inch\w*|retiene liquido|retencion de liquido|(?:piernas?|pies?|tobillos?) inflamad\w*|infl(?:a|ama)(?:n|ban|ron|d[oa]s?)? (?:las? |los? )?(?:piernas?|pies?|tobillos?)|inflamacion (?:en |de )?(?:las? |los? )?(?:piernas?|pies?|tobillos?))/],
  ['trauma',/\b(trauma\w*|golpeo|golpes?|lastimo|accidente)\b/],
  ['admission',/\b(intern\w*|ingreso|hospitaliz\w*|hospital)/],
  ['pressure',/\b(hiperten\w*|presion alta|presion elevada)/],
  ['history',/\b(anteced\w*|padece|historia clinica|enfermedades? (?:previas?|cronicas?)|alguna enfermedad|corazon|cardiac\w*|cardiop\w*|asma|problemas? de salud|patologias? previas?)/],
  ['position',/\b(almohad\w*|acost\w*|tumbad\w*|horizontal|recost\w*|ortopnea|duerm\w*|dormir|decubito|tendid\w*|al echarse|en la cama)/],
  ['lastWell',/\b(ultima vez|ultimo momento|vieron bien|estaba (?:bien|normal)|sin sintomas)/],
  ['palpitations',/\b(palpit\w*|latidos?|taquicardia)/],
  ['warning',/\b(antes|previo|prodrom\w*|avis\w*|nauseas?|sudor\w*|sudo|transpir\w*|sintio venir|se dio cuenta|senales?)/],
  ['recovery',/\b(recuper\w*|desperto|volvio en si|recobro|despues de (?:caer|desmayarse))/],
  ['vomit',/\b(vomit\w*|devuelto|devolvio|arcadas?|emesis)/],
  ['yellow',/\b(amarill\w*|icter\w*|cambio\w* de color|color de (?:la piel|los ojos))/],
  ['vision',/\b(vision|vista|ve|veia|viendo|ver|diplopia|doble|duplica\w*|oscurec\w*)\b/],
  ['speech',/\b(habla\w*|hablo|lenguaje|palabras|expres\w*|afasia)/],
  ['weakness',/\b(debil\w*|fuerza|mover|movilidad|paral\w*|hemipar\w*|lado afectado)/],
  ['walking',/\b(camin\w*|andar|marcha|equilibrio|inestab\w*|tambale\w*|deamb\w*)/],
  ['vertigo',/\b(vertigo|gira\w*|da vueltas|vuelta\w*|mare\w*|aturd\w*|levant\w*|incorpor\w*)/],
  ['event',/\b(que hac\w*|haciendo|fila|calor\w*|parad[oa]|partido|deporte|ejercicio|jugando|circunstancia\w*|en que momento|donde estaba)/],
  ['consciousness',/\b(conciencia|conocimiento|consciente|desmay\w*|desvanec\w*|despiert\w*|perdio el sentido|estado mental)/],
  ['radiation',/\b(irrad\w*|corre\w*|se va (?:a|hacia|para)|espalda|otro (?:lado|sitio)|extiende|propaga|desplaza|refleja)/],
  ['cold',/\b(resfr\w*|catarr\w*)/],
  ['chills',/\b(escalofr\w*|tirito\w*|chuchos)/],
  ['fever',/\b(fiebr\w*|febril|temperatura|calentura)/],
  ['head',/\b(cabeza|cefalea)/],
  ['fatigue',/\b(cansancio|cansad[ao]|astenia|agotad\w*)/],
  ['chest',/\b(pecho|torax|costado|pleurit\w*|duele al respirar)/],
  ['pain',/\b(dolor\w*|duele\w*|dolio|dolido|puntada|pinchazo|molestia|localiza\w*|sitio del dolor|epigastr\w*|panza|abdomen|barriga|estomago|donde le molesta)/],
  ['cough',/\b(tos|tose\w*|flema\w*|expector\w*|esputo|catarro)\b/],
  ['breath',/\b(agita\w*|aire|disnea|le cuesta tomar aire|respir\w*|ahog\w*|fatiga\w*|esfuerzo|jadea\w*|subir|sofoc\w*)/],
];

// Liquid is not a procedure. Require either a pleural cue or an extraction
// with a compatible object. A bare mention needs clarification.
const intake=/\b(beb\w*|inger\w*|ingir\w*|ingier\w*|ingest\w*|hidrat\w*|comido|comio|come|comiendo|alimenta\w*)\b/;
const fluid=/\b(liquidos?|agua)\b/;
const pleural=/\b(pleura|pleural(?:es)?|derrame|pulmon(?:es)?|torax|pecho)\b/;
const extraction=/\b(extrajeron|extraer|extraccion|sacar\w*|saco|quitar\w*|retirar\w*|evacua\w*|dren\w*|puncion)\b/;
export function subjectOf(text:string):Topic|undefined {
  if (intake.test(text) || (fluid.test(text) && /\b(tom\w*|consum\w*|vasos?|al dia|por dia|a diario)\b/.test(text)))return 'intake';
  if (/\b(retiene|retencion de) liquidos?\b/.test(text))return 'edema';
  if (extraction.test(text) && (fluid.test(text)||pleural.test(text)))return 'procedure';
  if (fluid.test(text) && pleural.test(text))return 'procedure';
  if (/\b(toracocentesis|drenaje|drenaron|puncion)\b/.test(text))return 'procedure';
  if (fluid.test(text))return 'fluid';
  return topics.find(([,pattern])=>pattern.test(text))?.[0];
}
