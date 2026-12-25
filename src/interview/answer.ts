import {catalog,type Topic} from './catalog';
import {attributeOf,type Attribute} from './attributes';
import {normalize,restricted,subjectOf} from './language';

type Source={caseId:string; speaker?:string; interview?:readonly [string,RegExp,string,string?][]};
export type Context={caseId:string;focus?:Topic;exposureAsked?:boolean};
const more=/\b(que mas|algo mas|algun otro|otr[oa]s? (?:sintomas?|problemas?|malestar\w*|molestias?)|sintomas? asociados?|otra (?:cosa|molestia)|algo adicional|que otra cosa|algo aparte|ademas de|que (?:mas )?sintio)\b/;
const opening=/\b(hola|que (?:le |te )?(?:pasa|sucede|ocurre|trae|preocupa|molesta|siente|sentis|tiene)|como (?:se |te )?(?:encuentra|siente|sentis|esta)|cuente\w*|contame|que sintomas|motivo de consulta|por que (?:vino|consulta|viene))\b/;
const when=/\b(cuando|hace cuanto|cuanto (?:tiempo|lleva|hace)|desde que|desde hace|cuantos? (?:dias|meses|anos)|duracion|que hora|en que momento|empez\w*|comenz\w*|inicio|arranco|aparecio|brusco|repentino)\b/;
const progression=/\b(evolu\w*|como (?:sigue|siguio|ha seguido|cambio|va|fue cambiando)|mejoro|empeoro|va a mas|va y viene|sigue igual|constante|continuo|persist\w*|frecuencia)\b/;
const worse=/\b(empeora\w*|agrava\w*|desencadena\w*|aumenta\w*|intensifica\w*|provoca\w*|peor|con que le pasa|que lo hace peor)\b/;
const relief=/\b(alivia\w*|calm[ae]\w*|mejora\w*|mejor|disminuye|cede|lo quita)\b/;
const intensity=/\b(cuanto (?:le )?duele|intens\w*|escala|al 10|al diez|que tan fuerte|que tanto)\b/;
const quality=/\b(como es|como (?:lo |la )?describ\w*|tipo de|como se siente ese|caracteristic\w*|punzante|que clase)\b/;
const clarification=/^(y |pero )?(eso|que|como|por que|entonces|y|donde|despues|que paso|que cosa|como asi|a que se refiere)$/;
const painTopics:Topic[]=['pain','chest','quality','radiation','intensity'];

// Only a short follow-up or a question about the whole episode may omit
// its subject. An unfamiliar symptom must not inherit the last known one.
const followUpWords=new Set((
  'y a con de al del en desde por para se su el la le les los las lo eso esto este ese esa usted me un una o '+
  'que como cuando cuanto cuantos hace dias horas meses anos tiempo momento vez primera dura duro duracion '+
  'empezo comenzo inicio aparecio arranco tiene tuvo siente esta asi fue paso pasa lleva ahora ha han sido '+
  'tan tanto intensidad intenso intensa fuerte escala 1 10 uno diez peor sigue siguio cuadro sintomas sintoma '+
  'problema malestar golpe repente subitamente va mas igual hoy muy mucho brusco repentino forma gradual '+
  'podria decirme decir favor aun ya hay cambio cambiado cede quita'
).split(' '));
function implicitQuestion(q:string){
  return q.split(' ').every(word=>followUpWords.has(word) ||
    /^(evolu|mejor|empeor|alivi|agrav|calm|aument|desencaden|intensific|not)\w*$/.test(word));
}

function attribute(q:string):Attribute|undefined {
  if(intensity.test(q))return 'intensity';
  if(progression.test(q)||/\b(ha cambiado|ha variado|ha progresado|sigue con|ha mejorado|ha empeorado|mejoraron|empeoraron)\b/.test(q))return 'course';
  if(worse.test(q))return 'worse';
  if(relief.test(q))return 'relief';
  if(when.test(q)||/\b(de golpe|de repente|subitamente|cuanto dura)\b/.test(q))return 'onset';
}

function subjectFor(id:string,q:string):Topic|undefined {
  const explicit=subjectOf(q);
  if(explicit==='fluid')return explicit;
  if(explicit==='intake'||explicit==='procedure')return explicit;
  if((id==='ACV-02'||id==='SIN-02') && /gira|vueltas|mueve el entorno/.test(q))return 'vertigo';
  if(id==='SIN-02' && /comida/.test(q))return 'intake';
  if(id==='SIN-01' && explicit==='position')return 'recovery';
  if(id==='SIN-02' && /de pie|pararse|parada/.test(q))return 'vertigo';
  if(id==='SIN-01' && /de pie|se encontraba|que estaba haciendo/.test(q))return 'event';
  if(id==='SIN-03' && /esfuerzo|partido/.test(q) && explicit!=='warning')return 'event';
  if(id==='ACV-01' && /ultima vez|vieron|estaba bien|normal/.test(q) && (!explicit||explicit==='lastWell'))return 'lastWell';
  if(id.startsWith('ACV') && /que lado|cual lado|brazo|pierna/.test(q) && (!explicit||explicit==='weakness'))return 'weakness';
  if(id==='PAN-02' && /ojos|color de la piel/.test(q))return 'yellow';
  if(id==='PLE-03' && /tras la evacuacion|despues de la evacuacion/.test(q))return 'procedure';
  if(id==='SIN-01' && /dolor de pecho|palpitaciones/.test(q))return 'chest';
  if(id==='EPI-01' && /al (?:caminar|subir)|haciendo ejercicio/.test(q) && explicit==='walking')return 'breath';
  if(explicit==='trauma' && /de golpe/.test(q))return undefined;
  return explicit;
}

