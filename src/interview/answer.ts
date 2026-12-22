import {catalog,type Topic} from './catalog';
import {normalize,restricted,subjectOf} from './language';

type Source={caseId:string; speaker?:string; interview?:readonly [string,RegExp,string][]};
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

function intent(id:string,q:string,prior?:Topic):{key?:Topic;focus?:Topic}{
  const explicit=subjectOf(q);
  const subject=explicit??(/esta asi|se siente asi|le pasa esto|este cuadro/.test(q)?'opening':prior);
  const choose=(key?:Topic,focus=key)=>({key,focus});
  const pain=subject&&painTopics.includes(subject);
  if(/\b(alcohol|cerveza|vino alcohol|drogas|diabetes|sanguineo|sangre tiene|mascota favorita|diarrea|orina|convulsiones|embarazo)\b/.test(q))return {};
  if(/\b(garganta|oido|muelas?|rodillas?|cadera|rinon|alimentos favoritos|viajes?|vacuna\w*)\b/.test(q))return {};
  if(/\b(otra[s]? molestias?|otros? sintomas?|algun otro sintoma)\b/.test(q))return choose('more');
  if((id==='ACV-02'||id==='SIN-02') && /gira|vueltas|mueve el entorno/.test(q))return choose('vertigo');
  if(id==='SIN-02' && /comida|liquido|toma agua/.test(q))return choose('intake');
  if(explicit==='family'||explicit==='allergy'||explicit==='exposure'||explicit==='contact')return choose(explicit);
  if(id==='caso_resp_001' && /(?:cuando|tiempo).*resfr/.test(q))return choose('cold');
  if(id==='PLE-01' && /dolor|duele/.test(q) && /respir|inspir/.test(q))return choose('chest');
  if(id==='EPI-01' && /al (?:caminar|subir)|haciendo ejercicio/.test(q))return choose('breath');
  if(explicit==='position' && id==='SIN-01')return choose('recovery');
  if(explicit==='position' && /^(PLE-01|PLE-03|EPI-03)$/.test(id))return choose('position');
  if(id==='SIN-02' && /de pie|pararse|parada|al ponerse de pie/.test(q))return choose('vertigo');
  if(id==='SIN-01' && /de pie|se encontraba|que estaba haciendo/.test(q))return choose('event');
  if(id==='SIN-03' && /esfuerzo|partido/.test(q) && explicit!=='warning')return choose('event');
  if(id==='ACV-01' && /ultima vez|ultima hora|vieron|estaba bien|normal/.test(q))return choose('lastWell');
  if(id==='ACV-03' && /ultima toma|ultima dosis|cuando (?:la |lo )?tomo/.test(q))return choose('medicationTime','medication');
  if(id.startsWith('ACV') && /que lado|cual lado|brazo|pierna/.test(q))return choose('weakness');

  if(id==='PAN-02' && /ojos|color de la piel/.test(q))return choose('yellow');
  if(id==='PLE-02' && /respir|aire/.test(q) && !pain)return choose('breath');
  if(id==='PLE-03' && /liquido|evacuacion/.test(q))return choose('procedure');
  if(id==='SIN-01' && /dolor de pecho|palpitaciones/.test(q))return choose('chest');
  if(id==='SIN-01' && /antes de|previo/.test(q))return choose('warning');
  if(/\b(de golpe|de repente|subitamente)\b/.test(q))return choose('onset');
  if(id==='caso_resp_001' && /duele|dolor/.test(q) && /al toser|cuando tos|al respirar|cuando respir/.test(q))return choose('worse','pain');
  if(when.test(q) && !worse.test(q) && !relief.test(q)){
    if(explicit && !Object.hasOwn(catalog[id],explicit))return {};
    if(id==='ACV-03' && subject==='medication' && /desde/.test(q))return {};
    if(subject==='medication')return choose('medicationTime',subject);
    if(subject==='weight')return choose('weightTime',subject);
    if(explicit==='event'||explicit==='admission'||explicit==='cold')return choose(explicit);
    if(subject && ['tobacco','allergy','family','history','exposure','procedure','surgery'].includes(subject))
      return choose(subject==='procedure'?subject:undefined);
    return choose('onset',subject||'onset');
  }
  if(intensity.test(q))return choose(pain||!subject||subject==='opening'?'intensity':undefined,subject);
  if(worse.test(q)||relief.test(q)){
    if(explicit && !Object.hasOwn(catalog[id],explicit))return {};
    if(subject==='medication'||subject==='weight')return {};
    if(id==='caso_resp_001' && subject==='breath' && worse.test(q))return choose('breath');
    return choose(worse.test(q)?'worse':'relief',subject);
  }
  if(quality.test(q) && pain)return choose(catalog[id].quality?'quality':'pain','pain');
  if(progression.test(q) && pain && catalog[id].course)return choose('course','pain');
  if(explicit)return choose(explicit);
  if(more.test(q))return choose('more');
  if(progression.test(q))return choose('course',subject);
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
    if(first==='onset' && key==='more' && facts.onsetAndMore){
      context.focus='more';
      return answer(facts.onsetAndMore);
    }
    first??=key;
    let value=key && facts[key];
    if(index>=0)value=index;
    if(key==='exposure')context.exposureAsked=true;
    if(id==='EPI-02' && context.exposureAsked){
      if(key==='worse')value='Empeoro después de limpiar el palomar.';
      if(key==='relief')value='Me siento mejor si paso varios días fuera.';
    }
    if(!key && (clarification.test(q)||quality.test(q))){replies.add(clarify);continue}
    if(q==='por favor'||(questions.length>1 && q==='hola'))continue;
    // The admission label in PAN-03 is reserved for review in student play.
    const text=typeof value==='number'?rows[value]?.[2]:value;
    if(text){
      context.focus=focus;
      replies.add(id==='PAN-03' && value===0?facts.opening:text);
    }else if(questions.length===1 || key)replies.add(unknown);
    if(replies.size===2)break;
  }
  return answer([...replies].join(' ')||clarify);
}
