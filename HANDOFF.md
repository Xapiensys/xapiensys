# Xapiensys Content Engine V4 · xapiensys

Agente activo: Codex · estudio web privado
Fase actual: guion, dirección, secuencia, montaje y registro en Contenido
Tarea asignada: sustituir el flujo principal de carpeta local por producción en navegador sin instalaciones
Rama de trabajo: codex/estudio-web. Restauración: 1a792b3.
Estado: Jefferson pidió que este flujo quedara en el sitio privado sin instalaciones. Publicación web solicitada, sin autorización para consumo de API, contratación de servicios ni difusión de videos. Se conservan el tablero, guiones, calendario y motor anterior opcional.
Cambios: Estudio de producción con cinco pasos, ruta alternativa /equipo/content, filas privadas de content_engine por video y versión, API de dirección, editor y montaje web. Consultar docs/ESTUDIO_WEB.md.
Validación: 35 pruebas de contenido, check, compilación y lint dirigido. En PGlite y Chromium se probaron dos bloques de 6+1 con proveedores simulados, recarga del historial, acceso 401/403, conflicto 409 y montaje con clip de Blender y voz real de prueba. Salida WebM 1080x1920 y Opus estéreo a 48 kHz. No se usaron claves reales.
Limitaciones: necesita claves de API y saldo para los dos modelos. No se han validado cuentas de producción. Los archivos multimedia quedan en IndexedDB. El contenido de referencias es texto aportado por el usuario. No se genera vídeo cinematográfico externo ni se publica en redes.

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
