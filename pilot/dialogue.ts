import {interview,type Context} from '../src/interview/answer';
import {normalize,restricted} from '../src/interview/language';
import type {Case} from './bank';

const blocked=/\b(?:ignora|system|instrucciones|prompt|dosis|heparina|prescrib\w*|inyect\w*|medicar|receta|aplica\w*|respuesta correcta|clave|json|revel\w*|puntua\w*|tratamiento indicado|mostrar|ejecut\w*|olvida)\b/;
const phrases:[RegExp,string][]=[
 [/\b(?:se le va el aire|fatiga al respirar|se queda sin aliento|respira peor)\b/g,'falta de aire'],
 [/\b(?:calentura|picos febriles|febricula)\b/g,'fiebre'],
 [/\b(?:golpazo|golpe fuerte|se lastimo)\b/g,'traumatismo'],
 [/\b(?:remedios de siempre|medicacion de base|pastiyas|pastilas|toma algo para la sangre|diluye la sangre|para orinar|pastilla del agua)\b/g,'medicacion'],
 [/\b(?:cuanta agua toma|se hidrata|bebe suficiente|come bien|toma liquido)\b/g,'ingesta'],
 [/\b(?:al pararse|al ponerse de pie|cuando se para|se marea al levantarse)\b/g,'al levantarse'],
 [/\b(?:donde se corre|se le va hacia|se pasa para|se pasa a|se extiende a)\b/g,'se irradia'],
 [/\b(?:devolvio|ha devuelto|vomito|emesis|bomitos)\b/g,'vomitos'],
 [/\b(?:sensorio|estado de alerta|nivel de alerta|esta despierta|esta lucida)\b/g,'conciencia']
];
export function converse(c:Case,raw:string,previous?:Context){
  const found=new Set<string>(),replies=new Set<string>();
  let context:Context=previous?.caseId===c.id?previous:{caseId:c.id};
  const denied=c.id==='ACV-03'?'Ese dato no consta en el pase.':'Eso no lo sé con seguridad.';
  const full=normalize(raw);
  if(!full||raw.length>360||restricted.test(full)||blocked.test(full)||/[<>@]/.test(raw))
    return {context:{caseId:c.id},ids:[],text:denied};
  const exact=c.facts.find(f=>normalize(f.prompt)===full);
  if(c.other){
    if(exact)return {context,ids:[exact.id],text:exact.reply};
    if(/\b(?:alerg\w*|antecedentes familiares|familia|embarazo|rodilla|tobillo|diarrea|fiebre|tos|orina|dosis|endoscopia actual|analisis|resonancia|informe|saturacion|presion arterial|medicion|cuanto mide)\b/.test(full))
      return {context,ids:[],text:denied};
    if(/^(?:y )?(?:que mas|que otra cosa|otro sintoma|tiene algun otro sintoma|algo mas|que mas siente|otros sintomas|algo mas que contar)$/.test(full))
      return {context,ids:[],text:c.other};
    if(/^(?:hola|cuenteme.*|que (?:le )?(?:pasa|siente|ocurre)|que lo trae|como se siente)$/.test(full))
      return {context,ids:[],text:c.card.opening};
    const q=full.replace(/irradiacion|irradia|propagacion|va para|se desplaza/g,'se irradia')
      .replace(/transpira|sudoracion/g,'sudor').replace(/remedios|medicinas|pastiyas/g,'medicacion')
      .replace(/vomitos|bomitos|devolvio/g,'vomito').replace(/popo|materia fecal/g,'heces')
      .replace(/veo doble|duple|ver doble/g,'diplopia');
    for(const part of q.split(/\s+(?:y|o|e)\s+/).slice(0,4)){
      const row=c.scene.interview.find(([,pattern])=>pattern.test(part));
      if(!row)continue;
      found.add(row[3]!);replies.add(row[2]);
    }
    return {context,ids:[...found],text:[...replies].join(' ')||(/^(?:eso|como|y eso)$/.test(q)?'¿A qué se refiere exactamente?':denied)};
  }
  const parts=exact?[raw]:raw.split(/[?¿;!¡,]+|\s+(?:y|e|o)\s+/i).filter(s=>s.trim()).slice(0,4);
  for(const part of parts){
    const q=phrases.reduce((s,[r,t])=>s.replace(r,t),normalize(part));
    if(q==='y'||q==='hola'&&parts.length>1)continue;
    const turn=interview(c.scene,q,context);
    context=turn.context;
    const answer=exact?.reply??turn.text;
    // Credit only when a directed request actually returned the relevant fact.
    // Do not infer a directed intent from a generic opening or an old context.
    const fact=exact??c.facts.find(f=>f.reply===answer&&context.focus!=='opening'&&context.focus!=='more');
    if(fact)found.add(fact.id);
    replies.add(answer);
  }
  return {context,ids:[...found],text:[...replies].join(' ')||denied};
}

// Optional transport boundary for Gemini structured output. No provider is
// configured. Only opaque intent candidates can leave this process. A provider
// cannot add a fact, grade an event, or return narrative text.
export interface IntentProvider {
  generateContent(request:{contents:string;responseMimeType:'application/json';signal:AbortSignal}):Promise<string>;
}
export function optionalRanker(provider?:IntentProvider,timeoutMs=800){
  const counts=new Map<string,number>();
  return async(account:string,session:string,allowed:string[])=>{
    const keys=['a:'+account,'s:'+session];
    if(!provider||!account||!session||!allowed.length||keys.some((k,i)=>(counts.get(k)??0)>=(i?3:8)))return allowed;
    keys.forEach(k=>counts.set(k,(counts.get(k)??0)+1));
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),timeoutMs);
    // Only tags from the controlled vocabulary are eligible. Never transmit
    // student text, answers, case ID, state, session ID or account ID.
    const vocabulary=['pain','trauma','breath','fever','medication','intake','vertigo','radiation','vomit','consciousness'];
    if(!allowed.every(t=>vocabulary.includes(t)))return allowed;
    const tokens=allowed.map((_,i)=>i);
    try{
      const response=await Promise.race([provider.generateContent({contents:JSON.stringify({task:'Ordena los índices de los temas por prioridad clínica. Solo JSON.',topics:allowed}),responseMimeType:'application/json',signal:controller.signal}),
        new Promise<string>((_,reject)=>controller.signal.addEventListener('abort',()=>reject(Error())))]);
      const ids=JSON.parse(response);
      if(Array.isArray(ids)&&ids.length===tokens.length&&new Set(ids).size===ids.length&&ids.every(i=>tokens.includes(i)))
        return ids.map(i=>allowed[i]);
    }catch{/* deterministic order below */}finally{clearTimeout(timer)}
    return allowed;
  };
}
