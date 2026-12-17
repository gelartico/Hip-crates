import { useEffect } from 'react';
import { ArrowRight, Printer } from 'lucide-react';
import type { topic04 } from '../data/drafts/topic04';

const cards = [
  {
    name:'NAC · Urgencias',
    finding:'Síntomas iniciados en casa y consolidación basal derecha con broncograma. El esputo no confirma el agente.',
    alternatives:'El apartado 6.2 también enumera ampicilina-sulbactam con macrólido, fluoroquinolona respiratoria en monoterapia o betalactámico con doxiciclina. Revisar en qué perfiles se admitirían.',
    pending:'¿El pase justifica el supuesto de ingreso no grave y aclara el riesgo de MRSA? Dejar fuera el intervalo controvertido de ceftriaxona (M 66).',
  },
  {
    name:'NAH · Sala',
    finding:'Inicio al cuarto día, sin síntomas al ingreso ni ventilación invasiva. Revisar exposición IV en 90 días, shock y prevalencia local.',
    alternatives:'Valorar como equivalentes las monoterapias IV de § 7.5 según el protocolo local. La opción actual evalúa amplitud del esquema, sin exigir una molécula.',
    pending:'Validar si los datos bastan para clasificar el riesgo. La discrepancia sobre anaerobios en macroaspiración queda abierta (§§ 6.3 y 7.6, M 111).',
  },
  {
    name:'NAV · UCI',
    finding:'Tras 96 h de ventilación, aparecen secreciones purulentas y una opacidad nueva. Aspirado endotraqueal previo al cambio terapéutico de 2 × 10⁶ UFC/mL.',
    alternatives:'Valorar «supera el corte del aspirado» o «recuento compatible en este contexto». No trasladar los cortes del lavado o del cepillado al aspirado.',
    pending:'Confirmar técnica, unidades y corte local frente a § 7.4 (M 86–87). El recuento aislado no decide el tratamiento. No se usa la unidad discutida de vancomicina (M 105).',
  },
];

const checks = [
  'Verificar que los hallazgos se descubren jugando y que la respuesta no aparece antes de entregar.',
  'Confirmar la decisión clave, su justificación y las alternativas admisibles para cada escenario.',
  'Probar los tres resultados y comprobar que una hipótesis escrita no sustituye la acción registrada.',
  'Documentar discrepancias, cotejar el protocolo local y revisar la NAC original por separado.',
  'Registrar por misión la decisión docente, fecha y responsable antes de habilitarla.',
];

export function Teacher({bank}: {bank:ReturnType<typeof topic04>}) {
  useEffect(() => {
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);
  return <div className="station-frame game"><main className="report launch teacher">
    <small>Hipócrates · 04 · Solo revisión docente</small>
    <h1>Neumonía</h1>
    <p>Elige una guardia. En Ordenar, consulta el informe y registra una conducta. Para probar «sin responder», entrega sin indicar ninguna.</p>
    <nav>{bank.map(({patient,scene},i) =>
      <a className="option" key={patient.id} href={'?revision=04-'+(i+1)}>
        <span>{cards[i].name}<small>{scene.difficulty}</small></span><ArrowRight/>
      </a>)}</nav>
    <button onClick={() => window.print()}><Printer size={18}/> Imprimir fichas y checklist</button>
    <h2>Fichas para la revisión</h2>
    <p>Fuente · 04 – Neumonía (NAC, NAH y NAV). M indica la diapositiva en Modificaciones. Solo se evalúa la conducta elegida. Las alternativas son propuestas para revisión, sin crédito automático.</p>
    {bank.map(({patient,scene},i) => {
      const card = cards[i];
      return <section id={patient.id} key={patient.id}>
        <small>{scene.evidence}</small>
        <h2>{card.name}</h2>
        <p><b>Hallazgo</b> · {card.finding}</p>
        <p><b>Decisión provisional</b> · {patient.expectedActions[0].name}. {patient.expectedActions[0].rationale}</p>
        <p><b>Alternativas</b> · {card.alternatives}</p>
        <p><b>Por validar</b> · {card.pending}</p>
        <a href={'?revision=04-'+(i+1)}>Jugar esta misión <ArrowRight size={16}/></a>
      </section>;
    })}
    <section>
      <small>Revisión independiente · Juego vigente</small>
      <h2>NAC original</h2>
      <p><b>Rúbrica</b> · Cada una de las tres acciones vale un tercio. Revisar ponderación, obligatoriedad, meta de oxígeno, pauta de paracetamol, plazo de cuatro horas, cobertura y alternativas. El juego no verifica el plazo. No deducir prescripciones de los criterios de estabilidad de § 6.4.</p>
      <p><b>Monitor</b> · Validar los valores fijados por el juego, el tiempo hasta el cambio y el efecto del orden de administración. Son supuestos de simulación pendientes de respaldo.</p>
      <ul>
        <li>Oxígeno · SpO₂ 96 %, FR 20.</li>
        <li>Antibiótico · temperatura 37,4 °C, FC 88.</li>
        <li>Paracetamol · temperatura 37,1 °C, dolor 2/10.</li>
        <li>Alta prematura · SpO₂ 84 %, FR 34, FC 125. Revisar también la penalización.</li>
      </ul>
      <p>Revisar la atribución del germen sin confirmación microbiológica. La revisión 04 no aplica estos cambios del monitor.</p>
    </section>
    <section>
      <h2>Checklist de aprobación</h2>
      <p>Imprime una copia por misión. Las marcas son locales y no habilitan contenido.</p>
      {checks.map(check => <label key={check}><input type="checkbox"/>{check}</label>)}
      <p>Misión __________ · Fecha __________ · Docente ______________</p>
      <p>□ Aprobada &nbsp; □ Requiere cambios &nbsp; □ Pendiente</p>
    </section>
  </main></div>;
}
