// Print offline. Never put the export under public/, dist/ or a preview URL.
import {readFileSync} from 'node:fs';
import {bank} from '../pilot/bank';
import {faculty} from '../pilot/engine';
const css=`
@page{size:A4;margin:14mm 15mm}
*{box-sizing:border-box}body{margin:0;background:#f4f4eb;color:#173936;font:14px/1.38 system-ui}
main{max-width:815px;margin:auto}section{padding:28px;background:white;margin:12px 0}
header,footer,small{font-weight:700;color:#006556;letter-spacing:.04em;font-size:.9em}
header{border-top:5px solid #006556;padding-top:10px}footer{margin-top:12px;border-top:1px solid #afc9bf;padding:10px 0}
h1{font: bold 2.05em Georgia;margin:12px 0}h2{font-size:1.18em;margin:12px 0 4px;color:#006556}
p{margin:.35em 0}aside{padding:10px;background:#eef7f1;border-left:4px solid #387e73;margin:8px 0}
div{padding:5px 0;border-bottom:1px solid #dae5df;break-inside:avoid}
span{display:block;color:#526456}i{color:#905024}a{color:#005c50}
img{float:right;max-width:37%;max-height:175px;margin:6px 0 10px 16px}
.clear{clear:both}b{font-weight:650}
@media print{body{background:white;font:8.7pt/1.23 Arial}section{padding:0;margin:0;break-before:page}section:first-child{break-before:auto}}
`;
console.log(`<!doctype html><html lang="es"><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"><title>Hipócrates · Cuaderno de revisión</title><style>${css}</style><main>`);
for(const c of bank){
 const r=faculty(c);
 const header=`<header>HIPÓCRATES &nbsp; / &nbsp; USO DOCENTE &nbsp; · &nbsp; ${c.id} &nbsp; · &nbsp; ${r.version} &nbsp; · &nbsp; ${c.system} / ${c.level}</header>`;
 const scale=c.scale?'<p>qSOFA incompleto. Se conocen FR y PAS. No consta el estado mental. No puntúa ni indica una conducta. <a href="https://doi.org/10.1001/jama.2016.0287">Sepsis-3, 2016 · recuadro 4</a></p>':'';
 const extra=c.id==='SIN-02'?'<p>Complementos · <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC11067441/">AHA 2024 · hipotensión ortostática y medicación</a> · <a href="https://www.nice.org.uk/guidance/ng249/chapter/Recommendations">NICE NG249, 2025 · prevención de caídas</a></p>':'';
 console.log(`<section>${header}<h1>${c.card.title}</h1><p>${c.goal}</p>
 <aside><b>${c.card.patient}</b> · ${c.card.complaint}<br>${c.card.speaker} · «${c.card.opening}»</aside>
 <h2>Entrevista autorizada</h2>
 ${r.facts.map(f=>`<div><b>${f.prompt}</b> &nbsp; ${f.reply} <small>· ${({'+':'Positivo','-':'Negado','±':'Mixto'})[f.polarity]}</small></div>`).join('')}
 <p>${c.unknown} Desconocido y negado son respuestas diferentes.</p>
 <h2>Exploración y resultados de la viñeta</h2>
 ${r.exam.map(e=>`<p><b>${e.label}</b> · ${e.finding}</p>`).join('')}
 ${r.studies.map(s=>`<div>${s.image?`<img alt="Imagen simulada" src="${s.image.src.startsWith('data:')?s.image.src:'data:image/png;base64,'+readFileSync('public'+s.image.src).toString('base64')}">`:''}
 <b>${s.label}</b> · ${s.report} <span>${s.image?'Imagen simulada · '+s.image.source:'Solo informe'}${s.needs?' · Requiere revisar '+r.studies.find(t=>t.id===s.needs)?.label:''}</span></div>`).join('')}
 ${c.imaging?'<p>'+c.imaging+' Solicitud sin resultado documentado y sin crédito · '+c.card.optional+'</p>':''}
 ${scale}<h2 class="clear">Interpretaciones a contrastar</h2>
 <p>${c.interpretation.options.join(' / ')}.</p>
 <h2>Devolución y límites</h2><p>${r.outcome}</p><p><b>Examen oral</b> · ${r.pearl}</p>
 <aside><b>Por validar</b> · ${r.conflict}</aside>
 <p>${r.source} · <a href="${r.guide[1]}">${r.guide[0]}</a></p>${extra}
 <footer>Paciente ficticio · Propuesta sin aprobación v2 · Sin uso asistencial</footer></section>
 <section>${header}<h1>Rúbrica propuesta · 100 puntos</h1>
 <p>Solo se acredita una vez cada criterio. Las alternativas del mismo criterio son equivalentes. Pedir un estudio no acredita su lectura. La hipótesis no ejecuta medidas.</p>
 ${r.groups.map(g=>`<h2>${g.title} · ${g.max} puntos</h2>${g.items.map(i=>`<div><b>${i.points} · ${i.title}</b> — ${i.why}${i.options.length?`<span>Acepta · ${i.options.join(' / ')}</span>`:''}</div>`).join('')}`).join('')}
 <p>Fuentes de los criterios · ${r.source} · ${r.guide[0]}. Ponderación didáctica por validar.</p>
 ${Object.entries(c.requires).map(([id,t])=>'<p>Para «'+c.measures[id]+'» revisar '+c.studies.find(s=>s.id===t)?.label+'</p>').join('')}
 <h2>Errores para discutir, sin descuento adicional</h2>
 ${Object.entries(c.critical).map(([k,v])=>`<p><b>${c.measures[k]}</b> · ${v}</p>`).join('')}
 <p>Las acciones incompatibles exigen corregir primero el registro. No se modelan dosis ni evolución fisiológica sin una fuente validada.</p>
 <footer>□ Hechos y fuentes &nbsp; □ Alternativas y pesos &nbsp; □ Alertas y omisiones &nbsp; □ Recursos<br>
 Decisión docente ________________________ &nbsp; Fecha ______________ &nbsp; Firma ______________</footer></section>`);
}
console.log('</main></html>');
