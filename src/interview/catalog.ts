// Only the admission complaint, history and approved interview are eligible.
// Integers refer to that scene's own interview rows (zero-based). Never pass
// examination findings, study reports, criteria or the debrief to the engine.
export type Topic =
  | 'opening'|'more'|'onset'|'course'|'pain'|'quality'|'intensity'|'radiation'|'worse'|'relief'
  | 'breath'|'position'|'cough'|'fever'|'head'|'fatigue'|'history'|'allergy'|'medication'
  | 'family'|'surgery'|'tobacco'|'weight'|'edema'|'trauma'|'procedure'|'exposure'|'contact'
  | 'autoimmune'|'event'|'warning'|'recovery'|'palpitations'|'intake'|'vertigo'|'vision'
  | 'vomit'|'yellow'|'admission'|'speech'|'weakness'|'walking'|'consciousness'
  | 'unknown'|'fluid'|'medicationTime'|'weightTime'|'cold'|'pressure'|'chest'|'lastWell'|'chills';

export type Facts = {opening:string;more:string;onsetAndMore?:string} & Partial<Record<Topic, string|number>>;

export const catalog:Record<string,Facts>={
  // cases.ts, caso_resp_001, history/currentSymptoms and original local replies.
  caso_resp_001:{
    opening:'Me falta el aire... tengo fiebre y tos. Me da una puntada en el costado derecho al respirar hondo o toser.',
    more:'También tengo escalofríos, me duele toda la cabeza y estoy muy cansada.',
    onset:'Empecé hace 48 horas, de golpe, con escalofríos. El termómetro llegó a marcar 39 °C.',
    cold:'Hace cinco días empecé con un resfrío. Después empeoré de golpe.',
    course:'Estaba resfriada y hace 48 horas empeoré de golpe, con fiebre y escalofríos.',
    pain:'Me duele el costado derecho, abajo y por detrás, debajo de la paleta.',
    chest:'Siento una puntada en el costado derecho al respirar hondo.',
    quality:'Es como una puntada en el costado derecho.',
    radiation:'Me duele aquí, en el costado derecho... no noto que se vaya a otro sitio.',
    intensity:'El dolor es de 7 sobre 10.',
    worse:'Me duele más cuando respiro hondo o me da un ataque de tos.',
    breath:'Me falta el aire al hacer esfuerzo.',
    cough:'Tengo fiebre y escalofríos... al toser saco flema de color herrumbroso y me falta el aire.',
    fever:'Tuve fiebre de hasta 39 °C, con escalofríos.',
    chills:'Sí, me dan escalofríos muy fuertes.', head:'Me duele toda la cabeza.',
    fatigue:'Estoy muy cansada.', history:'No tenía problemas respiratorios crónicos.',
    allergy:'No conozco ninguna alergia a medicamentos ni a alimentos.',
    medication:'Tomé paracetamol hace 48 horas, pero no noté mucha mejoría.',
    medicationTime:'Lo tomé hace 48 horas.',
    surgery:'No me han operado.', tobacco:'No fumo ni vapeo.',
    family:'En mi familia no hay antecedentes de enfermedades respiratorias.',
    pressure:'No tengo hipertensión.',
  },
  // respiratory.ts, the six approved pleural and interstitial histories.
  'PLE-01':{
    onsetAndMore:'Desde hace cinco días me falta cada vez más el aire. Por la noche me cuesta acostarme.',
    opening:'Hace cinco días que me cuesta respirar y cada vez me falta más el aire.',
    more:'Cada noche me cuesta acostarme. Me falta cada vez más el aire.',
    position:0, weight:1, history:2, fever:3, chest:4, pain:4, breath:5, onset:5, course:5,
    weightTime:'Subí esos 3 kg en una semana.',worse:'Me cuesta acostarme por las noches.',
  },
  'PLE-02':{
    onsetAndMore:'Llevo varios días en tratamiento. Sigo con fiebre y me falta más el aire.',
    opening:'Sigo con fiebre y me duele el costado derecho al respirar.',
    more:'También me falta más el aire, aunque sigo en tratamiento.',
    pain:'@pain',chest:'@pain',trauma:'@trauma',breath:'@breath',fever:'@fever',course:'@breath',
    onset:'Ya llevo varios días en tratamiento y sigo con fiebre.',
    worse:'Me duele el costado derecho al respirar.',quality:'Me duele al respirar, del lado derecho.',
  },
  'PLE-03':{
    onsetAndMore:'Me volvió a faltar el aire después de que me sacaron líquido hace poco.',
    opening:'Me vuelve a faltar el aire. Hace poco me habían sacado líquido.',
    more:'Lo que noto es que volvió la falta de aire después de que me sacaron líquido.',
    tobacco:0,weight:1,position:2,fever:3,procedure:4,breath:4,onset:4,course:4,
    weightTime:'Bajé esos 6 kg en dos meses.',
  },
  'EPI-01':{
    onsetAndMore:'Hace un año que tengo tos seca y cada vez me falta más el aire al hacer esfuerzo.',
    opening:'Tengo tos seca y cada vez me falta más el aire al hacer esfuerzo.',
    more:'Además de la tos seca, me cuesta respirar cuando hago esfuerzo.',
    exposure:0,autoimmune:1,medication:2,onset:3,course:3,
    breath:'Me falta el aire al hacer esfuerzo, por ejemplo en la subida.',
    cough:'Tengo tos seca desde hace un año.',worse:'Lo noto más al hacer esfuerzo.',
  },
  'EPI-02':{
    onsetAndMore:'Desde hace tres meses tengo ratos de tos seca y falta de aire.',
    opening:'Por momentos tengo tos seca y me cuesta respirar.',
    more:'Además de la tos se me va el aire por momentos. No me pasa todo el tiempo.',
    cough:0,exposure:1,onset:2,course:2,breath:'Sí, me falta el aire por momentos.',
    worse:'Los domingos me pasa más.',
  },
  'EPI-03':{
    onsetAndMore:'Desde hace unas semanas me falta más el aire y tengo tos seca.',
    opening:'Desde hace unas semanas me ahogo más y tengo tos seca.',
    more:'Además de la falta de aire, tengo tos seca.',
    edema:0,medication:1,contact:2,position:3,onset:4,course:4,breath:4,
    medicationTime:'Hace nueve meses que la tomo.',cough:'Tengo tos seca.',
  },
  // approved.ts, systems 08, 37 and 51. Preserve the family and handover voices.
  'SIN-01':{
    opening:'Me desmayé mientras hacía fila. Ya me recuperé.',
    more:'Antes de desmayarme tuve náuseas, sudé y se me oscureció la vista.',
    event:0,warning:1,recovery:2,relief:2,course:2,chest:3,palpitations:3,family:4,
    onset:'Me pasó mientras estaba de pie en una fila, con calor.',vision:1,
    consciousness:'Me desmayé en la fila y me recuperé por completo.',
  },
  'SIN-02':{
    onsetAndMore:'Me pasa al ponerme de pie. Me aturdo, pero no siento que todo gire.',
    opening:'Me siento aturdida cuando me pongo de pie.',
    more:'Es como un aturdimiento al levantarme. No es que las cosas giren.',
    medication:'@medication',intake:'@intake',vertigo:'@vertigo',event:'@vertigo',worse:'@vertigo',onset:'@vertigo',
    medicationTime:'Me ajustaron el diurético hace poco.',
  },
  'SIN-03':{
    onsetAndMore:'Me pasó en pleno esfuerzo, de golpe y sin ningún aviso.',
    opening:'Me desmayé de golpe en pleno partido. Ya me recuperé.',
    more:'No sentí ningún aviso. Me pasó en pleno esfuerzo.',
    event:0,warning:1,family:2,onset:'Fue de golpe, en pleno esfuerzo.',recovery:'Ya me recuperé.',
    consciousness:'Perdí el conocimiento en pleno partido.',course:'Ya me recuperé.',
  },
  'PAN-01':{
    onsetAndMore:'No sabría decirle cuándo empezó. Me duele la boca del estómago, se me va a la espalda y tuve vómitos.',
    opening:'Me duele la boca del estómago y no se me pasa.',
    more:'También tuve vómitos. El dolor se me va hacia la espalda.',
    pain:'@radiation',radiation:'@radiation',quality:'@radiation',vomit:'@vomit',course:'El dolor no se me pasa.',
  },
  'PAN-02':{
    onsetAndMore:'No sabría decirle cuándo empezó. Además del dolor tuve escalofríos y noté los ojos amarillos.',
    opening:'Me duele la boca del estómago y tengo escalofríos.',
    more:'También noté que tengo los ojos amarillos.',
    pain:0,radiation:0,quality:0,yellow:1,chills:'Tengo escalofríos.',fever:'Tengo fiebre de 39 °C.',
  },
  'PAN-03':{
    onsetAndMore:'Ya llevo cuatro días internado y el dolor sigue sin mejorar.',
    opening:'Llevo cuatro días internado y sigo con dolor.',
    more:'Lo que me pasa es que el dolor sigue sin mejorar.',
    admission:0,course:1,pain:1,onset:'Estoy en el cuarto día de internación y el dolor sigue.',
  },
  'ACV-01':{
    opening:'No puede hablar y tiene menos fuerza del lado derecho.',
    more:'Además de no poder hablar, sigue con debilidad del lado derecho.',
    lastWell:0,onset:0,speech:1,weakness:1,course:1,recovery:1,
  },
  'ACV-02':{
    opening:'De golpe empezó a girar todo y no se me pasa.',
    more:'También veo doble y me cuesta caminar.',
    onset:0,vertigo:0,course:0,vision:1,walking:2,
  },
  'ACV-03':{
    opening:'La paciente presenta debilidad izquierda y deterioro de conciencia.',
    more:'Además de la debilidad del lado izquierdo, ha empeorado su nivel de conciencia.',
    medication:'@medication',medicationTime:'La última toma fue reciente.',consciousness:'@consciousness',weakness:'@consciousness',course:'@consciousness',
    head:'Se informó dolor de cabeza al caer.',
  },
};
