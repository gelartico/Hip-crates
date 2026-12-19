# Respiratorio · Tanda 2 · Revisión docente

Base estudiantil 641791b. Las viñetas aportadas definen ingreso, datos de entrevista, resultados, planes y distractores. Las referencias respaldan el razonamiento y no constituyen nuevas órdenes. Los números de Modificaciones (M) son diapositivas. No se infieren tiempos, dosis, resultados terapéuticos ni efectos sobre el monitor.

Cada opción representa un plan integral. Se verifica el ID del último plan registrado en el caso. Si se cambia, queda el historial en el registro. Sin registro, incluso con una hipótesis escrita o una selección pendiente, queda sin responder. Los otros planes registrados quedan como no acertados. Ni la hipótesis ni los estudios suman puntos. Validar esta regla provisional y los equivalentes antes de habilitar cada caso.

## 01 · Enfermedades de la pleura

- **PLE-01** · §§ 1.2, 2.3, 6.1–6.2 y M 4–5. La ortopnea, la ganancia ponderal y la congestión bilateral permiten plantear trasudado. Aceptar descongestión con reevaluación (`volume`) o estudio condicionado a atipia o falta de respuesta (`conditional`). BTS aborda principalmente el derrame unilateral de causa incierta. No extrapolar una obligación de puncionar ambos lados. Validar la estrategia para el bilateral típico y aportar valores renales si se desea interpretarlos. No se califica la pauta histórica del apunte.
- **PLE-02** · §§ 3.1, 6.1–6.2, M 8 y BTS, Pleural infection, drenaje inicial y antibióticos. La ecografía descubre septos y habilita el informe de punción. El pus justifica controlar el foco y tratar la infección sin esperar el cultivo (`drain` o activación urgente `team`). Validar equivalencia del circuito local. Se excluyen los esquemas históricos señalados por M 8.
- **PLE-03** · §§ 1.3, 6.2–6.3, M 14 y BTS, citología y biopsia del derrame unilateral. Recurrencia, exudado y nodularidad con citología negativa justifican derivar para obtener tejido (`tissue` o `scope`). M 14 cuestiona la afirmación histórica de pleuroscopia en desuso. BTS admite biopsia guiada o toracoscópica. Se acredita la derivación, sin puntuar la técnica ni afirmar malignidad. Revisar disponibilidad local.

## 02 · Enfermedad pulmonar intersticial

- **EPI-01** · §§ 3.3, 6, 7, 8 y M 6, 78–79. M 6 aclara la ausencia de capítulo autónomo de fibrosis. ATS/ERS/JRS/ALAT 2022, tabla 3 y figura 10, complementa el patrón basal subpleural con panalización. Revisar causas secundarias e integrar en equipo (`integrate`). Validar la distinción entre patrón NIU y etiología probable. No se califica una etiqueta diagnóstica.
- **EPI-02** · §§ 4.2, 5.2, 7 y caso de antígenos de aves. M 50, 63 y 71 identifica ilustraciones en el material, sin reutilizarlas. ATS/JRS/ALAT 2020, tabla 5 y dominios diagnósticos. Correlacionar temporalidad y TCAR, derivar y evitar de forma temporal el contacto (`avoid` o `assess`). La guía es diagnóstica. Confirmar con el docente el plan de evitación aportado en la viñeta y sus equivalencias. No se puntúa el mosaico aislado.
- **EPI-03** · §§ 5.1, 8.1–8.3. M 1 y 6 aclara el alcance del documento. ACC/AHA/ACCP/HRS 2023, tabla 24 y texto de seguimiento de amiodarona. Correlacionar nueve meses de uso y síntomas nuevos. La guía respalda investigar toxicidad ante síntomas, sin que la TC sea confirmatoria. Validar el circuito de revisión urgente con cardiología y evaluación de causas alternativas (`review`) propuesto por la viñeta. Sin crédito por suspender unilateralmente, elegir un sustituto o pautar corticoides.

## Referencias públicas

[BTS 2023](https://www.brit-thoracic.org.uk/document-library/guidelines/pleural-disease/bts-guideline-for-pleural-disease/) · [Fibrosis 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9851481/) · [Hipersensibilidad 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7397797/) · [Fibrilación auricular 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC11104284/).

## Comprobación

La vista de revisión en Vercel requiere preview y la rama borrador/respiratorio-01-02. En local ejecutar `npm run build -- --mode tanda2 --outDir dist-review`, servir dist-review en 4102 y correr `python tests/batch_two.py` con Playwright WebKit. La compilación habitual con `npm run build` conserva el selector de estudiantes. Para revisar la exclusión ejecutar `node --import tsx tests/student_bundle.ts` tras compilarla.
