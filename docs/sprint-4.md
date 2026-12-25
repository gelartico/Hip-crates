# Hipócrates · Expansión clínica en revisión

Base efbfb0ed5425101f5d3e00a4a62fcaab44c6ff61, con a5d6a3f y eb175a3 en su historial. Rama preview/expansion-clinica. La rama de revisión no se debe promover como compilación pública.

## Fronteras de uso

- Estudiantes. El catálogo usa exclusivamente las 16 v1. La liga, el desafío diario, los relevos, el historial y los XP conservan las reglas anteriores. El buscador cruza títulos y familias temáticas, sin sugerir la solución. Los años son una orientación editorial por dificultad (3.º, 4.º y 5.º en adelante), pendiente de validación curricular. Para los filtros, jugado significa que hubo al menos una conducta, completado que alguna vez llegó al 100 %, por reforzar que ningún intento con conducta llegó al 100 %. Los invitados utilizan solo la práctica guardada en ese navegador.
- Cuentas de prueba. Compilar con modo local-accounts y salida build/account usando el servidor descartable de scripts/disposable.ts. Requiere el host de loopback de QA. La clave administrativa solo la necesita el proceso servidor local. Usar correo ficticio y clave de prueba. Sin OAuth real en este modo.
- Revisión. Preview protegida de la rama de expansión en el proyecto identificado, o modo pilot con pilot/local.ts local. Se procesan eventos con token autenticado de intento, sin escritura en la liga. La API del piloto no acepta puntajes. La ruta de persistencia de QA solo admite los cuatro originales. Las nueve viñetas nuevas se prueban sin persistencia. En la rama anterior de revisión el servidor sigue limitando a cuatro el menú y el inicio. El cliente desconoce las rúbricas hasta la entrega.
- Fuera de la lista explícita de compilaciones, el cliente queda sin conexión y el endpoint docente se cierra. Las páginas legales son HTML independiente. Comprobar contenido servido y rechazo de acceso anónimo a los pilotos después de cada despliegue y antes de entregar un acceso.
- Reporte disponible en recepción, ficha o resultado. La persona revisa y copia, descarga o comparte el texto por su cuenta. No hay correo configurado ni envío automático. Los pilotos usan un código neutro antes de la entrega. No publicar el cuaderno de revisión en public ni en dist.

## Fundamento y límites

Los casos son construcciones didácticas ficticias. El índice registra las versiones por fecha de modificación. Para exportar las fichas sin conexión, ejecutar `node --import tsx scripts/fichas-v2.ts > ../revision.html` e imprimir en A4. El documento incluye sección, hallazgos, decisiones aceptadas, conflictos y lista de aprobación. Las cifras de ponderación son propuestas de diseño. No proceden de una guía clínica. Cada fila hereda el par de fuentes y secciones de su escenario. Los 20/15/20/20/25 puntos no se convierten en XP. Equivalencias explícitas, sin calificación automática de respuestas abiertas no reconocidas.

El identificador de hecho se interpreta dentro de su caso. Un duplicado, una respuesta ausente o una asociación inválida impiden cargar el banco. Los antecedentes sin documentar siguen desconocidos. El monitor solo transcribe datos registrados o hallazgos ya obtenidos. En las nueve viñetas no se asignan cifras ausentes, intervalos, dosis ni cambios fisiológicos artificiales. La troponina es una observación cualitativa contra el percentil del ensayo. No convertirla a una concentración. Las solicitudes sin informe no acreditan puntos. No se aplica una deducción por errores críticos sin validación de docentes.

