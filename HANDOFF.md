# Xapiensys Content Engine V4 · xapiensys

Agente activo: Codex · catálogo público y Prompta
Rama de trabajo: codex/ecosistema desde 9efa668. Se preservan Pitch y Contenido en la rama de Claude.
Estado: portada y catálogo público de cuatro soluciones antes de las apps. Prompta 1.0.0 web, APK firmado y EXE portátil de Windows x64 desde el Site original. Instrucciones en scripts/prompta/README.md.
Validación: 43 pruebas, check y build, acceso VIP local con clave efímera, flujos de Prompta y navegación en Chromium. Verificados firma del APK e integridad de los paquetes. Sin dispositivo Android ni Windows real. La publicación de los archivos directos sigue el modelo de Koti por decisión del propietario. Sin cambios de funcionalidad en Pitch o Contenido.

## Historial de producción
Agente activo: Codex · producción por escena
Fase actual: coordinación y seguimiento
Tarea asignada: control creativo, movimiento y voces
Rama de trabajo: codex/content-direccion. Restauración: d890da3.
Estado: dirección por bloques y revisión escrita de Claude tras los planos de OpenAI. Voces interpretadas, integración de Kling 2.6 Pro mediante fal, muestras locales, aprobación y progreso por escena. Ver docs/ESTUDIO_WEB.md.
Validación: 41 pruebas, check, build, lint dirigido. Chromium con PGlite y API simuladas, interrupción de fal, recuperación sin duplicar encargo, aprobación, bloque y montaje. Prueba de regresión de corte con imágenes, métricas y recuperación. Sin gasto ni pruebas contra cuentas reales.
Límites: las tareas se coordinan desde la pestaña. El registro y los ID pendientes se guardan en servidor. Los medios y cortes viven en IndexedDB. Validar coste, interpretación, continuidad y acceso de cada proveedor con una muestra autorizada antes de producir en volumen.

## Piloto previo
Piloto 01 terminado · /equipo/contenido#piloto. Guion de 17 entradas, animación Three.js bajo demanda, narración Piper es_MX-ald-medium y mezcla original en /api/equipo/piloto con sesión de administrador. El MP4 1080 × 1920 de 60 s queda fuera del despliegue. Sin WebGL se muestran fichas de texto. Piloto dirigido manualmente, independiente del generador con proveedores.
Validación del piloto · 38 pruebas, check, build, Chromium a 390 y 1280 px, inicio de sesión local, salto, pausa, cierre, reapertura y bloqueo 401 anónimo. Verificación completa de 1440 fotogramas y audio a −16 LUFS.

## Estudio previo
Estado: continuación del estudio solicitado dentro de Contenido. Despliegue web, sin contratación ni publicación en redes. Primer corte desde Dirección, límite, reanudación y mediciones manuales en Entregas.
Validación: 37 pruebas, check, build y lint dirigido. Chromium con base PGlite aislada, proveedores simulados y archivos locales. Límite insuficiente sin consultas, interrupción al generar voz, reanudación de tres recursos sin repetir el resto, video recuperado al recargar, apertura y métricas. Prueba de montaje sin IA. No usar dos ensayos que editen a la vez la misma base de ejemplo, ya que se rechaza la edición obsoleta con 409.
Limitaciones: producción real con dos proveedores requiere claves válidas y saldo. No se han usado cuentas reales. El formato de la copia depende del navegador. Los medios solo viven en IndexedDB. La generación automática usa imágenes estáticas y voz. No hay garantías de audiencia. Detalles en docs/ESTUDIO_WEB.md.

Leer este archivo y el del otro repositorio antes de cada fase. Registrar agente y tarea primero.
Un solo escritor por copia. Para trabajo simultáneo usar ramas y copias separadas, delimitar
archivos y revisar el diff antes de integrar. El nombre no bloquea escrituras. Reservar FORJA,
PITCH, la agenda y la captación a sus flujos existentes. Revisión humana para aprobar y publicar.

## Turno de Claude Code (2026-12-14, noche) · Contenido simple

Pedido de Jefferson: el estudio V4 era difícil de reencontrar y pesado de usar. Hecho:
- `/equipo/contenido` es ahora un tablero simple (Idea → Guion → Grabar y editar → Publicado), con guardado automático: `src/components/equipo/videos/Board.tsx`, `src/lib/content/videos.ts`, `src/lib/server/videos.ts`, `/api/equipo/videos`. Se guarda en `content_engine`, fila `xapiensys-videos` (sin migración nueva). La primera vez convierte el banco V4 (fila `xapiensys` o `bank.json`) sin tocarlo.
- El estudio V4 completo sigue en `/equipo/contenido/avanzado` (mismo código y API de Codex; solo cambió la ruta y su `next` de login).
- Acceso claro: tercer mosaico CONTENIDO en el hub `/equipo` y pestaña CONTENIDO en la barra `EqNav`.
- Si Codex retoma contenido: trabajar sobre el tablero simple; no volver a hacer obligatorias auditorías ni etapas intermedias sin pedido de Jefferson.

