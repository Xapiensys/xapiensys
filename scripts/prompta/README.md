# Prompta 1.0.0

La versión web, el APK y la aplicación portátil de Windows incluyen el mismo asistente. El paquete web se genera desde la distribución autorizada de Prompta (Sites, versión 3). La edición original conserva su acceso independiente. No se suben credenciales ni se envían los textos a servicios externos. Las bibliotecas locales no se sincronizan.

## Reproducir los paquetes

1. Desde la raíz del repositorio, ejecuta `node scripts/prompta/bundle.mjs /ruta/al/dist` con la distribución original de Sites. Para recompilar solo los instalables puedes partir directamente de `public/prompta/index.html`.
2. Prepara en el PATH Android Build Tools 35, JDK 21, Go 1.24, rsrc 0.10.2, ImageMagick y zip. Define ANDROID_JAR con la ruta al android.jar de API 35.
3. Configura PROMPTA_KEYSTORE y PROMPTA_PASSWORD_FILE con las rutas privadas al almacén de firma y al archivo de contraseña. Usa el mismo certificado en las actualizaciones. Mantén su copia de seguridad cifrada fuera del repositorio.
4. Para una nueva versión incrementa versionCode y versionName en el manifiesto. Actualiza los nombres de los archivos en package.sh, la ficha, las pruebas y las cabeceras de Vercel. Conserva los enlaces anteriores que necesiten los clientes.
5. Ejecuta `bash scripts/prompta/package.sh`, comprueba las firmas y prueba en dispositivos físicos. La edición Windows abre la aplicación local en Edge o Chrome. Para distribuir con firma de editor hay que firmar el EXE con un certificado de Windows y actualizar SHA256SUMS.
6. Ejecuta `node --experimental-strip-types --test tests/apps-prompta.mjs`. El sitio debe servir el mismo HTML tras el build. El catálogo muestra los enlaces tras la compra o el acceso VIP. Los archivos publicados pueden compartirse por URL directa.