- Coronarias. [NICE CG95](https://www.nice.org.uk/guidance/cg95/chapter/Recommendations), [NG185](https://www.nice.org.uk/guidance/ng185/chapter/Recommendations) y [Manual MSD, compromiso derecho](https://www.merckmanuals.com/professional/cardiovascular-disorders/coronary-artery-disease/acute-myocardial-infarction-mi). Revisar ST, urgencia y alternativas locales. No se califican ventanas ni umbrales en disputa.
- Hemorragia alta. [NICE CG141](https://www.nice.org.uk/guidance/cg141/chapter/Recommendations) y [ESGE, actualización 2021](https://www.esge.com/assets/downloads/pdfs/guidelines/2021_a_1369_5274.pdf). Separar la supresión ácida previa al estudio, el riesgo de la lesión y la secuencia en recurrencia. Validar circuito local y alternativas por disponibilidad.
- Cefaleas. [NICE CG150](https://www.nice.org.uk/guidance/cg150/chapter/Recommendations), [ENLS, 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4791176/) y [consenso de punción lumbar, 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5454085/). Validar criterios incompletos, urgencias oculares y seguridad en efecto de masa. No inferir histología.

Las cuatro imágenes aprobadas se mantienen. pilot/tracings.ts produce cuatro fragmentos originales para revisar junto a los informes. Morfología P-QRS-T de componentes gaussianos y plataforma ST en fase normalizada, elevación V3–V5, descenso V4–V6, elevación II/III/aVF mayor en III y V4R elevada. Sin calibración diagnóstica, frecuencia o voltajes atribuidos al paciente. Validar forma, derivaciones y coherencia antes de cualquier habilitación. Para endoscopia faltan recursos concordantes con base limpia, sangrado activo y fallo de hemostasia. Para TC faltan material validado y lateralización. Vista de informe únicamente. No se añadieron estudios para justificar imágenes.

## Google y confianza

Según [verificación de marca](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification), [políticas OAuth](https://developers.google.com/identity/protocols/oauth2/policies) y [guía del botón](https://developers.google.com/identity/branding-guidelines), comprobar una portada pública sin inicio de sesión obligatorio, descripción de la finalidad y del uso de datos, enlaces legales accesibles bajo el mismo dominio y coincidencia de nombre, marca y correo de soporte. Revisar el botón y utilizar los recursos oficiales de Google. Limitar acceso a identidad básica y revisar los ámbitos efectivos en la consola. La revisión de marca y la de permisos sensibles son procesos distintos.

Mantener la dirección hipocrates-app-gray.vercel.app. vercel.app está en la [lista de sufijos públicos](https://publicsuffix.org/list/public_suffix_list.dat). Verificar la propiedad del subdominio en Search Console y la aceptación por Google del dominio autorizado y del retorno de Supabase. La disponibilidad de HTTPS no certifica propiedad. Si Google rechaza el subdominio, detener la activación y revisar opciones con el titular. No cambiar callbacks ni comprar dominio. Faltan responsable, contacto, plazos de registros y copias y revisión de privacidad y términos.

## Lista de publicación futura, sujeta a autorización

1. Fijar SHA estudiantil, alias, compilación anterior y configuración sin exportar secretos. Revalidar protección de las vistas docentes. Revisar [cuotas de Supabase](https://supabase.com/pricing) y [límites de Vercel](https://vercel.com/docs/limits) en panel autorizado, incluidos usuarios activos, base, archivos, egreso, funciones y builds. No habilitar planes de pago.
2. Con autorización, respaldar esquema y datos, Auth, perfiles, Storage y archivos privados aparte, cifrados fuera del repositorio. Probar restauración aislada y registrar recuentos y huellas por usuario, intentos y máximos históricos. Reconciliar migraciones ya aplicadas. No reaplicar los scripts base ni importar el piloto.
3. Revisar en clon el delta aditivo, en particular 20261226000100_liga.sql y su inversa. Validar RLS, dos usuarios, borrado, fotos, empates y consentimiento. No cambiar puntos v1 ni temporadas. Aprobar aparte cualquier política de transición a v2.
4. Tras visto bueno técnico, legal y del titular, aplicar solo lo pendiente con ventana de control. Comprobar las mismas huellas y permisos. Validar OAuth, retorno, cierre, foto y revocación con cuentas autorizadas. Probar el artefacto estudiantil de 16 casos con su configuración autorizada antes de conservar el alias vigente. La aprobación clínica es independiente por caso e imagen.
5. Ante un fallo detener escrituras afectadas, devolver el alias al despliegue anterior, conservar las altas posteriores y preferir reversión de código. Exportar primero los cambios de liga si se requiere revertir su esquema. Probar la inversa en copia y comprobar las huellas de nuevo. Restaurar selectivamente desde respaldo verificado solo con autorización y conciliación de escrituras posteriores.

## Prueba presencial pendiente

Invitar a dos o tres estudiantes voluntarios en Safari de iPhone. Usar datos ficticios, sin instrucciones sobre cómo resolver el caso. Observar y registrar bloqueos sin guardar entrevistas.

- [ ] Encontrar el tutorial, omitir o completar, elegir un sistema y comenzar la primera guardia respiratoria acumulativa.
- [ ] Formular una pregunta libre con teclado abierto, cerrarlo, explorar y revisar una imagen ampliada. Comprobar bordes, desplazamiento y regreso.
- [ ] Aplicar varias medidas, revisar lo registrado, entregar y explicar con sus palabras la diferencia entre porcentaje, XP nuevos y puesto.
- [ ] Previsualizar la tarjeta sin identificar a nadie, cancelar o descargar, pausar una guardia completa y continuar. Probar el reporte de error sin enviar datos.
