# Hipócrates · Piloto de razonamiento 2.0-draft.1

Revisión privada de cuatro viñetas ficticias. Uso educativo exclusivamente. La aprobación del material v1 no cubre las decisiones, los diferenciales, los pesos ni las alertas v2.

## Límites de la versión

- La compilación predeterminada mantiene las 16 guardias y el historial v1. La aplicación piloto solo se genera con el modo local pilot o en Preview de preview/razonamiento-v2. Esta vista no inicializa Supabase ni proporciona una sesión de estudiante. Requiere protección activa de Vercel.
- El servidor adapta las escenas aprobadas a definiciones tipadas en pilot/bank.ts. Cada caso tiene clave interna y versión. Si cambian hechos, orden de preguntas, equivalencias o pesos, revisar el mapeo, conservar la versión anterior y crear una versión nueva. No editar intentos anteriores.
- pilot/engine.ts valida cada evento, dependencias, incompatibilidades y correcciones. La puntuación se recalcula por IDs de intenciones y acciones y por la entrega. El navegador recibe las opciones y solo los hallazgos que pide. Nunca recibe el banco v2. El servidor devuelve la devolución y la rúbrica del caso después de entregar. La ficha completa se genera fuera del sitio.
- El piloto es una práctica con soluciones al final. No es un examen seguro. En la vista previa, el estado autenticado y cifrado caduca a las cuatro horas o al cambiar el despliegue. No contiene respuestas libres. La vista previa sin persistencia permite volver a presentar una instantánea. No usarla para XP. Una conexión interrumpida permite reintentar desde la misma pestaña. Recargar descarta el intento.
- En la prueba autenticada solo se persisten identificadores, versión, fecha y subtotales. Inserción única por intento, propietario verificado por sesión, lecturas con RLS. El registro de un reintento requiere un intento distinto. No hay migración de XP ni lectura del piloto por el ranking. Antes de competir se requiere congelar la rúbrica, controlar la secuencia con estado autoritativo hasta la entrega y aprobar una temporada independiente sin premiar dos veces v1 y v2. Conservar las marcas históricas sin recalcularlas.
- Evaluación de 100 puntos. Anamnesis 20 por hechos pertinentes, examen 6 por sistemas y 9 por interpretación, estudios 20 por lectura y priorización, hipótesis 14 y diferencial 6, manejo acumulativo 25. No se otorga crédito por volumen, selección de estudios sin lectura, duplicados o medidas retiradas. Una equivalencia no reconocida requiere revisión manual. Las alertas son formativas. No se aplica un tope por error crítico ni multa por estudios. La omisión pierde solo el peso correspondiente.
- No hay minutos simulados ni cambios de signos inducidos por fármacos en estas viñetas. Cada evento revela datos en orden, incluidas mediciones del examen y resultados en el monitor. No se infieren dosis, rangos, resultados ni aparatos normales no documentados. Solo hay uno o dos sistemas físicos con hallazgos disponibles. Los distractores de interpretación son opciones de razonamiento y no observaciones nuevas.
- El procesamiento es determinista en el servidor propio. No se envía texto a proveedores externos. El contrato opcional acepta únicamente reordenar temas de una lista cerrada, con tiempo máximo y cupos en memoria por cuenta y sesión. Sin transporte ni claves, sin efecto en la nota. Requeriría límites compartidos entre instancias y nueva revisión de privacidad antes de habilitarse.

## Fuentes y aprobación

Cada ficha identifica la sección de cátedra y sus modificaciones sin copiar el documento ni su enlace. La cifra de laboratorio y el límite de lipasa pertenecen al escenario ficticio. Las opciones de interpretación y pesos son propuestas didácticas.

| Caso | Contraste | Decisión pendiente |
| --- | --- | --- |
| PLE-02 | [BTS 2023](https://doi.org/10.1136/thorax-2022-219784), [Sepsis-3 2016, recuadro 4](https://doi.org/10.1001/jama.2016.0287) | Control del foco y alternativas. Excluir sensibilidades históricas. qSOFA parcial por estado mental desconocido. |
| SIN-02 | [ESC 2018](https://doi.org/10.1093/eurheartj/ehy037), [AHA 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11067441/), [NICE NG249 2025](https://www.nice.org.uk/guidance/ng249/chapter/Recommendations) | Revisión del diurético, no retirada automática. Validar prevención de caídas. |
| PAN-01 | [ACG 2024](https://webfiles.gi.org/links/journals/AJG-Clinical-Guidelines-Highlights-Acute-Pancreatitis-2024-FINAL.pdf) | Conducta biliar condicionada a evolución leve, sin plazos universales de CPRE. |
| ACV-03 | [ESO/EANS 2025](https://doi.org/10.1177/23969873251340815) | Reversión según fármaco y protocolo. Sin objetivos de TA, agente, NIHSS ni Glasgow inferidos. |

Revisar hechos, alternativas, equivalencias, omisiones, pesos e imágenes de cada ficha. Registrar responsable, fecha y versión de aprobación. Una segunda autorización separada es necesaria para desplegar o conectar la base.

## Reproducir en entorno descartable

1. Ejecutar npm ci y npm run lint. Compilar por separado con npm run build y npm run build -- --mode pilot --outDir build/pilot. Ejecutar node --import tsx tests/student_bundle.ts y node --import tsx tests/v2/isolation.ts. Ejecutar cada archivo tests/*.test.tsx con node --import tsx.
2. Solo en un Supabase local desechable con las migraciones v1, aplicar supabase/migrations/20261224000100_pilot_v2.sql. Usar TEST_SUPABASE_URL en 127.0.0.1, TEST_ANON_KEY y SUPABASE_SERVICE_ROLE_KEY locales exclusivamente en los procesos de prueba. Ejecutar node --import tsx pilot/local.ts. Nunca vincular el proyecto remoto.
3. Ejecutar node tests/v2/local.mjs y python tests/v2/ui.py con Playwright WebKit y Chromium. El primero usa dos usuarios locales y los elimina. El segundo recorre el servidor local en 4193 y admite PILOT_URL solo para la vista protegida de revisión.
4. Para exportar las cuatro fichas, ejecutar node --import tsx scripts/fichas-v2.ts > ../fichas.html e imprimir a PDF. Mantener ese archivo fuera del repositorio y del directorio publicado.

## Retirada y rollback

Retirar la vista previa o volver al artefacto v1. La base real nunca recibe esta migración en la fase de revisión. Si se aplicó en un entorno de prueba, detener el servidor piloto. Revocar primero el acceso conservando todas las filas.

```sql
begin;
revoke all on public.pilot_attempts from authenticated, service_role;
revoke execute on function public.pilot_session() from authenticated;
notify pgrst, 'reload schema';
commit;
```

Solo en el entorno descartable, después de comprobar que no hay intentos que conservar, eliminar los objetos nuevos. La operación se aborta si quedan filas.

```sql
begin;
lock table public.pilot_attempts in access exclusive mode;
do $$ begin
  if exists (select 1 from public.pilot_attempts) then
    raise exception 'Conservar intentos v2';
  end if;
end $$;
drop function public.pilot_session();
drop table public.pilot_attempts;
notify pgrst, 'reload schema';
commit;
```
