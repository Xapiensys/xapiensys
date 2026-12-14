# Producción desde Guion

## Preparar la laptop Windows

1. Instala Node.js 22 o posterior, FFmpeg completo con libass, ffprobe y una voz española de escritorio compatible con System.Speech. Comprueba que estén disponibles para tu usuario. Reserva al menos 5 GB libres por proyecto largo.
2. Instala Claude Code nativo y Codex CLI actualizado. Inicia sesión con las suscripciones de Claude y ChatGPT. Desactiva las claves de API y el consumo adicional de pago en ambas cuentas. El modo conjunto envía el guion a ambos proveedores y consume cuota. Usa únicamente material autorizado y una carpeta privada sin sincronización automática.
3. Descomprime el paquete y abre Iniciar.cmd. El lanzador comprueba el codificador NVIDIA mediante un fotograma de prueba. Si falla, usa la CPU. También puedes descargar solo el motor desde Guion y ejecutar `node motor-xapiensys.mjs --duo` en su carpeta. Añade `--nvenc` para pedir NVIDIA. Sin `--duo` se admiten solo pruebas locales.
4. Conserva la consola abierta y evita que Windows se suspenda. El motor procesa solicitudes pendientes al arrancar. Solo una instancia por equipo. El puerto local 47638 evita duplicados y no recibe órdenes.

## Producir

En Chrome o Edge de esa laptop abre el tablero privado de Contenido, entra al proyecto y elige una versión con texto guardado. Si está cerrado, usa la definitiva. Conecta la carpeta **produccion** que muestra el motor. El permiso permite al sitio leer y escribir en la carpeta completa. No selecciones Descargas, tu perfil ni una unidad entera. Repite la conexión si recargas la página.

Prueba primero un párrafo con «Prueba local sin IA». Desmarca la casilla y pulsa «Producir con Claude + Codex» para enviar el guion completo. Límite de 20 000 caracteres y 150 escenas. Separa ideas con líneas en blanco. Las acotaciones en líneas independientes del tipo `(En pantalla: ...)` se omiten en la voz. Escribe únicamente narración en los demás párrafos.

Los dos agentes reciben lotes de hasta 24 fragmentos con apertura, cierre y contexto vecino. Claude crea titulares y Codex asigna uno de tres movimientos gráficos por escena. El motor valida ambas respuestas, sintetiza voz, estima los tiempos de subtítulos por longitud y monta los clips con FFmpeg. Comprueba resolución, audio y duración. La revisión editorial, la sincronía fina, las demostraciones de pantalla y el diseño sonoro quedan a cargo del equipo. Este flujo no ejecuta las composiciones Remotion del estudio avanzado.

## Entrega y recuperación

Vuelve a la misma versión, título, texto, modo y carpeta para reproducir o descargar el MP4. El tablero sincroniza el guion. El MP4, los planes y el progreso quedan en la laptop, dentro de media-workspace/produccion. El motor no sube el video a la web ni a redes. Copia el MP4 manualmente si necesitas verlo desde otra PC.

Si se cierra el motor, reinícialo. Si indica error, resuelve la causa y pulsa Reintentar. Se conservan los lotes válidos y los clips completos. Ante un fallo NVIDIA, reinicia sin --nvenc. Para detener la cola cierra la consola. Antes de reiniciar puedes retirar las solicitudes pendientes terminadas en .job.json. No modifiques los archivos mientras el motor esté activo.
