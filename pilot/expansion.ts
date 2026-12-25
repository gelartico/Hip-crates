// The nine fictional scenarios are review-only. Keys are stable across menu sorting.
import {tracing} from './tracings';
import type {Case} from './bank';
import {linkFacts,type FactSpec} from './facts';

type Script={
 id:string; key:number; system:string;level:string; title:string;age:number;sex:'f'|'m';
 complaint:string;opening:string;other:string;goal:string;source:string;guide:[string,string];
 conflict:string; pearl:string; outcome:string;
 history:[id:string,points:number,prompt:string,pattern:RegExp,reply:string,why:string][];
 exam:[id:string,label:string,finding:string,why:string][];
 interpretation:Case['interpretation'];
 studies:[id:string,label:string,category:string,report:string,why:string,needs?:string][];
 priority:string; optional:string; imaging:string;
 diagnosis:string[];differential:string[];reason:string;
 measures:Case['measures'];care:Case['care'];critical:Case['critical'];incompatible:string[][];requires:Case['requires'];
};
const cardio='Cardiovascular',digest='Digestivo/Hepático',neuro='Neurológico';
const ecg='Electrocardiografía',notes='Revisión de registros',scope='Endoscopia',imaging='Diagnóstico por imágenes';
const acs:Script['guide']=['NICE NG185 · 2020, §§ 1.1–1.2','https://www.nice.org.uk/guidance/ng185/chapter/Recommendations'];
const bleed:Script['guide']=['NICE CG141 · 2012, actualización 2016, §§ 1.1–1.6','https://www.nice.org.uk/guidance/cg141/chapter/Recommendations'];
const headache:Script['guide']=['NICE CG150 · actualización 2025, §§ 1.1–1.3','https://www.nice.org.uk/guidance/cg150/chapter/Recommendations'];
const veda='Se necesita una imagen endoscópica específica con estigma concordante y procedencia comprobada. Solo informe.';
const details=/como es|caracter|tipo de dolor|opres|apriet|pesa|duele|dolor|molestia/;
const travel=/irrad|corre|extiende|propaga|brazo|cuello|mandibula|hacia donde|se va a/;
const meds=/medic|pastill|pastiy|remedio|farmac|analges|toma|antiinflam|aine/;
const stool=/heces|depos|caca|evacu|materia fecal|bano|melena|negra/;
const vomiting=/vomit|emesis|devolv|arcada/;
const onset=/cuando|comien|empez|inicio|arranc|aparec|brusco|golpe|subit|de repente/;
const duration=/dur[aó]|frecuen|cada cuanto|cuantas veces|repite|horas|minuto|episod|ataques/;
const list:Script[]=[
{
 id:'SIM-017',key:5,system:cardio,level:'Inicial',title:'Una presión que no afloja',age:58,sex:'m',
 complaint:'Malestar torácico de inicio reciente.',opening:'Tengo un peso acá, en el pecho.',other:'Me empezó hace poco y sigue igual.',
 goal:'Reconocer cuándo hay que activar una respuesta urgente sin esperar otro análisis.',
 source:'09 §§ 2.1–3 y 7.1 + Modificaciones, tabla de ST · 27 §§ 1.4, 3.2, 4.1 + Modificaciones · NICE CG95 § 1.2',guide:acs,
 conflict:'09 distingue criterios clásicos y actuales en V1–V3. La evaluación evita umbrales y tiempos exactos. No asumir candidatura a fibrinólisis.',
 history:[
 ['radiation',7,'¿Hacia dónde se corre?',travel,'Se me va al brazo izquierdo.','La irradiación acompaña a la opresión.'],
 ['vegetative',6,'¿Sudó o tuvo náuseas?',/sud|transpir|nause|descompos|acompan/,'Me dio sudor frío y también náuseas.','El cortejo autonómico aumenta la sospecha.'],
 ['course',7,'¿Cómo comenzó la presión?',/cuando|empez|comenz|inicio|reposo|esfuerzo|sigue|mejora|afloja|ced[eió]|dolor/,'Estaba quieto cuando empezó la presión detrás del pecho y todavía no cede.','El dolor persiste en reposo.']],
 exam:[['skin','Piel','Diaforesis fría.','El sudor orienta a respuesta autonómica.'],['general','Estado general','Inquietud y malestar torácico persistente.','La persistencia obliga a priorizar el ECG.']],
 interpretation:{options:['Malestar persistente con respuesta vegetativa','Dolor localizado exclusivamente en piel','Malestar ya resuelto'],correct:0,why:'El malestar continúa y se acompaña de diaforesis.'},
 studies:[['ek','ECG de 12 derivaciones',ecg,'Elevación regional del ST en V3 a V5, en derivaciones contiguas.','El territorio anterior con dolor persistente obliga a valorar reperfusión.'],
 ['series','Comparación de registros',notes,'El trazado repetido durante el dolor conserva el ascenso regional del ST.','La persistencia respalda la prioridad. No hay que esperar la repetición para activar al equipo.','ek']],
 priority:'ek',optional:'Prueba de esfuerzo',imaging:'ECG anterior parcial candidato. Requiere confirmar derivaciones, morfología y calibración.',
 diagnosis:['IAMCEST','IAM con elevación del ST','infarto agudo de miocardio con elevación del ST','SCACEST','STEMI','infarto anterior','IAM anterior','infarto con elevación del ST'],
 differential:['pericarditis','pericarditis aguda','miopericarditis'],reason:'El patrón regional y el dolor opresivo favorecen isquemia frente a un patrón pericárdico difuso.',
 measures:{a:'Esperar biomarcadores antes de activar el circuito',b:'Iniciar vigilancia clínica y monitorización ECG',c:'Activar valoración inmediata de reperfusión',d:'Coordinar traslado urgente a un centro con intervencionismo para reperfusión',e:'Indicar prueba de esfuerzo durante el dolor'},
 care:[[9,'b','Vigilancia inicial','Se necesita monitorización durante la evaluación urgente.'],[16,'c|d','Activar reperfusión','Avisar al equipo o coordinar la derivación según la red, sin esperar biomarcadores.']],
 critical:{a:'Esperar retrasa la activación pese al ECG.',e:'No corresponde provocar esfuerzo con dolor isquémico en curso.'},
 incompatible:[['a','c','d'],['e','c','d']],requires:{c:'ek',d:'ek'},
 outcome:'Presentación compatible con un síndrome coronario agudo con elevación persistente del ST anterior. La prioridad es la evaluación para reperfusión.',pearl:'¿Por qué no esperar la troponina? La decisión urgente se sustenta en clínica y ECG.'
},
{
 id:'SIM-018',key:6,system:cardio,level:'Intermedio',title:'Volvió mientras descansaba',age:67,sex:'f',
 complaint:'Varios episodios de opresión con malestar progresivo.',opening:'Otra vez siento que me aprietan el pecho.',other:'Cada vez me pasa con menos esfuerzo.',
 goal:'Combinar el cambio de síntomas con la evolución de los registros y distinguir lesión de isquemia.',
 source:'09 § 6 + Modificaciones · 27 §§ 1.3, 2.2, 3.2 y 4.2 + Modificaciones · NICE CG95 § 1.2',guide:acs,
 conflict:'27 utiliza diferentes categorías temporales y unidades históricas. Se evalúa la inestabilidad clínica. La serie de troponina es cualitativa y depende del ensayo.',
 history:[
 ['effort',7,'¿Cuándo aparece ahora?',/esfuerzo|actividad|reposo|camina|cuando|descans/,'Antes me apretaba al caminar. Ahora también me pasa en reposo.','El umbral de esfuerzo ha cambiado.'],
 ['relapse',8,'¿Cómo siguió tras la atención inicial?',/volvi|otra vez|sigue|repite|reca|mejor|ced|tratamiento|alivi|atencion/,'La presión volvió a pesar de lo que me dieron en la guardia.','La recurrencia pese al manejo exige reevaluación urgente.'],
 ['associated',5,'¿Qué acompaña a la presión?',/disnea|respir|aire|agit|acompan|ahog/,'Me falta el aire con la presión.','La disnea acompaña a la isquemia.']],
 exam:[['general','Estado general','Malestar y disnea durante la recurrencia.','La recurrencia continúa durante el examen.'],['skin','Piel','Sudoración fría.','Hay respuesta autonómica.']],
 interpretation:{options:['Síntomas resueltos','Recurrencia sintomática en reposo','Episodio solo con ejercicio intenso'],correct:1,why:'El malestar reaparece durante la observación.'},
 studies:[['series','Troponina cardíaca seriada','Laboratorio','Ascenso entre muestras con valor sobre el percentil 99 del ensayo. Informe cualitativo, sin concentración ni unidad informada.','La dinámica de lesión junto a evidencia de isquemia orienta a infarto.'],
 ['ek','ECG durante el dolor',ecg,'Descenso dinámico del ST en V4 a V6.','Aporta evidencia de isquemia junto con la clínica.']],
 priority:'series',optional:'Ergometría',imaging:'ECG precordial parcial candidato. Validar la depresión concordante del ST.',
 diagnosis:['IAMSEST','IAM sin elevación del ST','infarto sin elevación del ST','infarto agudo de miocardio sin elevación del ST','NSTEMI','IAM sin supra ST'],
 differential:['angina inestable','AI','angor inestable'],reason:'La recurrencia sugiere inestabilidad. La lesión miocárdica aguda en contexto isquémico favorece infarto frente a angina inestable.',
 measures:{a:'Mantener monitorización y reevaluar síntomas',b:'Programar únicamente una prueba de esfuerzo ambulatoria',c:'Pedir valoración invasiva urgente por cardiología',d:'Coordinar derivación urgente para coronariografía',e:'Esperar a que se normalicen los biomarcadores'},
 care:[[10,'a','Vigilar y reevaluar','La recurrencia requiere vigilancia activa.'],[15,'c|d','Evaluación invasiva','La clínica recurrente pese al manejo apoya la evaluación invasiva urgente.']],
 critical:{b:'La prueba ambulatoria no atiende el cuadro activo.',e:'La urgencia se determina por inestabilidad, no por normalización enzimática.'},incompatible:[['b','c','d'],['e','c','d']],requires:{},
 outcome:'Cuadro compatible con infarto sin elevación persistente del ST y síntomas recurrentes. La inestabilidad determina la urgencia.',pearl:'¿Una troponina elevada aislada basta? Hace falta integrar la dinámica y la evidencia de isquemia.'
},
{
 id:'SIM-019',key:7,system:cardio,level:'Avanzado',title:'El dolor vino con mareo',age:63,sex:'m',
 complaint:'Dolor torácico, debilidad y sensación de desvanecimiento.',opening:'Me duele el pecho y siento que me voy a caer.',other:'Además estoy mareado.',
 goal:'Relacionar la perfusión y el examen venoso con el territorio eléctrico comprometido.',
 source:'09 §§ 2.1, 4.1 y 4.3 + Modificaciones · 27 §§ 3.2 y 4.1 + Modificaciones · Manual MSD, infarto de ventrículo derecho, 2026',guide:acs,
 conflict:'La extensión derecha se valora con derivaciones adicionales. No se puntúan volumen, dosis, vasopresores ni umbrales de ST.',
 history:[
 ['autonomic',6,'¿Qué acompañó al mareo?',/mare|sud|transpir|nause|acompan|vomit/,'Tuve náuseas y sudor frío junto con el mareo.','Los síntomas vegetativos pueden acompañar al dolor isquémico.'],
 ['radiation',7,'¿Se extiende a alguna parte?',travel,'Siento que se me corre al cuello.','La propagación cervical puede ser isquémica.'],
 ['pain',7,'¿Cómo es la molestia?',details,'Es una opresión fuerte en el centro del pecho.','Caracteriza el dolor torácico.']],
 exam:[['vascular','Circulación','Hipotensión e ingurgitación yugular.','La presión baja y la distensión yugular orientan a compromiso derecho.'],['lungs','Pulmones','Campos pulmonares claros a la auscultación.','El conjunto es característico del compromiso derecho en este contexto.']],
 interpretation:{options:['Congestión pulmonar predominante','Perfil hipertensivo','Hipotensión con presión venosa elevada'],correct:2,why:'La hipotensión y la ingurgitación coexisten con campos claros.'},
 studies:[['ek','ECG de 12 derivaciones',ecg,'Elevación del ST en II, III y aVF, mayor en III.','El territorio inferior motiva ampliar el registro.'],
 ['right','Derivaciones derechas',ecg,'Ascenso del ST en V4R.','El hallazgo apoya extensión al ventrículo derecho.','ek']],
 priority:'right',optional:'Ergometría',imaging:'Registros inferior y V4R candidatos. Confirmar la colocación derecha y la relación entre derivaciones.',
 diagnosis:['IAM inferior con extensión derecha','IAM inferior con compromiso del ventrículo derecho','infarto de ventrículo derecho','infarto del ventrículo derecho','IAM de VD','IAM VD','infarto inferior con extensión al VD','IAM inferior con afectación del VD'],
 differential:['tromboembolismo pulmonar','TEP','embolia pulmonar','taponamiento cardíaco','taponamiento cardiaco'],reason:'La hipotensión con distensión yugular exige considerar otras causas. La topografía eléctrica apoya isquemia inferior con extensión derecha.',
 measures:{a:'Esperar una ecografía antes de activar la red',b:'Activar la red de reperfusión urgente',c:'Solicitar atención monitorizada y reevaluar perfusión',d:'Derivar de inmediato a hemodinamia para valorar reperfusión',e:'Comunicar la extensión territorial al equipo y adecuar el soporte hemodinámico'},
 care:[[10,'b|d','Reperfusión urgente','El registro inferior requiere activar la red sin esperar más estudios.'],[8,'c','Vigilancia de perfusión','El compromiso hemodinámico necesita vigilancia.'],[7,'e','Adaptar el soporte','El equipo debe conocer el compromiso derecho antes de definir el soporte.']],
 critical:{a:'La ecografía no debe retrasar la activación.'},incompatible:[['a','b','d']],requires:{e:'right'},
 outcome:'Probable infarto inferior con extensión al ventrículo derecho. La derivación derecha permite precisar el compromiso sin retrasar la activación.',pearl:'¿Qué aporta V4R? Añade evidencia regional de afectación ventricular derecha.'
},
{
 id:'SIM-020',key:8,system:digest,level:'Inicial',title:'Un cambio al ir al baño',age:61,sex:'f',
 complaint:'Cambió el aspecto de sus deposiciones.',opening:'Desde que vi el color me quedé preocupada.',other:'Me sorprendió lo oscuras que eran.',
 goal:'Separar el riesgo de la lesión del riesgo global y planificar prevención.',
 source:'35 §§ 2–4, 6–7 + Modificaciones · ESGE 2021, estigmas de bajo riesgo y prevención secundaria',guide:bleed,
 conflict:'Las fuentes difieren en el umbral de alta precoz. No decidir alta por el aspecto de la lesión ni calcular Glasgow-Blatchford sin laboratorio.',
 history:[
 ['stool',8,'¿Cómo son las deposiciones?',stool,'Negras y pegajosas, como alquitrán.','El aspecto orienta a melena.'],
 ['drugs',7,'¿Qué medicación utiliza?',meds,'Vengo tomando antiinflamatorios.','Los AINE son un factor de riesgo de lesión ulcerosa.'],
 ['history',5,'¿Tuvo antes un problema digestivo?',/anteced|antes|otras veces|previa|ulcera|historia/,'Ya había tenido una úlcera.','El antecedente aumenta la sospecha de una fuente ulcerosa.']],
 exam:[['circulation','Circulación','Estabilidad hemodinámica en la valoración inicial.','La estabilidad permite completar la valoración del riesgo.'],['rectal','Exploración rectal','Materia fecal melénica.','Corrobora el aspecto referido.']],
 interpretation:{options:['Hemorragia ya descartada','Melena con estabilidad inicial','Indicación automática de alta'],correct:1,why:'La estabilidad al examen no excluye sangrado ni determina el alta.'},
 studies:[['med','Conciliación farmacológica',notes,'El registro de medicación confirma el consumo de AINE.','Identifica una exposición que conviene revisar.'],
 ['upper','Endoscopia digestiva alta',scope,'Úlcera gástrica de base limpia fibrinosa.','La base limpia corresponde al estigma de bajo riesgo Forrest III.']],
 priority:'upper',optional:'Angiografía selectiva',imaging:veda,
 diagnosis:['úlcera gástrica de base limpia','úlcera péptica de base limpia','úlcera gástrica','hemorragia digestiva alta por úlcera gástrica','úlcera Forrest III','úlcera péptica Forrest III','HDA por úlcera péptica'],
 differential:['gastritis erosiva','gastropatía erosiva','erosiones gástricas','duodenitis erosiva'],reason:'El antecedente farmacológico también sugiere erosiones. La endoscopia identifica una lesión ulcerosa de base limpia.',
 measures:{a:'Aplicar hemostasia endoscópica sistemática',b:'Revisar el uso de AINE y valorar su suspensión',c:'Optar por manejo médico sin hemostasia endoscópica',d:'Coordinar tratamiento médico de la úlcera y seguimiento sin intervención endoscópica',e:'Investigar Helicobacter pylori y tratar si se confirma'},
 care:[[11,'c|d','Manejo médico','Una base limpia no requiere hemostasia endoscópica.'],[7,'b','Reducir la exposición','Revisar los antiinflamatorios forma parte de la prevención.'],[7,'e','Buscar una causa tratable','Investigar H. pylori orienta la prevención de recurrencias.']],
 critical:{a:'El estigma observado no justifica hemostasia rutinaria.'},incompatible:[['a','c','d']],requires:{c:'upper',d:'upper',e:'upper'},
 outcome:'Sangrado digestivo alto asociado a úlcera gástrica de base limpia. Queda por completar la valoración global antes de decidir el destino.',pearl:'¿Una base limpia basta para dar el alta? Solo informa del riesgo endoscópico.'
},
{
 id:'SIM-021',key:9,system:digest,level:'Intermedio',title:'Me sentí débil de repente',age:69,sex:'m',
 complaint:'Debilidad con episodios de vómitos.',opening:'Me descompuse y empecé a vomitar.',other:'Estoy muy débil.',
 goal:'Priorizar la reanimación e identificar cuándo hace falta control endoscópico.',
 source:'35 §§ 3–6 y 7 + Modificaciones · ESGE 2021, hemostasia de lesión activa',guide:bleed,
 conflict:'El apunte y NICE difieren en la supresión ácida antes de la endoscopia. No se puntúan IBP previos, transfusión, dosis, umbrales ni tiempos.',
 history:[
 ['vomit',8,'¿Qué aspecto tenía el vómito?',vomiting,'Vomité sangre roja.','La hematemesis señala una fuente alta.'],
 ['recur',6,'¿Se repitió el episodio?',/repit|veces|nuev|otra vez|sigue|continu|volv/,'Me volvió a pasar.','La recurrencia puede indicar sangrado activo.'],
 ['drugs',6,'¿Qué medicamentos toma?',meds,'Tomo antiinflamatorios.','Es una exposición relevante para la mucosa.']],
 exam:[['pressure','Presión y perfusión','Hipotensión arterial.','Obliga a priorizar soporte hemodinámico.'],['pulse','Pulso','Taquicardia con pulso periférico alterado.','Refuerza la sospecha de compromiso circulatorio.']],
 interpretation:{options:['Compromiso hemodinámico','Riesgo mínimo por el color del vómito','Estabilidad demostrada'],correct:0,why:'La taquicardia y la hipotensión son signos de alarma.'},
 studies:[['obs','Registro de enfermería',notes,'Nueva hematemesis en el registro de ingreso.','Verifica la recurrencia clínica.'],
 ['upper','Endoscopia alta · informe del pase',scope,'Úlcera duodenal con sangrado activo en chorro.','La hemorragia activa exige control endoscópico.']],
 priority:'upper',optional:'Cápsula endoscópica',imaging:veda,
 diagnosis:['úlcera duodenal sangrante','úlcera duodenal','úlcera péptica sangrante','HDA por úlcera duodenal','hemorragia digestiva alta por úlcera péptica','úlcera Forrest Ia'],
 differential:['hemorragia variceal','sangrado variceal','varices esofágicas','Mallory Weiss','desgarro de Mallory Weiss'],reason:'Una fuente variceal o un desgarro pueden causar hematemesis. El informe localiza un chorro en una úlcera duodenal.',
 measures:{a:'Usar adrenalina endoscópica como única técnica',b:'Iniciar reanimación y vigilar la perfusión',c:'Coordinar endoscopia urgente tras reanimación',d:'Indicar hemostasia combinada con método mecánico',e:'Indicar hemostasia combinada con método térmico',f:'Mantener solo observación ambulatoria'},
 care:[[9,'b','Estabilizar','La hipotensión exige priorizar la reanimación.'],[7,'c','Coordinar endoscopia','La inestabilidad exige evaluación urgente tras reanimación.'],[9,'d|e','Control del sangrado activo','La combinación con método mecánico o térmico evita la monoterapia con adrenalina.']],
 critical:{a:'La adrenalina sola no es hemostasia definitiva.',f:'La inestabilidad no permite el seguimiento ambulatorio.'},incompatible:[['a','d','e'],['f','b'],['f','c'],['f','d','e']],requires:{d:'upper',e:'upper'},
 outcome:'Hemorragia por úlcera duodenal con sangrado activo. El informe representa el estudio tras reanimación, sin atribuir mejoría a una medida.',pearl:'¿Qué va primero? Reconocer el compromiso hemodinámico y reanimar mientras se organiza la endoscopia.'
},
{
 id:'SIM-022',key:10,system:digest,level:'Avanzado',title:'Creí que ya había pasado',age:72,sex:'m',
 complaint:'Reaparición de síntomas durante una internación digestiva.',opening:'Después del estudio pensé que estaba mejor.',other:'Ahora volví a vomitar.',
 goal:'Reconstruir una recurrencia tras intervención y elegir el escalamiento si vuelve a fallar.',
 source:'35 §§ 3, 5–7 + Modificaciones · ESGE 2021, recurrencia y fracaso endoscópico',guide:bleed,
 conflict:'NICE contempla radiología intervencionista en el paciente inestable tras hemostasia. Aquí se documenta estabilidad al reingreso y fracaso posterior de un segundo intento. Validar circuito local.',
 history:[
 ['prior',7,'¿Qué le hicieron en la internación?',/hicier|estudio|proced|interv|endosc|tratam|intern|anteced/,'Me hicieron una endoscopia para cortar el sangrado.','Permite distinguir recurrencia de primer episodio.'],
 ['course',7,'¿Cómo evolucionó después?',/volv|nuev|despues|repit|sigue|mejor|evol|cuando/,'Al principio mejoré y hoy volvió el problema.','La mejoría inicial precede a la recurrencia.'],
 ['vomit',6,'¿Qué notó al vomitar?',vomiting,'Vi sangre fresca en el vómito.','La nueva hematemesis obliga a reevaluar.']],
 exam:[['circulation','Perfusión','Estabilidad hemodinámica al inicio de la reevaluación.','Hace posible considerar un nuevo abordaje endoscópico.'],['rectal','Exploración rectal','Melena.','Por sí sola no demuestra recurrencia.']],
 interpretation:{options:['La melena demuestra por sí sola fracaso','La estabilidad excluye recurrencia','Se necesita integrar el nuevo episodio y los informes'],correct:2,why:'La nueva hematemesis tras mejoría tiene más valor que una melena residual aislada.'},
 studies:[['prior','Informe del procedimiento previo',scope,'Úlcera péptica con hemostasia endoscópica inicial conseguida.','Identifica el origen y el éxito inicial.'],
 ['repeat','Nueva endoscopia alta',scope,'Se identifica de nuevo sangrado en la úlcera. El segundo intento de hemostasia no logra controlarlo.','El fracaso de la segunda intervención obliga a escalar.','prior']],
 priority:'repeat',optional:'Cápsula endoscópica',imaging:veda,
 diagnosis:['resangrado de úlcera péptica','resangrado ulceroso','hemorragia ulcerosa recurrente','hemorragia digestiva alta recurrente','resangrado digestivo alto','resangrado de úlcera'],
 differential:['sangrado persistente','hemostasia inicial fallida','hemorragia persistente','sangrado variceal'],reason:'La hemostasia inicial estaba documentada y reapareció el sangrado en la misma lesión.',
 measures:{a:'Continuar únicamente con tratamiento médico pese al fracaso',b:'Reevaluar perfusión y mantener soporte',c:'Activar radiología intervencionista para embolización',d:'Coordinar cirugía urgente si no hay embolización disponible o si falla',e:'Repetir solo controles diferidos'},
 care:[[9,'b','Reevaluar','La recurrencia puede comprometer la perfusión.'],[16,'c|d','Escalar tras el fracaso','Priorizar embolización y prever cirugía cuando no esté disponible o fracase.']],
 critical:{a:'El sangrado sigue activo tras el segundo intento.',e:'Diferir el control no aborda el sangrado persistente.'},incompatible:[['a','c'],['a','d'],['e','c'],['e','d']],requires:{c:'repeat',d:'repeat'},
 outcome:'Resangrado ulceroso con fracaso documentado de la segunda hemostasia. Hace falta una estrategia de rescate coordinada.',pearl:'¿Cuándo escalar? Ante el fracaso de la nueva hemostasia se valora embolización y se prevé cirugía de rescate.'
},
{
 id:'SIM-023',key:11,system:neuro,level:'Inicial',title:'Las luces antes del dolor',age:29,sex:'f',
 complaint:'Dolor de cabeza recurrente asociado a cambios visuales.',opening:'Primero me cambia la vista y luego me empieza a doler.',other:'Cuando me pasa necesito dejar lo que estoy haciendo.',
 goal:'Reconstruir la secuencia visual y distinguir un patrón recurrente de una señal de alarma.',
 source:'52 §§ 2.1–2.3 y 3.1 + Modificaciones · NICE CG150 §§ 1.1–1.3',guide:headache,
 conflict:'No asumir que cualquier síntoma visual es aura. Revisar duración y señales atípicas. Las correcciones de nomenclatura y vitaminas no se evalúan.',
 history:[
 ['visual',8,'¿Qué ve y cómo cambia?',/luces|vista|visi|destell|que ve|brill|revers|cuanto dura|desapare/,'Veo destellos que van creciendo de a poco y desaparecen por completo antes del dolor.','Progresión y reversibilidad caracterizan el fenómeno visual.'],
 ['pain',6,'¿Cómo es el dolor?',details,'Me late de un lado de la cabeza y empeora si camino.','El carácter pulsátil y el movimiento orientan el diagnóstico.'],
 ['associated',6,'¿Qué lo acompaña?',/acompan|molesta|luz|ruido|nause|fotof|fonof/,'Me molestan la luz y los ruidos, y tengo náuseas.','Los síntomas asociados ayudan a diferenciar otros patrones.']],
 exam:[['general','Observación','Busca un ambiente oscuro y silencioso.','La sensibilidad sensorial acompaña la crisis.'],['function','Actividad durante la crisis','La actividad habitual acentúa el dolor.','El dolor limita la actividad.']],
 interpretation:{options:['Dolor sin limitación funcional','Crisis con intolerancia sensorial y al movimiento','Déficit visual permanente demostrado'],correct:1,why:'El comportamiento y el dolor con actividad apoyan el patrón referido.'},
 studies:[['records','Revisión de consultas previas',notes,'Consultas por episodios de cefalea pulsátil unilateral con náuseas.','El registro aporta recurrencia del patrón doloroso.'],
 ['diary','Diario de síntomas aportado',notes,'En varias crisis los destellos progresivos y reversibles precedieron a la cefalea. El dolor dura horas.','La secuencia repetida es más informativa que el dolor aislado.']],
 priority:'diary',optional:'TC de cráneo',imaging:'Sin indicación automática de neuroimagen. Diario y registros clínicos, sin imágenes.',
 diagnosis:['migraña con aura','jaqueca con aura','migraña con aura visual','migraña precedida de aura','migraña clásica'],
 differential:['cefalea tensional','cefalea tipo tensión','cefalea de tensión','ataque isquémico transitorio','AIT'],reason:'Dolor pulsátil limitante y síntomas visuales progresivos y reversibles favorecen migraña. Un déficit abrupto o persistente exige otro enfoque.',
 measures:{a:'Indicar opioides como primera opción',b:'Valorar tratamiento agudo con triptán oral y AINE según riesgos',c:'Valorar triptán oral y paracetamol según riesgos y preferencias',d:'Revisar señales de alarma y características atípicas',e:'Acordar diario de crisis y seguimiento'},
 care:[[9,'d','Seguridad diagnóstica','El patrón recurrente no exime de revisar señales de alarma.'],[10,'b|c','Tratamiento de la crisis','Valorar ambas combinaciones según riesgos, contraindicaciones y preferencias.'],[6,'e','Seguimiento','El diario permite revisar cambios, frecuencia y respuesta.']],
 critical:{a:'Los opioides no son tratamiento de elección para la crisis migrañosa.'},incompatible:[['a','b','c']],requires:{},
 outcome:'El patrón sugiere migraña con aura visual. Falta precisar la duración del fenómeno para una clasificación definitiva.',pearl:'¿Qué preguntar sobre el fenómeno visual? Cómo empieza, si revierte y cómo se relaciona con el dolor.'
},
{
 id:'SIM-024',key:12,system:neuro,level:'Intermedio',title:'El dolor me hace caminar',age:38,sex:'m',
 complaint:'Episodios intensos de dolor alrededor de un ojo.',opening:'Me agarra cerca del ojo y no consigo quedarme quieto.',other:'Estos días se repite mucho.',
 goal:'Integrar la lateralidad, los síntomas autonómicos y el ritmo de las crisis en la primera evaluación.',
 source:'52 §§ 2 y 3.3 + Modificaciones · NICE CG150 § 1.3, cefalea en brotes',guide:headache,
 conflict:'Se evalúa la opción terapéutica condicionada a seguridad. No se puntúan caudal, dosis ni profilaxis. Discutir neuroimagen con especialista en el primer brote.',
 history:[
 ['side',7,'¿De qué lado aparece?',/lado|donde|localiza|derech|izquier|orbita/,'Me duele muy fuerte alrededor del ojo derecho.','Importa identificar el lado del dolor.'],
 ['eye',7,'¿Qué sucede con el ojo o la nariz?',/lagrim|llora|rojo|ojo|nariz|nasal|moco|rinorr|acompan/,'Me llora el ojo derecho y se me tapa la nariz de ese mismo lado.','Los signos autonómicos coinciden con el lado del dolor.'],
 ['episodes',6,'¿Con qué frecuencia se repite?',duration,'Me pasa varias veces al día. Es la primera vez que tengo una racha así.','El agrupamiento temporal orienta el diagnóstico.']],
 exam:[['eye','Región ocular','Hiperemia conjuntival y lagrimeo derechos.','Los signos oculares son ipsilaterales al dolor.'],['general','Comportamiento','Inquietud motora durante el ataque.','La agitación durante la crisis es orientadora.']],
 interpretation:{options:['Signos autonómicos del lado doloroso','Fenómeno ocular contralateral','Causa ocular ya descartada'],correct:0,why:'La coincidencia lateral es relevante, pero el ojo rojo también requiere evaluar otras causas.'},
 studies:[['eyecheck','Registro de observación durante la crisis',notes,'Dolor orbitario intenso con lagrimeo y congestión nasal derechos simultáneos.','Confirma la asociación temporal con el dolor.'],
 ['diary','Diario de episodios',notes,'Ataques agrupados, varias veces por día, de duración breve, con inquietud marcada.','El ritmo y la conducta diferencian este patrón de una crisis migrañosa larga.']],
 priority:'diary',optional:'Radiografía simple de cráneo',imaging:'Sin imagen aprobada. En un primer brote debe discutirse la indicación de neuroimagen.',
 diagnosis:['cefalea en racimos','cefalea en brotes','cefalea de Horton','cefalea en salvas','cluster headache','cefalea en cúmulos'],
 differential:['glaucoma agudo','glaucoma de ángulo cerrado','crisis de glaucoma','migraña','migraña sin aura'],reason:'La recurrencia orbitaria con inquietud y signos ipsilaterales sugiere cefalea en racimos. Hay que valorar glaucoma ante un ojo rojo doloroso.',
 measures:{a:'Usar solo un triptán oral para abortar el ataque',b:'Valorar oxígeno para el episodio agudo',c:'Valorar triptán subcutáneo tras revisar contraindicaciones',d:'Evaluar causas oculares urgentes',e:'Discutir neuroimagen con neurología por el primer brote'},
 care:[[8,'d','Evaluar el ojo doloroso','Es necesario considerar una urgencia ocular.'],[10,'b|c','Tratamiento agudo','Oxígeno o un triptán de acción rápida según seguridad son opciones para esta crisis.'],[7,'e','Evaluación especializada','En el primer brote corresponde discutir la necesidad de imagen.']],
 critical:{a:'La vía oral no se recomienda para abortar estos ataques.'},incompatible:[['a','b'],['a','c']],requires:{},
 outcome:'Presentación compatible con cefalea en racimos. El primer brote requiere valorar diagnósticos secundarios y discutir neuroimagen.',pearl:'¿Por qué importa preguntar por la nariz? Los síntomas autonómicos ipsilaterales se integran con el dolor orbitario.'
},
{
 id:'SIM-025',key:13,system:neuro,level:'Avanzado',title:'Cada mañana es peor',age:46,sex:'f',
 complaint:'Cefalea de intensidad creciente.',opening:'Cada vez me duele más la cabeza.',other:'Últimamente me está costando seguir con mis actividades.',
 goal:'Detectar un síndrome de alarma, priorizar la seguridad y evitar una prueba peligrosa.',
 source:'52 §§ 2.2–2.3 y 4.1–4.4 + Modificaciones · ENLS 2015, evaluación inmediata · consenso de punción lumbar 2017, contraindicaciones',guide:['NICE CG150 · actualización 2025, § 1.1, señales de alarma','https://www.nice.org.uk/guidance/cg150/chapter/Recommendations'],
 conflict:'La TC señala efecto de masa, sin identificar una etiología histológica. No usar metas de presión, valores de monitorización, dosis ni maniobras invasivas sin validación.',
 history:[
 ['course',7,'¿Cómo ha evolucionado?',/evol|empeor|aument|progresa|cada vez|sigue|cuando|empez|manana/,'Me despierto con dolor y va empeorando.','Un cambio progresivo obliga a buscar una causa secundaria.'],
 ['vomit',6,'¿Ha tenido vómitos?',vomiting,'He vomitado con el dolor de cabeza.','Los vómitos con cefalea progresiva aumentan la preocupación.'],
 ['vision',7,'¿Cómo está la visión?',/doble|vista|vision|ve |visual|diplop|ojos/,'Estoy viendo doble.','La diplopía es un signo de alarma.']],
 exam:[['fundus','Fondo de ojo','Papiledema.','El edema de papila requiere una evaluación urgente.'],['circulation','Signos vitales','Hipertensión arterial y bradicardia.','La asociación preocupa por presión intracraneana elevada en este contexto.']],
 interpretation:{options:['Frecuencia cardíaca suficiente para identificar la causa','Cuadro primario sin alarma','Signos de alarma que requieren evaluación urgente'],correct:2,why:'El papiledema y los cambios cardiovasculares obligan a integrar un síndrome de presión elevada.'},
 studies:[['ocular','Informe de oftalmología',notes,'Se confirma edema de papila.','El hallazgo orienta a presión intracraneana elevada.'],
 ['ct','TC de cráneo',imaging,'Lesión con edema y efecto de masa, con desplazamiento de la línea media.','El efecto de masa modifica la seguridad de una punción lumbar.']],
 priority:'ct',optional:'Radiografía de senos paranasales',imaging:'TC de cráneo pendiente. El informe no documenta lado ni histología. No se representa una localización supuesta.',
 diagnosis:['hipertensión intracraneal','hipertensión intracraneana','síndrome de hipertensión intracraneana','hipertensión endocraneana','síndrome de hipertensión endocraneana','hipertensión intracraneal por efecto de masa','SHIC','HIC'],
 differential:['trombosis venosa cerebral','trombosis de senos venosos','hidrocefalia','hipertensión intracraneal idiopática','pseudotumor cerebral'],
 reason:'La clínica obliga a considerar otras causas de presión elevada. La lesión con desplazamiento en TC impide asumir una causa idiopática.',
 measures:{a:'Proceder a punción lumbar para medir la presión',b:'Priorizar estabilización, oxigenación y perfusión',c:'Activar valoración neuroquirúrgica urgente',d:'Coordinar traslado urgente a un centro neuroquirúrgico',e:'Diferir punción lumbar por riesgo asociado al desplazamiento'},
 care:[[9,'b','Soporte inicial','Evitar hipoxia e hipotensión forma parte de la neuroprotección.'],[9,'c|d','Activación especializada','El efecto de masa requiere evaluación neuroquirúrgica urgente local o por traslado.'],[7,'e','Seguridad de la punción','La lesión con desplazamiento hace peligrosa la punción lumbar.']],
 critical:{a:'El desplazamiento aumenta el riesgo de herniación tras punción lumbar.'},incompatible:[['a','e'],['c','d']],requires:{e:'ct'},
 outcome:'Sospecha de hipertensión intracraneana por una lesión con efecto de masa. No se ha establecido el tipo de lesión.',pearl:'¿Qué cambia la TC? La presencia de desplazamiento hace insegura la punción lumbar y exige evaluación urgente.'
}
];

