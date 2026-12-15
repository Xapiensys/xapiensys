# Estudio privado de producción

En /equipo/contenido abre Estudio de producción. El acceso /equipo/content redirige a la misma página. Cada proyecto puede tener varias versiones. La pestaña Guiones conserva el editor anterior. El motor de escritorio queda en un apartado opcional de la ficha.

1. Crea el proyecto y pega la narración. Separa las escenas con saltos de línea. Elige el público y el formato. Los fragmentos largos se subdividen.
2. En Dirección, describe qué te interesa de cada referencia, incluido el minuto. Los enlaces son notas. El sistema no descarga los videos de referencia.
3. Elige la secuencia editable sin IA o autoriza la consulta de las dos API. Claude propone tres aperturas, un arco y un cierre. OpenAI recibe la propuesta y hasta dos planos anteriores para producir cada bloque de hasta seis escenas. El texto original se conserva. Las instrucciones de dirección son una guía de edición, no simulaciones de acciones ni de evidencia.
4. En Secuencia puedes revisar el objetivo, plano, rótulo, sonido, corte y duración. En Montaje carga archivos propios o genera imágenes fijas y locuciones sintéticas. El botón de bloque cuenta los recursos que faltan y pide autorización antes de solicitar cada lote. Una interrupción no revierte llamadas facturadas.
5. Generar video compone en tiempo real con Canvas, Web Audio y MediaRecorder. Mantén visible la pestaña y comprueba el espacio del navegador, especialmente en proyectos largos. La duración de la voz puede alargar el plano. El montaje silencia el audio de los clips, mezcla la narración con la música y utiliza gráficos cuando faltan imágenes. Las escenas sin locución no tienen narración. El formato es MP4 o WebM según el navegador.
6. Entregas permite reproducir la última versión, anotar revisiones, registrar el enlace de entrega y aprobar el montaje. No publica en redes.

## Datos y conexiones

El guion se guarda en el tablero y la producción en una fila de content_engine por proyecto y versión. Las escrituras comprueban la revisión. El registro conserva los últimos 120 eventos. Los medios y el último render de cada secuencia viven en IndexedDB de ese perfil, dispositivo y origen. Si borras los datos del sitio o utilizas una ventana privada, puedes perderlos. Un cambio del guion, formato o referencias crea un conjunto distinto de medios al rehacer la secuencia. Conserva los originales. No hay almacenamiento de video remoto contratado.

Las claves de API temporales sólo se mantienen en memoria en el proyecto abierto. Se envían por HTTPS a la ruta privada de dirección y ésta consulta únicamente al proveedor solicitado. La alternativa de despliegue es configurar STUDIO_ANTHROPIC_KEY y STUDIO_OPENAI_KEY en el servidor. No reutilizar credenciales de otros servicios. No aparecen en el historial ni en el documento del proyecto. Cada solicitud requiere sesión, mismo origen y consentimiento. Las suscripciones de las aplicaciones de chat no sustituyen las cuentas de API. El número de llamadas no equivale a un límite monetario. Configura límites en los proveedores antes de usar el modo de pago.

## Primer corte y medición

En **Dirección**, pulsa **Producir primer corte con IA** para encadenar el plan, las imágenes fijas, la locución y el montaje. Autoriza el uso de las API solamente si quieres consumir saldo. El límite inicial es 16 solicitudes por intento y puedes modificarlo. El estudio comprueba si hay archivos en este navegador y muestra cuántas consultas podrían facturarse antes de comenzar. Si no alcanza el límite, se detiene sin consultar a los proveedores. El precio por solicitud depende del modelo, del texto y de los recursos. El conteo no sustituye un presupuesto monetario en cada proveedor.

Al interrumpir un corte, vuelve a Dirección en el mismo dispositivo, perfil, versión y formato. Conserva las referencias y pulsa el mismo botón. Se reutilizan la dirección, los bloques guardados y los archivos presentes. Una solicitud enviada antes de interrumpir la ejecución puede haberse facturado aunque no se haya recibido el archivo. Si solo quieres revisar tiempos, puedes probar una secuencia nueva sin IA. Esta prueba monta gráficos y texto sin locución ni consumo de API.

En **Secuencia** puedes usar una apertura propuesta como rótulo del primer plano. El guion hablado se conserva. Vuelve a montar para ver la modificación. En **Entregas** puedes guardar una copia opcional y registrar datos manuales de cada publicación. Anota vistas, retención a los tres segundos, finalización y compartidos después de la misma cantidad de horas. Guarda el rótulo que tuvo realmente la pieza publicada. Compara condiciones similares. Los registros no prueban por sí solos que la apertura haya causado la diferencia.
