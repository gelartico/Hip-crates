# Panel docente · 08, 37 y 51

Nueve viñetas ficticias aportadas para revisión. Cada ficha del panel reúne la sección, el criterio esperado, un plan equivalente, su justificación y lo que se excluye del juicio. Se consultaron los tres originales y sus documentos de Modificaciones. Las cifras clínicas son datos del escenario.

- **08** · El algoritmo de § 2.2 se reconstruye en Modificaciones 4–8. Para SIN-01 y SIN-02 se cotejaron prevención y revisión farmacológica con las diapositivas oficiales de [ESC 2018](https://www.escardio.org/guidelines/clinical-practice-guidelines/all-esc-practice-guidelines/syncope/). En SIN-03 revisar el circuito urgente ante riesgo pese a ECG no concluyente.
- **37** · Se cotejó el manejo de §§ 6.5 y 7.4 con el [resumen oficial ACG 2024](https://webfiles.gi.org/links/journals/AJG-Clinical-Guidelines-Highlights-Acute-Pancreatitis-2024-FINAL.pdf). En PAN-02 se excluye el intervalo discrepante. Las modificaciones de escalas, ilustraciones y mecanismos no aportan condiciones de puntuación.
- **51** · La clasificación y la evaluación inicial proceden de §§ 4–9. Modificaciones señala umbrales divergentes de saturación y temperatura, excluidos de la decisión. Los sitios editoriales no permitieron leer las dos guías completas. Se comprobaron los registros bibliográficos y el contraste se hizo mediante [revisión de la actualización 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13832830/), [manejo agudo de hemorragia](https://pmc.ncbi.nlm.nih.gov/articles/PMC12857004/) y [reversión en hemorragia asociada a anticoagulación](https://pmc.ncbi.nlm.nih.gov/articles/PMC13055736/). Cotejar con las guías completas y el protocolo local antes de aprobar. La evaluación exige activar o valorar, sin afirmar elegibilidad ni prescribir un reversor.

## Prueba reproducible

- Compilar con `npm run build -- --mode docente --outDir dist-review` y servir en 4102. Ejecutar `python tests/faculty.py` con Playwright WebKit. BASE_URL permite dirigir la prueba a la vista previa.
- Compilar estudiantes con `npm run build` y ejecutar `node --import tsx tests/student_bundle.ts`. El panel requiere la rama de revisión en Vercel Preview. Las rutas por sí solas no activan borradores.