## Turno de Claude Code (2026-12-14, noche 2) · Guiones por versión y calendario

Pedido de Jefferson: registro de guiones por proyecto audiovisual, con versiones (v1, v2, v3…), puntaje 1–100, versión definitiva que cierra el proyecto (reabrible) y un calendario. Hecho, sobre el mismo tablero:
- Datos: cada proyecto (`videoSchema`) suma `drafts` (versiones con texto, nota y fecha) y `finalDraft`. Campos con valor por defecto: los datos guardados antes siguen validando; `normalize()` convierte un `script` suelto en su v1. `script` queda como espejo del texto que manda (definitiva o la más reciente).
- Puntaje: `src/lib/content/scriptScore.ts`, rúbrica fija y visible (gancho 20, duración 15, estructura 15, llamado a la acción 15, claridad 15, trato directo 10, concreto 10) con un consejo por criterio. Corre en el navegador, sin IA ni costo; mide oficio, no predice vistas.
- Vistas en `Board.tsx`: Tablero, Guiones (registro por mes con puntaje por versión, filtro y búsqueda) y Calendario (mes con proyectos por fecha y versiones escritas; agenda en móvil; tocar un día crea un proyecto en esa fecha).
- Tests: `tests/content-videos.mjs`. Límite del PUT subió a 4 MB por las versiones.

## Turno de Claude Code (2026-12-16) · Contenido = registro de guiones + estudio

Pedido de Jefferson: Contenido debía ser solo un registro rápido de guiones por proyecto y fecha, conservando el Estudio de producción. Hecho (PR #18):
- `/equipo/contenido` muestra `Guiones.tsx`: lista de videos por fecha (mes, búsqueda) y, al abrir uno, sus guiones con fecha, nota, Copiar, Duplicar, Borrar y **Producir ▶**.
- «Producir ▶» abre `WebStudio` a pantalla completa con ese guion; «← Guiones» o «Ficha del video» vuelven. Mismos datos (`/api/equipo/videos`) y mismas filas de producción.
- Se borraron `Board.tsx`, `board.css` y `scriptScore.ts` (tablero, puntaje y calendario). `Production.tsx` (motor local) ya no se monta en ninguna pantalla; no se borró.
- Si Codex retoma contenido: entrar al estudio desde «Producir ▶»; no volver a poner tablero, puntaje ni calendario sin pedido de Jefferson.

## Turno de Claude Code (2026-12-16, tarde) · PITCH con fotos del cliente

Pedido de Jefferson: rediseñar PITCH a nivel premium; que el dueño vea su negocio con sus fotos, la web en 3D y X-Sales actuando por casos. Hecho (rama `claude/sleepy-mccarthy-ortbzm`):
- Fotos reales: tabla `pitch_photos` (migración `0008_fotos`, solo agrega), `src/lib/server/photos.ts`, `/api/equipo/fotos` (admin) y `/api/equipo/foto/[key]` (público, inmutable). Se suben desde la ficha (`PhotoManager.astro`, sección «Fotos del negocio»), máx. 8, se reducen a 1600 px en el navegador. La primera es la portada. Pedir permiso al dueño antes de usar sus fotos.
- Contrato: `ThemeProps` suma `photos?: string[]` (opcional, solo TS). **Codex:** los temas pueden usarlo; `Base.astro` ya pinta portada y galería.
- Reproductor: fondo cinematográfico WebGL2 propio (`pitch/cinema.ts`: paralaje, dolly, barrido de luz, grano; relieve procedural si no hay fotos), apertura con el nombre gigante, web en laptop + celular en 3D (en celular solo el teléfono), X-Sales en `SalesStage.astro` + `salesPlayer.ts` con 4 casos (`src/lib/pitch/salesCases.ts`: de noche, precio, ubicación, pide una persona) y panel «Entiende/Consulta/Hace/Resultado». Precios de ejemplo etiquetados. `PhoneChat.astro`/`chatPlayer.ts` quedan sin uso en PITCH.
- fal no se usó: no hay `STUDIO_FAL_KEY` en Vercel y el gasto requiere autorización. Ensayos con fixtures quedan sin fotos (no hay stock).
- Segunda pasada: escenas Hoy, X-Quote, X-Studio, Sistema y Cierre rediseñadas en `PitchPlayer.astro` (solo markup, CSS y el efecto de X-Quote). En ≤860 px las escenas se desplazan (`overflow-y: auto`).
- Hub `/equipo` (`src/pages/equipo/index.astro`) rediseñado con `pitch/cinema.ts` de fondo; el mosaico CONTENIDO ya no habla de etapas (videos, guiones y próxima fecha).
