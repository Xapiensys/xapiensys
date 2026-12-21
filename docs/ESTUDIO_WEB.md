# Estudio privado de producción

En /equipo/contenido abre Estudio de producción. El acceso /equipo/content redirige a la misma página. Cada proyecto puede tener varias versiones. La pestaña Guiones conserva el editor anterior. El motor de escritorio queda en un apartado opcional de la ficha.

1. Crea el proyecto y pega la narración. Separa las escenas con saltos de línea. Elige **YouTube · 16:9** para un episodio o **Shorts y Reels · 9:16**. La referencia de ritmo es de 150 palabras por minuto. El objetivo de duración ajusta el consejo editorial. **Ir directo a edición sin IA** prepara la secuencia con el guion guardado. Las anotaciones independientes como `(En pantalla: captura)` quedan fuera de la narración. Los fragmentos largos se subdividen.
2. En Dirección, describe qué te interesa de cada referencia, incluido el minuto. Los enlaces son notas. El sistema no descarga los videos de referencia.
3. Elige la secuencia editable sin IA o autoriza la consulta de las dos API. Claude propone tres aperturas, un arco y un cierre. OpenAI recibe la propuesta y hasta dos planos anteriores para producir cada bloque de hasta seis escenas. El texto original se conserva. Las instrucciones de dirección son una guía de edición, no simulaciones de acciones ni de evidencia.
4. En Secuencia puedes revisar el objetivo, plano, rótulo, sonido, corte y duración. En Montaje carga archivos propios o genera imágenes fijas y locuciones sintéticas. El botón de bloque cuenta los recursos que faltan y pide autorización antes de solicitar cada lote. Una interrupción no revierte llamadas facturadas.
5. Antes del montaje, prueba una escena. El encuadre completo protege los bordes de una captura. También puedes llenar el cuadro, mostrar el rótulo y activar subtítulos. **Generar video** usa WebCodecs cuando el navegador admite H.264 y AAC o VP8 y Opus. Codifica a 30 fotogramas por segundo y vuelve a mezclar el audio al reanudar. Si interrumpes el montaje, repite la operación en el mismo perfil. Se aprovechan las tomas completas que conservan su contenido y formato. En navegadores sin los códecs correspondientes se intenta la grabación en tiempo real con MediaRecorder, sin esa recuperación por escenas. Mantén visible la pestaña y comprueba el espacio del navegador, especialmente en proyectos largos. La duración de la voz puede alargar el plano. El montaje silencia el audio de los clips, mezcla la narración con la música y utiliza gráficos cuando faltan imágenes. Las escenas sin locución no tienen narración. El formato es MP4 o WebM según el navegador.
6. Entregas permite reproducir la última versión, anotar revisiones, registrar el enlace de entrega y aprobar el montaje. Pausa en el fotograma de portada y escribe el título de la miniatura. Comprueba la vista previa y revisa los capítulos sugeridos cada seis tomas. Tras editar los tiempos, actualiza los capítulos si quieres reemplazar tus ajustes. **Descargar paquete ZIP** incluye el montaje, una portada JPG de 1280 × 720, los textos de publicación, la narración y un SRT con tiempos aproximados según el texto y la duración de cada toma. Revísalo de oído. Si usarás subtítulos seleccionables, puedes desactivar los integrados antes de montar. No publica en redes.

## Producción por escenas

1. En Dirección, abre **Conectar IA** y elige **Dirigir y revisar con Claude + OpenAI**. Confirma el máximo de llamadas de texto. Una secuencia nueva se divide en tomas de hasta 22 palabras. Claude define el arco, OpenAI diseña hasta seis planos por bloque y Claude lee esos planos para escribir ajustes, una instrucción de movimiento y otra de interpretación por escena. El siguiente bloque recibe contexto del anterior. El sistema conserva los bloques terminados. La revisión analiza el plan escrito. La evaluación de la imagen, la voz y el corte final corresponde al editor.
2. En Secuencia abre **Probar esta escena**. En Montaje elige una voz y describe el tono. **Probar voz** genera una toma y sustituye la voz anterior. Escúchala antes de gastar en movimiento. **Producir escena** encarga lo que falta. Para una prueba de estilo usa una apertura de pocas palabras con una acción concreta, una reacción y un motivo para seguir mirando.
3. **Ver muestra con voz y subtítulos** monta la toma en el navegador. Revisa dicción, pausas, cambios de identidad, bordes del encuadre y sincronización. Si cambias la instrucción de movimiento, usa **Rehacer clip** para aplicarla. Cambiar la voz seleccionada solo afecta a nuevas generaciones. La música se carga aparte. El plan de efectos y transiciones es una guía para el editor. El montaje automático utiliza cortes directos y subtítulos de tiempo aproximado.
4. Aprueba la muestra de la escena 1 para activar **Completar bloque**. Antes de continuar se indican los segundos de video y el número de voces que se encargarán. Cada bloque aprovecha los medios existentes. Los clips de Kling 2.6 Pro son de cinco o diez segundos, sin sonido. Se generan por separado y pueden variar entre escenas. Sustituye cualquier toma con un clip propio si lo necesitas.
5. Si cierras la pestaña, la aplicación deja de coordinar las siguientes tareas. Los encargos de fal ya aceptados pueden seguir generándose y cobrarse. Con el identificador guardado usa **Recuperar clip** en la misma escena. Si se perdió la conexión durante el envío antes de guardar ese identificador, comprueba el historial del proveedor antes de repetir. Recupera los clips cuanto antes. Su disponibilidad en fal depende del proveedor.
6. Abre **Seguir las escenas** para saltar a cualquier toma. Comprueba las aprobaciones y genera el montaje final. El registro de Entregas muestra los cambios más recientes. La dirección, los textos de revisión y el identificador pendiente se guardan en la base de datos. El navegador obtiene los videos de fal.media y conserva los medios localmente.

