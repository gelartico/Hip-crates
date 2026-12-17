# Respiratorio · 04 · Revisión clínica

**Estado de la tanda** · borrador. Tres misiones en total. La primera reutiliza la paciente de la guardia ya integrada en 168c9c0. Las otras dos son borradores nuevos. Todas las personas, los tiempos concretos, constantes y resultados de los escenarios son simulados. No son umbrales terapéuticos ni evoluciones predichas.

## Cómo revisar sin publicar

En la vista previa protegida de esta rama, abrir `/?revision=04`. Se necesita acceso previo en Vercel. El panel contiene los tres accesos directos y las fichas imprimibles. Los enlaces de revisión abren Recibir paciente. La raíz muestra el recorrido estudiantil con una sola guardia habilitada. Los controles del checklist no guardan ni publican decisiones.

Para reproducir las nueve partidas automatizadas localmente, ejecutar `npm run build -- --mode revision`, servir ese build con `NODE_ENV=production npm start` y ejecutar `python3 tests/topic04.py` con Playwright y WebKit. En Vercel solo se incluye el banco si el entorno es preview y la rama es borrador/banco-respiratorio-04. La compilación normal excluye tanto el panel como los datos de revisión.

La selección es explícita y queda fuera del catálogo. El modo de revisión usa el formato ClinicalCase, el catálogo de órdenes y evaluateCase. Las preguntas libres se resuelven localmente con los datos del pase, sin enviar borradores a Gemini. Si falta información, se indica. Los estudios muestran informes ya disponibles. Ninguna orden de revisión simula tiempos, costes, dosis, daños ni cambios de constantes.

## Fuentes y criterio de lectura

- **A** · 04 - Neumonía (NAC, NAH y NAV). Referencias por sección del cuerpo del documento.
- **M** · 04 - Neumonía (NAC, NAH y NAV) (Modificaciones). Registro de observaciones por diapositiva. Documenta correcciones e incertidumbres del mismo tema. No es otro protocolo ni reemplaza A.
- **J** · Misión existente caso_resp_001. Solo se reutilizan datos del escenario. El motor habitual conserva su rúbrica previa. Esa rúbrica no queda validada por esta revisión.

## 01 · Urgencias · Inicial · /?revision=04-1

Paciente ficticia de 34 años con fiebre, tos y dolor pleurítico. El reto es pasar del síndrome a una estrategia inicial para ingreso en sala general. La entrevista descubre el comienzo domiciliario. El examen y la radiografía localizan la consolidación.

| Elemento | Respaldo y decisión de diseño |
|---|---|
| Hipótesis y desenlace | A §§ 2.1, 4.1–4.2 y J. NAC lobar derecha. Sin atribuir un germen por el aspecto del esputo. |
| standard · único criterio provisional | A § 6.2, hospitalizado en sala no grave. Se registra la combinación de betalactámico y macrólido. Es una opción entre las presentadas, no el único régimen posible. |
| extended · distractor | A § 6.3. Añadir cobertura anti-MRSA rutinaria sin riesgo documentado no recibe crédito. |
| Plan final | A § 6.4. Revisar estabilidad. Hipótesis y plan son texto de reflexión sin puntos. |

**Para revisión clínica de J** · A § 6.4 describe estabilidad, no una prescripción de oxígeno ni la meta de J. A no sustenta la pauta de paracetamol, las variaciones numéricas del monitor, la penalización por alta o el plazo obligatorio de cuatro horas. No se aplican ni puntúan en el banco 04. No importar intervalos dudosos de ceftriaxona (A § 6.2 y M 66). Revisar estos elementos antes de sustituir la rúbrica habitual.

## 02 · Sala · Intermedia · /?revision=04-2

Paciente ficticia de 73 años con tos y fiebre durante una internación. El reto es distinguir lugar de adquisición de riesgo de resistencia. La entrevista revela cuatro días de ingreso sin síntomas iniciales ni intubación. Se pueden consultar el infiltrado, los antecedentes y los datos de la sala.

| Elemento | Respaldo y decisión de diseño |
|---|---|
| Hipótesis y desenlace | A §§ 2.1 y 4.1–4.2. NAH sin ventilación invasiva, comienzo tras al menos 48 h y sin indicios de incubación al ingreso. |
| local · información previa | A § 7.2. Sin exposición IV en 90 días, shock ni alta prevalencia señalada por la unidad. |
| single · único criterio provisional | A §§ 7.5–7.6. Se selecciona monoterapia bactericida IV en el escenario sin riesgo de multirresistencia. |
| combined · distractor | A §§ 7.2 y 7.5. La cobertura combinada corresponde al perfil de riesgo que no se documenta aquí. |
| Plan final | A § 7.5. Contrastar la elección con la epidemiología local. Sin puntos. |

## 03 · UCI · Avanzada · /?revision=04-3

Paciente ficticia de 61 años con fiebre y secreciones por el tubo. Enfermería aporta la cronología y el momento de muestreo. El reto es interpretar un recuento según la técnica, junto con la imagen y la clínica.

| Elemento | Respaldo y decisión de diseño |
|---|---|
| Hipótesis y desenlace | A §§ 2.1, 4.2 y 7.1. NAV como hipótesis de trabajo tras 96 h de ventilación invasiva, opacidad nueva y secreciones. El cultivo aislado no determina todo el diagnóstico. |
| sample · información previa | A § 7.4 y M 86–87. Aspirado obtenido antes de modificar el tratamiento. La repetición se cuenta una sola vez. |
| above · único criterio provisional | A § 7.4. El valor ficticio de 2 × 10⁶ UFC/mL alcanza el umbral del aspirado de 10⁶ de este apunte. |
| below · distractor | A § 7.4. No está por debajo del umbral de la técnica empleada. Sin extrapolarlo a otras muestras. |
| Plan final | A §§ 7.3–7.4. Revisar microbiología y tratamiento o medidas preventivas. Sin puntos. |

## Límites para la revisión

Cada intento permite una elección excluyente tras consultar el informe de referencia. Esto es una regla didáctica, sin implicar que deba retrasarse un tratamiento. El cierre muestra decisión acertada, no acertada o sin responder. El motor conserva el porcentaje técnico en data-score de la decisión y distingue la ausencia de respuesta mediante el registro de acciones. Consultar un estudio, escribir una hipótesis y declarar un plan no añaden puntos. El desenlace es una síntesis diagnóstica. No se adjudica curación, deterioro o muerte.

Pendientes de revisión y excluidos de las decisiones calificadas: datos pronósticos dudosos (M 59), intervalo de ceftriaxona (M 66), unidad del valle de vancomicina (M 105), fragmento incompleto (M 108) y discrepancia sobre anaerobios (A §§ 6.3 y 7.6, M 111). Las diapositivas 112–116 no aportan texto al apunte. Confirmar la adecuación de los umbrales y la epidemiología local antes de integrar.
