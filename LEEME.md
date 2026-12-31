# El estudio de elstudioso — versión con fotos de referencia

Aplicación web para generar clips con Happy Wan mediante la API de Higgsfield.

## Funciones
- Texto a vídeo.
- Animar una foto como primer fotograma (image-to-video).
- Usar varias fotos como referencias visuales (reference-to-video), hasta 50 imágenes según la API.
- Selector de 480p, 720p y 1080p; formato; duración de 2 a 45 segundos.
- Opción de audio, estado de generación, reproductor y descarga.
- Las claves de Higgsfield permanecen en el servidor.

## Configuración en Vercel
1. Sube el contenido de esta carpeta a GitHub e impórtalo en Vercel.
2. En Vercel > Storage, crea y conecta un almacén **Blob** con acceso **público** para los archivos de referencia. Los enlaces deben poder descargarse sin iniciar sesión para que Higgsfield los lea.
3. En Vercel > Settings > Environment Variables configura:
   - `HF_API_KEY_ID`
   - `HF_API_KEY_SECRET`
   - `APP_PASSWORD` (contraseña larga y única)
   - `BLOB_READ_WRITE_TOKEN` (se añade al conectar Blob con el proyecto)
4. Vuelve a desplegar el proyecto.

Instala las dependencias con `npm install` si trabajas localmente.

## Fotos de referencia
- Elige “Vídeo con varias fotos de referencia” y selecciona varias imágenes JPEG, PNG o WebP.
- La aplicación las sube a Vercel Blob y envía sus URL al endpoint `alibaba/happy-wan/reference-to-video`.
- La API de referencia admite hasta 50 URLs de imagen. En el prompt puedes nombrarlas como `@Image1`, `@Image2`, etc., según el orden de selección.
- Para un fotograma inicial fijo, elige “Animar una foto”; esa modalidad utiliza una sola imagen inicial.
- Las fotos se alojan en Blob con URL pública para que el servicio de vídeo pueda descargarlas. No subas fotos privadas, documentos, caras de personas sin permiso ni datos personales. Elimina las fotos del almacén cuando ya no las necesites.

## Importante
- Cada generación puede consumir saldo. Verifica el precio mostrado por Higgsfield antes de generar.
- Los vídeos se guardan en el historial local del navegador; descarga los resultados que quieras conservar.
- No compartas claves API ni la contraseña de la aplicación.
- No se ha ejecutado una generación real de prueba porque requiere las credenciales de tu cuenta.
