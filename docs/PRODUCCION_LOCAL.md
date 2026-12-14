# Producción desde Guion

## Preparar la laptop Windows

1. Instala Node.js 22 o posterior, FFmpeg completo con libass, ffprobe y una voz española de escritorio compatible con System.Speech. Comprueba que estén disponibles para tu usuario. Reserva al menos 5 GB libres por proyecto largo.
2. Instala Claude Code nativo y Codex CLI actualizado. Inicia sesión con las suscripciones de Claude y ChatGPT. Desactiva las claves de API y el consumo adicional de pago en ambas cuentas. El modo conjunto envía el guion a ambos proveedores y consume cuota. Usa únicamente material autorizado y una carpeta privada sin sincronización automática.
3. Descomprime el paquete y abre Iniciar.cmd. El lanzador comprueba el codificador NVIDIA mediante un fotograma de prueba. Si falla, usa la CPU. También puedes descargar solo el motor desde Guion y ejecutar `node motor-xapiensys.mjs --duo` en su carpeta. Añade `--nvenc` para pedir NVIDIA. Sin `--duo` se admiten solo pruebas locales.
4. Conserva la consola abierta y evita que Windows se suspenda. El motor procesa solicitudes pendientes al arrancar. Solo una instancia por equipo. El puerto local 47638 evita duplicados y no recibe órdenes.

## Voz neuronal y recursos del paquete

Si quieres usar la voz de la muestra, instala Python 3.12 de 64 bits con su lanzador de Windows y abre Preparar-voz.cmd una vez antes de Iniciar.cmd. Descarga Piper 1.9.1 en un entorno aislado y verifica los dos archivos de la voz mexicana ALD por SHA-256. El [modelo ALD](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_MX/ald/medium/MODEL_CARD) usa un conjunto de datos Unlicense. La síntesis posterior es local. La alternativa integrada es System.Speech. El lanzador comprueba NVIDIA y copia los recursos de ejemplo sin sustituir archivos existentes. Si instalaste la voz después de un render, crea una nueva versión para evitar la caché.

Usa Piloto-60s.txt en un proyecto de prueba. Sus nueve escenas traen locución incluida, por lo que puedes probarlo sin instalar Piper. Guion-prueba.txt es un segundo ejemplo que requiere voz del sistema o Piper. Las etiquetas son opcionales. Los nombres de archivo de produccion/recursos admiten de 1 a 40 letras minúsculas ASCII, dígitos o guiones antes de la extensión. Usa otro nombre al reemplazar un recurso. Los archivos de la laptop permanecen ahí. El guion con las etiquetas se guarda en el tablero. Los agentes reciben la narración sin esas etiquetas.

- Escribe `[musica:ondas]` al principio para incluir ondas.wav. El motor repite la pista si hace falta, atenúa la música con la voz y aplica un fundido final.
- Escribe `[titulo:El total correcto]` en un párrafo para fijar su titular. Los gráficos se generan a 30 fps.
- Usa `[voz:locucion]` para narrar ese párrafo con locucion.wav. Conserva el texto de la narración.
- Usa `[plano:pedido]` para incorporar pedido.mp4 de Remotion u otra toma propia. El motor usa únicamente la imagen y ajusta su velocidad a la duración de la narración. El clip debe incluir los rótulos que quieras conservar. El ajuste admite una relación entre 0,625 y 1,6. Para precisión, exporta el clip con la duración de la voz.
- Cada párrafo con etiquetas debe caber en una escena. Mantén esos párrafos por debajo de 145 caracteres de narración para evitar divisiones.

## Producir

En Chrome o Edge de esa laptop abre el tablero privado de Contenido, entra al proyecto y elige una versión con texto guardado. Si está cerrado, usa la definitiva. Conecta la carpeta **produccion** que muestra el motor. El permiso permite al sitio leer y escribir en la carpeta completa. No selecciones Descargas, tu perfil ni una unidad entera. Repite la conexión si recargas la página.

Prueba primero un párrafo con «Prueba local sin IA». Desmarca la casilla y pulsa «Producir con Claude + Codex» para enviar el guion completo. Límite de 20 000 caracteres y 150 escenas. Separa ideas con líneas en blanco. Las acotaciones en líneas independientes del tipo `(En pantalla: ...)` se omiten en la voz. Escribe únicamente narración en los demás párrafos.

## Dirección y control de recursos

