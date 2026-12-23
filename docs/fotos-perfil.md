# Fotos de perfil

## Alcance de la revisión

En la vista previa de `preview/fotos-perfil` entra como invitado y abre Perfil. El recorte se conserva en memoria solo mientras se ve esa pantalla. Vite excluye la conexión a Supabase de esa rama y la ruta de servidor rechaza peticiones en los despliegues de vista previa. Para comprobar cuentas y permisos se usa una pila local separada.

## Instalación después de la aprobación

1. En una instancia de prueba con Auth, Storage y las dos migraciones anteriores, ejecutar `20261223000100_profile_photos.sql`. La transacción crea un bucket nuevo, privado y limitado a JPEG de hasta 100 000 bytes. Si ya existe ese nombre se cancela la transacción para no reutilizar un bucket desconocido.
2. Mantener las variables públicas de cuentas del mismo proyecto. Configurar **solo en el servidor** `SUPABASE_SERVICE_ROLE_KEY` con la clave de servidor de ese entorno, nunca en una variable VITE, en el repositorio o en el navegador. La ruta Node `/api/photo` funciona en Express y como función de Vercel. No requiere un proveedor de procesamiento de imágenes. Revisar las cuotas gratuitas de almacenamiento, transferencia y funciones antes de ampliar el piloto.
3. Comprobar con dos cuentas descartables que el segundo participante recibe el icono hasta que exista permiso, que un reemplazo requiere permiso nuevo y que al borrar una cuenta ya no queda el objeto. Mantener el esquema `hip_private` fuera de la API. No modificar las reglas de participación ni habilitar acceso público al bucket.
4. Tras la aprobación, desplegar la migración antes del cliente. Los perfiles antiguos conservan los seis iconos, con revisión nula y consentimiento desactivado. La aplicación nueva omite las opciones de foto si no encuentra las columnas nuevas. La versión anterior sigue usando las mismas firmas de perfil y ranking. Si una cuenta tiene foto, debe eliminarla con el cliente nuevo antes de usar el borrado de cuenta antiguo.

## Privacidad y recuperación

- El selector local comprueba la firma y decodifica con el navegador. JPEG, PNG y WebP están previstos en las plataformas modernas. HEIC, HEIF y AVIF requieren soporte nativo. Se admiten originales de hasta 20 MB y 50 megapíxeles. El original y su nombre permanecen en el dispositivo.
- El usuario mueve la imagen, ajusta el zoom y confirma. El lienzo genera un cuadrado de hasta 256 píxeles por lado. Antes de escribirlo, el servidor vuelve a decodificarlo y reconstruye el JPEG desde los píxeles sin comentarios ni EXIF.
- PostgREST valida el JWT y la función de sesión existente comprueba que siga activa. RLS limita la lectura directa al propio archivo. Solo la función de servidor puede escribir el objeto fijo por cuenta. No hay URLs públicas ni enlaces firmados en el ranking. El navegador recibe los bytes con `private, no-store`, tras comprobar la clasificación y el consentimiento vigente. Retirar el permiso impide nuevas lecturas. No puede borrar copias que otras personas ya hayan visto o conservado.
- Las fotos se guardan al confirmar el recorte. El permiso se aplica en su propio control. Cambiar de foto o salir de la competición lo desactiva. El perfil conserva su icono de respaldo.
- El bloqueo por cuenta protege sustituciones concurrentes. Un cambio con revisión desactualizada se rechaza. Tras una interrupción, recargar el perfil y volver a intentar. Si la función se interrumpe durante una escritura, el bloqueo vence a los dos minutos. La foto permanece privada hasta obtener permiso de nuevo.
- La eliminación pasa por la API de Storage antes de borrar la cuenta. La función de borrado comprueba que no quede objeto ni escritura en curso. No borrar filas de `storage.objects` por SQL.

## Pruebas locales

Usar únicamente credenciales locales descartables. Con Auth de prueba, correo autoconfirmado, la aplicación y su función en `127.0.0.1:4170`, definir `TEST_SUPABASE_URL` de loopback, `TEST_ANON_KEY`, las variables locales de cuentas y la clave de servidor local en el entorno del proceso.

- `node tests/photos.mjs` comprueba dos cuentas, archivos inválidos, aislamiento directo, consentimiento y revocación, reemplazo, borrado y conservación de XP.
- `python tests/photo_ui.py` usa Playwright y Pillow con una imagen sintética. Prueba el editor, una desconexión, la compresión, la recarga, el ranking y el borrado de cuenta. Para probar solo el recorte efímero, definir `PHOTO_DEMO_URL` con la dirección de la vista previa.
- Repetir las pruebas de [cuentas](cuentas.md) y la batería de guardias de estudiantes.
