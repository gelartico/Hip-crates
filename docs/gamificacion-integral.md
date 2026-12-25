# Hipócrates · Liga y progresión de práctica

Rama de revisión sobre eb175a3. Los 16 casos v1 conservan las rúbricas 831a815-v1. Las cuatro guardias docentes permanecen en el piloto v2 sin XP, pendientes de validación clínica. No se necesitan servicios externos nuevos.

## Entornos

| Recorrido | Cómo se genera | Acceso a datos |
| --- | --- | --- |
| Cuentas de prueba | Modo local-accounts, servidor scripts/disposable.ts | Auth, PostgreSQL, PostgREST y Storage locales y descartables. Correo de prueba con autoconfirmación local. No usar datos personales ni contraseñas reales. |
| Práctica v1 en Vercel | Vista de preview/gamificacion-integral | Solo invitado con almacenamiento del navegador. Sin credenciales, liga individual ni acceso a la base real. |
| Piloto v2 | Vista protegida de preview/razonamiento-v2 o modo pilot con su servidor local | Cuatro casos, cliente separado, sin XP ni datos de estudiantes en la vista protegida. |
| Producción y ramas desconocidas de este código | Compilación predeterminada | Sin conexión automática. Para una futura entrega será necesario autorizar expresamente la integración. |

La rama histórica de cuentas conserva su integración únicamente para el proyecto, repositorio y rama permitidos. No se ha usado para las pruebas. Vite no incorpora variables VITE_* heredadas por defecto. La configuración local exige el gateway de prueba en 127.0.0.1 y una clave anónima de ese mismo entorno. La clave de servicio de prueba solo se utiliza en procesos servidor. El proxy del puerto 3000 requiere el entorno privado del propietario. No publicar el proxy ni las herramientas de prueba en Internet.

## Reglas

- Día, mes y año según America/Argentina/Buenos_Aires. La guardia del día rota en orden de catálogo usando el ordinal de la fecha argentina módulo 16. No se usa la velocidad.
- Se conserva cada entrega, incluso vacía. Una entrega con al menos una conducta registrada permite participar en la racha y en la liga. También cuenta una decisión equivocada para estudiar, con el XP de su propia rúbrica. Nunca se premia abrir pantallas.
- El historial conserva el mejor XP por caso de por vida. Cada 300 XP se sube un nivel. Por temporada se suma el mejor XP verificado por caso dentro del período. Una acción repetida o una respuesta perdida usan la secuencia e ID del intento original. El servidor valida sesión, propiedad, opciones y rúbrica. Un disparador bloquea altas fuera del catálogo v1 congelado.
- Los empates comparten puesto mediante rank(). El orden alfabético sirve para presentar la tabla. No se usa eficiencia ni precisión inicial como desempate porque las rúbricas no son homogéneas. No se añadió un período semanal.
- Solo los participantes ven alias y XP individuales. Una fotografía requiere además permiso independiente. Los totales globales de la temporada solo cuentan participantes voluntarios y pares distintos de persona y caso. Sede, universidad y etapa autodeclaradas son filtros de pertenencia actual. La etapa es opcional.
- La insignia de primer pase exige una conducta. Mejora exige superar un resultado previo del mismo caso. Constancia exige tres fechas consecutivas. Al día corresponde a la guardia de hoy. Dominio exige 100 % en cada caso del sistema. Las insignias no se convierten en XP.
- Las recomendaciones priorizan el menor mejor resultado entre casos sin dominar y después casos pendientes. Guardia completa elige un caso por sistema y permite pausar entre casos. La pausa local conserva la lista de identificadores y el índice por jugador. El abandono a mitad de caso reinicia ese caso, sin invalidar los ya entregados. La puntuación nunca procede del almacenamiento local.
- Invitado conserva hasta 64 prácticas con día, ID de caso y criterios cumplidos/totales. Solo en el navegador. No se importan al crear cuenta. La opción de borrado está en Inicio. No se guardan entrevistas. La tarjeta se genera con Canvas en PNG de 1080 × 1920. Solo incluye marca, sistema, rendimiento, racha o práctica y el dominio estudiantil. El enlace compartido es el de Hipócrates, nunca una URL temporal de revisión.

## Migración local y retirada

Usar un entorno Supabase local desechable con las migraciones del Sprint 2. Aplicar supabase/migrations/20261226000100_liga.sql en una transacción. No ejecutar contra un proyecto vinculado. No cambia filas de attempts ni versiones de rúbrica. La columna opcional study_stage queda bajo las políticas RLS propias de students. La tabla privada de elegibilidad tiene RLS y ningún permiso para clientes. La función pública de agregados usa search_path vacío, períodos cerrados y no expone identificadores.

Para volver atrás detener los clientes de esta rama, conservar la etapa declarada si se necesita y ejecutar supabase/rollback/20261226000100_liga.sql solo en el entorno descartable. Restaura la función anterior, elimina las nuevas funciones y el catálogo privado y retira la etapa. El rollback descarta ese campo nuevo. Las partidas y las fotos no se eliminan. Se comprobó la igualdad de todas las filas históricas antes y después de aplicar, revertir y reaplicar la migración.

## Reproducción de pruebas

1. npm ci, npm run lint y npm run build. Compilar además con npm run build -- --mode pilot --outDir build/pilot. Ejecutar cada tests/*.test.tsx con node --import tsx, luego tests/student_bundle.ts y tests/v2/isolation.ts con el mismo intérprete.
2. Para simular la vista de invitado, usar VERCEL=1, VERCEL_ENV=preview y VERCEL_GIT_COMMIT_REF=preview/gamificacion-integral con npm run build -- --outDir build/guest. Ejecutar node tests/s3/isolation.mjs y node tests/v2/cloud.mjs --closed. El control de aislamiento admite las cadenas de prueba FAKE_EXTERNAL_ORIGIN y FAKE_EXTERNAL_KEY como variables VITE de prueba, nunca credenciales reales.
3. Configurar TEST_SUPABASE_URL para el gateway local en http://127.0.0.1:5415 y TEST_ANON_KEY local. Compilar npm run build -- --mode local-accounts --outDir build/account. Para el servidor local suministrar exclusivamente la SUPABASE_SERVICE_ROLE_KEY de prueba. Correr node --import tsx scripts/disposable.ts en 4170, node scripts/privatePreview.mjs en el entorno privado en 3000 y node --import tsx pilot/local.ts en 4193. No incluir secretos en los comandos ni en Git.
4. Ejecutar node tests/accounts.mjs, node tests/photos.mjs, node tests/v2/local.mjs y node tests/s3/league.mjs. Este último requiere el contenedor local hip-db y usa SQL únicamente para situar sus propios intentos de prueba en períodos pasados. Elimina sus usuarios al terminar.
5. Usar Playwright WebKit y Chromium con python tests/s3/play.py y python tests/v2/ui.py. El primero admite CAPTURE para guardar imágenes y GUEST_REVIEW_URL únicamente para invitados. Los recorridos anteriores se prueban con la compilación estudiantil, la revisión del tema 04 y el servidor de cuentas local, según las cabeceras de tests/*.py.

Las pruebas emuladas no verifican el teclado nativo ni el menú de compartir de un dispositivo físico. Las claves de Google y los servicios reales permanecen fuera del ensayo. Se requiere aprobación independiente de las rúbricas v2 y del despliegue final.
