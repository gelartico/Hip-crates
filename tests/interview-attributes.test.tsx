import test from 'node:test';
import assert from 'node:assert/strict';
import {respiratoryBank} from '../src/data/drafts/respiratory';
import {approvedBank} from '../src/data/drafts/approved';
import {interview,type Context} from '../src/interview/answer';
import {normalize} from '../src/interview/language';

const scenes=[...respiratoryBank(),...approvedBank()].map(e=>e.scene);
const ask=(caseId:string,q:string,previous?:Context)=>
  interview(scenes.find(s=>s.caseId===caseId)??{caseId},q,previous);
const unknown=/no lo sé con seguridad|no lo sabemos|no consta/i;

test('EPI-03 · una negación no adquiere la cronología de otro síntoma',()=>{
  const prior=ask('EPI-03','¿Qué medicación toma?').context;
  for(const question of [
    '¿Desde cuándo se le hinchan los tobillos?', 'hace cuanto empezo el edema',
    '¿Qué tan intensa es la hinchazón?', '¿Cómo evolucionó la hinchazón de piernas?',
    '¿Desde cuándo tiene los pies hinchados?', '¿Cuándo notó los tobillos inflamados?',
    '¿Desde cuándo se le inflaman los tobillos?', '¿Se le inflan las piernas?',
    '¿Desde cuándo están inflamados los tobillos?', '¿Ha empeorado el edema?', '¿Cuándo se le inchan las piernas?'
  ]){
    const reply=ask('EPI-03',question,prior);
    assert.equal(reply.text,'No tengo hinchazón.',question);
    for(const q of ['¿Y desde cuándo?', '¿Qué intensidad tiene?', '¿Cómo evolucionó?'])
      assert.equal(ask('EPI-03',q,reply.context).text,reply.text,q);
    assert.match(ask('EPI-03','¿Y desde cuándo le falta el aire?',reply.context).text,/semanas/);
  }
});
test('PLE-03 · ingesta, líquido sin especificar y procedimiento',()=>{
  const prior=ask('PLE-03','¿Qué pasó tras la evacuación?').context;
  for(const q of [
    '¿Suele beber líquido durante el día?', '¿Cuánto líquido toma?', '¿Toma suficiente agua?',
    '¿Desde cuándo bebe menos líquidos?', '¿Que liquidos suele tomar en casa?',
    '¿Cómo ha cambiado su ingesta de líquidos?', '¿Ha tomado mucho líquido últimamente?',
    '¿Qué cantidad de líquido ingiere?', '¿Cuánto líquido al día?', '¿Cuántos vasos de agua bebe?', '¿Cuándo le extrajeron sangre?', '¿Evacúa todos los días?'
  ]){
    const reply=ask('PLE-03',q,prior);
    assert.match(reply.text,unknown,q);
    assert.match(ask('PLE-03','¿Y desde cuándo?',reply.context).text,unknown,q);
  }
  assert.match(ask('PLE-03','¿Y el líquido?').text,/¿/);
  for(const q of ['¿Cuándo le extrajeron el líquido?', '¿Le drenaron el derrame?',
    '¿Le sacaron agua del pulmón?', '¿Qué pasó después de la punción pleural?', '¿Cuándo le drenaron?', '¿Volvió el líquido en la pleura?'])
    assert.match(ask('PLE-03',q).text,/me sacaron líquido.*falta de aire/,q);
  assert.equal(normalize('suele beber'),'suele beber');
  assert.match(ask('SIN-02','¿Suele beber líquido durante el día?').text,/ingerido poco/);
});

// Each pair contrasts a documented attribute with a different symptom or
// attribute. Missing facts must stay unknown, even in a short follow-up.
const checks:Record<string,[string,RegExp,string,string]>={
  caso_resp_001:['¿Qué intensidad tiene el dolor de pecho?',/7 sobre 10/,'¿Le duele la cabeza?','¿Qué intensidad tiene?'],
  'PLE-01':['¿Desde cuándo tuvo fiebre?',/No tuve fiebre/,'¿Cómo duerme?','¿Y desde cuándo?'],
  'PLE-02':['¿Cómo evolucionó el dolor?',/duele más.*derecho/,'¿Dónde le duele?','¿Desde cuándo?'],
  'PLE-03':['¿Cuánto tiempo tardó en perder peso?',/dos meses/,'¿Fuma?','¿Cómo evolucionó?'],
  'EPI-01':['¿Cuándo empezó la tos?',/año|doce meses/,'¿Tiene tos?','¿Qué intensidad tiene?'],
  'EPI-02':['¿Cómo evolucionó la tos?',/va y viene/,'¿Qué hay en su casa?','¿Desde cuándo?'],
  'EPI-03':['¿Desde cuándo usa medicación?',/nueve meses/,'¿Tose?','¿Cómo evolucionó?'],
  'SIN-01':['¿Desde cuándo tiene palpitaciones?',/No tuve.*palpitaciones/,'¿Qué sintió antes?','¿Qué intensidad tuvo?'],
  'SIN-02':['¿Cuándo le ajustaron el diurético?',/hace poco/i,'¿Cómo ha sido su ingesta?','¿Desde cuándo?'],
  'SIN-03':['¿Cómo empezó el desmayo?',/golpe/,'¿Tiene antecedentes familiares?','¿Cómo evolucionó?'],
  'PAN-01':['¿Cómo evolucionó el dolor?',/no se me pasa/,'¿Tuvo vómitos?','¿Cómo evolucionaron?'],
  'PAN-02':['¿Qué temperatura tuvo?',/39/,'¿Tiene los ojos amarillos?','¿Desde cuándo?'],
  'PAN-03':['¿Cómo ha evolucionado el dolor?',/sin mejorar/,'¿Tiene dolor?','¿Qué tan intenso es?'],
  'ACV-01':['¿Cómo sigue el habla?',/sin poder hablar/,'¿Perdió fuerza?','¿Con qué intensidad?'],
  'ACV-02':['¿Cómo evolucionó el vértigo?',/no se detiene/,'¿Ve doble?','¿Cómo evolucionó?'],
  'ACV-03':['¿Cómo evolucionó la conciencia?',/Empeoró/,'¿Qué medicamentos usa?','¿Desde cuándo los toma?'],
};
assert.equal(Object.keys(checks).length,scenes.length+1);
for(const [id,[question,expected,other,follow]] of Object.entries(checks)){
  test(id+' · atributos explícitos y repreguntas',()=>{
    assert.match(ask(id,question).text,expected,question);
    const topic=ask(id,other);
    assert.doesNotMatch(topic.text,unknown,other);
    assert.match(ask(id,follow,topic.context).text,unknown,follow);
    for(const q of ['¿Desde cuándo tiene picazón?', '¿Qué intensidad tiene la picazón?', '¿Cómo evolucionó la picazón?'])
      assert.match(ask(id,q,topic.context).text,unknown,q);
  });
}