export function expansion(version:string):Case[]{
 return list.map(d=>{
   const questions:FactSpec[]=d.history.map(([id,n,,, ,why])=>[id,'+',n,why]);
   const interview:Case['scene']['interview']=d.history.map(([id,,q,re,reply])=>[q,re,reply,id]);
   const facts=linkFacts(questions,interview);
   const exam=d.exam.map(([id,label,finding,why])=>({id,label,finding,why,points:3}));
   const studies:Case['studies']=d.studies.map(([id,label,category,report,,needs])=>({
     id,label,category,report,needs,source:d.source,duration:null,table:undefined,image:tracing(d.id,id)
   }));
   const {id,system,level,title,goal,complaint,opening}=d;
   const orders=Object.entries(d.measures).map(([id,label])=>({id,label}));
   // Neutral ordering also varies the position of incompatible alternatives.
   const rotation=d.key%orders.length;
   orders.push(...orders.splice(0,rotation));
   const choices:Case['card']['studies']=studies.map(({id,label,category,needs})=>({id,label,category,needs}));
   choices.splice(d.key%3,0,{id:'optional',label:d.optional,needs:undefined,
     category:/Ergometría|esfuerzo/.test(d.optional)?'Cardiología':/Cápsula/.test(d.optional)?scope:imaging});
   const patient=(d.sex==='f'?'Mujer':'Hombre')+' · '+d.age+' años';
   const art='/pacientes/'+d.sex+'-'+(d.age>=60?'mayor':d.age>=35?'adulto':'joven')+'.svg';
   const card={key:d.key,version,title,system,level,goal,complaint,opening,patient,art,vitals:{},scale:undefined,speaker:'Paciente',orders,
     exam:exam.map(({id,label})=>({id,label})),studies:choices,
     prompts:facts.map(f=>f.prompt),requires:d.requires,optional:d.optional};
   const evidence:Case['evidence']=d.studies.map(([id,label,,,why])=>[id===d.priority?12:8,id,label,why]);
   return {...d,questions,card,version,exam,studies,evidence,facts,scene:{caseId:id,speaker:'Paciente',interview},
     unknown:'Solo se afirman los hallazgos consignados. Los demás antecedentes, negativos y cifras no constan.'};
 });
}