function intent(id:string,q:string,prior?:Topic):{key?:Topic;focus?:Topic}{
  const choose=(key?:Topic,focus=key)=>({key,focus});
  if(/\b(alcohol|cerveza|drogas|diabetes|sanguineo|sangre tiene|mascota favorita|diarrea|orina|convulsiones|embarazo|garganta|oido|muelas?|rodillas?|cadera|rinon|alimentos favoritos|viajes?|vacuna\w*)\b/.test(q))
    return choose('unknown');
  if(/\b(otras? molestias?|otros? sintomas?|algun otro sintoma)\b/.test(q))return choose('more');

  const explicit=subjectFor(id,q);
  if(explicit==='fluid')return choose('fluid');
  if(id==='ACV-03' && explicit!=='intake' && /ultima toma|ultima dosis|cuando (?:la |lo )?tomo/.test(q))
    return choose('medicationTime','medication');
  if(id==='caso_resp_001' && (explicit==='chest'||explicit==='pain') && !intensity.test(q) && /duele|dolor/.test(q) && /al toser|cuando tos|al respirar|cuando respir/.test(q))
    return choose('worse','pain');
  const subject=explicit??(/esta asi|se siente asi|le pasa esto|este cuadro/.test(q)?'opening':prior);
  const attr=attribute(q);
  if(attr){
    if(!explicit && !implicitQuestion(q))return choose('unknown');
    if(subject && subject!=='opening' && subject!=='more'){
      return choose(attributeOf(id,subject,attr)??'unknown',subject);
    }
    // Only the pain topic can return the pain score.
    if(attr==='intensity')return choose('unknown');
    return choose(attr,'opening');
  }

  const pain=subject && painTopics.includes(subject);
  if(quality.test(q) && pain)return choose(catalog[id].quality?'quality':'pain','pain');
  if(explicit)return choose(explicit);
  if(more.test(q))return choose('more');
  if(opening.test(q))return choose('opening');
  if(quality.test(q) && prior)return choose(prior);
  if(/donde|que parte|que zona|en que lado/.test(q) && pain)return choose('pain');
  return {};
}

// Deliberately text-only. No access to orders, vitals, scoring or persistence.
export function interview(source:Source,input:string,previous?:Context){
  const {caseId:id,speaker,interview:rows=[]}=source;
  const facts=Object.hasOwn(catalog,id)?catalog[id]:undefined;
  const context:Context=previous?.caseId===id?{...previous}:{caseId:id};
  const handover=speaker==='Pase clínico';
  const family=speaker==='Familia';
  const unknown=handover?'Ese dato no consta en el pase.':family?'Eso no lo sabemos con certeza.':'Eso no lo sé con seguridad.';
  const clarify=handover?'¿A qué dato del pase se refiere?':family?'¿Qué quiere saber de ella?':'¿A qué se refiere exactamente?';
  const answer=(text:string)=>({text,context});
  if(!facts || input.length>500)return answer(clarify);
  const full=normalize(input);
  if(restricted.test(full))return answer(unknown);
  // Keep an unknown fever distinct from the documented dry cough.
  if(id==='EPI-03' && /\b(fiebre|temperatura|calentura)\b/.test(full) &&
    /\b(flemas?|expector\w*|esputo|mucosidad|tos)\b/.test(full) && !attribute(full)){
    context.focus='cough';
    return answer('De la fiebre no estoy seguro. '+facts.cough);
  }
  const parts=input.split(/[?¿!¡;,.\n]+|\s+(?:y|e)\s+/i).map(normalize).filter(Boolean);
  const replies=new Set<string>();
  // Suggested questions keep their authored answer even if they contain "y".
  const authored=rows.map(([question])=>normalize(question));
  const exact=(q:string)=>authored.indexOf(q);
  const questions=exact(full)>=0?[full]:parts;
  let first:Topic|undefined;
  for(const q of questions.slice(0,4)){
    if(q==='y')continue;
    const index=exact(q);
    const {key,focus}=intent(id,q,context.focus);
    if(first==='onset' && context.focus==='opening' && key==='more' && facts.onsetAndMore){
      context.focus='more';
      return answer(facts.onsetAndMore);
    }
    first??=key;
    let value=key && facts[key];
    if(index>=0)value=index;
    if(key==='fluid'){
      context.focus='fluid';
      replies.add(clarify);
      continue;
    }
    if(key==='exposure' && value!==undefined)context.exposureAsked=true;
    if(id==='EPI-02' && context.exposureAsked){
      if(key==='worse')value='Empeoro después de limpiar el palomar.';
      if(key==='relief')value='Me siento mejor si paso varios días fuera.';
    }
    if(!key && (clarification.test(q)||quality.test(q))){replies.add(clarify);continue}
    if(q==='por favor'||(questions.length>1 && q==='hola'))continue;
    // The admission label in PAN-03 is reserved for review in student play.
    const text=typeof value==='string' && value.startsWith('@')?
      rows.find(row=>row[3]===String(value).slice(1))?.[2]:typeof value==='number'?rows[value]?.[2]:value;
    if(text){
      context.focus=focus;
      replies.add(id==='PAN-03' && value===0?facts.opening:text);
    }else if(questions.length===1 || key){
      context.focus=focus??'unknown';
      replies.add(unknown);
    }
    if(replies.size===2)break;
  }
  return answer([...replies].join(' ')||clarify);
}