## Datos y conexiones

El guion se guarda en el tablero y la producción en una fila de content_engine por proyecto y versión. Las escrituras comprueban la revisión. El registro conserva los últimos 120 eventos. Los medios y el último render de cada secuencia viven en IndexedDB de ese perfil, dispositivo y origen. Si borras los datos del sitio o utilizas una ventana privada, puedes perderlos. Un cambio del guion, formato o referencias crea un conjunto distinto de medios al rehacer la secuencia. Conserva los originales. No hay almacenamiento de video remoto contratado.

Las claves de API temporales sólo se mantienen en memoria en el proyecto abierto. Se envían por HTTPS a las rutas privadas de dirección y clips. Cada ruta consulta únicamente al proveedor solicitado. La alternativa de despliegue es configurar STUDIO_ANTHROPIC_KEY, STUDIO_OPENAI_KEY y STUDIO_FAL_KEY en el servidor. No reutilizar credenciales de otros servicios. No aparecen en el historial ni en el documento del proyecto. Cada solicitud requiere sesión, mismo origen y consentimiento. Las suscripciones de las aplicaciones de chat no sustituyen las cuentas de API. El número de llamadas no equivale a un límite monetario. Configura límites en los proveedores antes de usar el modo de pago.

## Primer corte y medición

En **Dirección**, pulsa **Producir primer corte con IA** para encadenar el plan, las imágenes fijas, la locución y el montaje. Autoriza el uso de las API solamente si quieres consumir saldo. El límite inicial es 16 solicitudes por intento y puedes modificarlo. El estudio comprueba si hay archivos en este navegador y muestra cuántas consultas podrían facturarse antes de comenzar. Si no alcanza el límite, se detiene sin consultar a los proveedores. El precio por solicitud depende del modelo, del texto y de los recursos. El conteo no sustituye un presupuesto monetario en cada proveedor.

Al interrumpir un corte, vuelve a Dirección en el mismo dispositivo, perfil, versión y formato. Conserva las referencias y pulsa el mismo botón. Se reutilizan la dirección, los bloques guardados y los archivos presentes. Una solicitud enviada antes de interrumpir la ejecución puede haberse facturado aunque no se haya recibido el archivo. Si solo quieres revisar tiempos, puedes probar una secuencia nueva sin IA. Esta prueba monta gráficos y texto sin locución ni consumo de API.

En **Secuencia** puedes usar una apertura propuesta como rótulo del primer plano. El guion hablado se conserva. Vuelve a montar para ver la modificación. En **Entregas** puedes guardar una copia opcional y registrar datos manuales de cada publicación. Anota vistas, retención a los tres segundos, finalización y compartidos después de la misma cantidad de horas. En videos largos registra también el porcentaje de clics, la retención a los 30 segundos, la duración media vista y los ingresos. Guarda el rótulo que tuvo realmente la pieza publicada. Compara condiciones similares. Los registros no prueban por sí solos que la apertura haya causado la diferencia.

## Episodios desde el chat

Con la sesión de Equipo abierta en el navegador del asistente, pide crear un borrador. El asistente puede usar **Desde el chat** para cargar todo el episodio con una sola operación. También admite pegar el JSON manualmente. El sitio no lee tus conversaciones ni necesita tu contraseña en el chat.

1. Selecciona un proyecto nuevo o una nueva versión de un proyecto abierto. La ficha original conserva su título, su fecha, sus notas y sus métricas. La nueva versión tiene secuencia y espacio de medios propios.
2. Pega el objeto JSON sin formato Markdown. Revisa título, número de escenas y duración prevista. Para empezar con narración basta con `{"titulo":"Mi episodio","guion":"Primera frase.\nSegunda frase."}`. La página divide el texto en tomas. Para conservar planos concretos, usa escenas en lugar de guion.
3. Guarda y comprueba la versión en Secuencia. La fecha opcional aparece en Calendario al crear un proyecto. **Retomar en el chat** muestra el texto y los planos para preparar una revisión. Los medios se mantienen en el navegador. Comprueba los capítulos al terminar el montaje.

```json
{
  "titulo": "El primer mensaje",
  "minutos": 6,
  "publico": "Comerciantes",
  "gancho": "¿Qué dato falta?",
  "estilo": "Capturas y rótulos breves",
  "escenas": [
    {
      "voz": "Llega una consulta. ¿Qué dato te falta para responder?",
      "plano": "Captura de demostración sin datos de clientes.",
      "segundos": 5,
      "rotulo": "Una consulta",
      "objetivo": "Presentar la duda",
      "sonido": "Voz en primer plano",
      "corte": "Al detalle"
    }
  ]
}
```

Solo son obligatorios titulo y una de las dos opciones de narración. Cada escena requiere voz y plano. Se admiten fecha (AAAA-MM-DD), referencias, notas, portada, descripcion y capitulos. Máximo 20 000 caracteres hablados, 200 escenas y una hora planificada. La duración objetivo no rellena tiempo. Las versiones se guardan como borrador para YouTube 16:9.

El POST a /api/equipo/desde-chat recibe revision, target (ID de video o null) y episode. Requiere sesión y mismo origen. No admite credenciales, estados de aprobación ni encargos a proveedores como campos. Un envío idéntico recibe 422 si ya existe, una revisión desactualizada recibe 409. Antes de repetir una operación interrumpida comprueba el tablero. No incluyas secretos en ningún texto.