El tablero estima duración a 150 palabras por minuto y espacio mínimo de disco. Los minutos reales dependen de las voces y las pausas. En modo conjunto, cada bloque de hasta ocho escenas usa como máximo una invocación a Claude y otra a Codex. El límite del tablero cuenta procesos de los agentes por intento. No representa tokens, solicitudes internas de cada proveedor ni un límite monetario. Desactiva el consumo adicional en tus cuentas antes de empezar. No se necesitan claves de API para este flujo.

Si el límite no cubre los lotes pendientes, el motor detiene el trabajo antes de consultar. Comprueba ambas sesiones, archivos y espacio antes de enviar el texto. Los agentes reciben el título, los fragmentos, la apertura, el cierre, escenas vecinas y hasta tres decisiones anteriores. Claude propone titulares, énfasis y función narrativa. Codex indica encuadre, ritmo y color. El motor corrige cifras nuevas, énfasis sin respaldo textual y repeticiones inmediatas de encuadre. Mantiene los títulos marcados por ti. Al renderizar un bloque se adelanta la planificación del siguiente.

«Pausar» espera a que termine la operación en curso. Mientras el proyecto está pausado, el motor local y su cola esperan a «Reanudar». En «Ver avances» puedes revisar clips terminados. Si se interrumpe la laptop, reinicia el motor y vuelve a la misma versión. Cada respuesta válida queda en caché. En un reintento el motor vuelve a comprobar los clips, aparta los dañados y los regenera. Una nueva versión del guion abre una producción independiente. El archivo del motor anterior se conserva.

## Imágenes y sonido

El paquete incluye dos recursos 3D originales, almacen.mp4 de Blender y red.mp4 de Three.js. El motor puede seleccionarlos una vez por proyecto por coincidencia temática y duración si no indicaste plano ni titular. Para dirigirlos a mano usa `[plano:almacen]` o `[plano:red]`. Los dos llevan rótulos superpuestos al renderizar. Los otros clips conservan sus gráficos. Puedes añadir MP4 propios exportados por Remotion, Blender o ComfyUI con nombres nuevos. No se ejecutan proyectos externos ni modelos de video automáticamente. Los recursos específicos del ejemplo no se generan de nuevo para cada guion.

Para ajustar los tiempos con reconocimiento de voz, usa Preparar-subtitulos.cmd una vez con Python 3.12 de 64 bits. Instala faster-whisper en un entorno aislado y comprueba las huellas de los archivos del modelo multilingüe [Whisper tiny](https://huggingface.co/Systran/faster-whisper-tiny). El reconocimiento posterior es local. El texto proviene siempre del guion. Si una frase no tiene coincidencia clara, su tiempo se estima por longitud. Sin el instalador se usan tiempos estimados en todo el proyecto.

## Verificación y entrega

El motor comprueba que haya imagen 1080p y audio, decodifica la salida, revisa el nivel máximo, duración de pistas, coincidencia con el montaje y pantallas negras prolongadas. La comprobación técnica no valida hechos, permisos, sincronía perceptual, narrativa ni potencial de audiencia. Revisa el resultado antes de publicar. El tablero permite descargar el MP4, el guion técnico JSON y los subtítulos SRT. Evita activar simultáneamente los subtítulos externos y los que ya aparecen en la imagen.

## Entrega y recuperación

Vuelve a la misma versión, título, texto, modo y carpeta para reproducir o descargar el MP4. El tablero sincroniza el guion. El MP4, los planes y el progreso quedan en la laptop, dentro de media-workspace/produccion. El motor no sube el video a la web ni a redes. Copia el MP4 manualmente si necesitas verlo desde otra PC.

Si se cierra el motor, reinícialo. Si indica error, resuelve la causa y pulsa Reintentar. Se conservan los lotes válidos y los clips completos. Ante un fallo NVIDIA, reinicia sin --nvenc. Para detener la cola cierra la consola. Antes de reiniciar puedes retirar las solicitudes pendientes terminadas en .job.json. No modifiques los archivos mientras el motor esté activo.

## Validación técnica del repositorio

Con Node 22 y dependencias instaladas, ejecuta `npm run check`, `npm run build` y `node --experimental-strip-types --test tests/content-*.mjs`. El ensayo independiente `node --test tests/studio-integration.mjs` usa Linux, FFmpeg y ffprobe con libass. Crea archivos temporales y simula las CLI. Verifica un límite insuficiente, pausa y reanudación, contexto del segundo bloque y reparación de una escena sin nuevas consultas. No valida cuentas reales.
