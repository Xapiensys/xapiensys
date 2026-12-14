# Xapiensys Content Engine V4 · xapiensys

Agente activo: Codex · coordinación audiovisual por escenas
Fase actual: piloto de un minuto y controles de recursos sin gasto
Tarea asignada: memoria, producción en paralelo, pausa y revisión por escenas
Rama de trabajo: codex/estudio-escenas. Restauración: d8f32eb.
Estado: Jefferson autorizó publicar el sistema web al pasar las pruebas, sin redes ni contratación de servicios. Pasaron 31 pruebas y una integración de nueve escenas, check y build. Descarga 401/200 y prueba con Chromium, tablero de ejemplo y sistema de archivos temporal. CLI sustituidas con simuladores. La integración prueba memoria, límite, pausa y regeneración exclusiva del clip dañado sin nuevas consultas.
Cambios: tablero, contrato v2, motor, documentación, instalador de Whisper y fuentes de Blender, Three.js y Remotion. Los medios se distribuyen fuera de Git. El ejecutable de la web no trae los recursos del paquete Windows.
Decisiones: ocho escenas por bloque. La cuota mide invocaciones de CLI y no dinero. Pausa al terminar operaciones activas. Whisper local opcional. ComfyUI solo mediante clips propios ya exportados. Se conserva la descarga del MP4 anterior.
Pendientes: prueba en Windows físico, sesiones, cuota y NVENC. El piloto de ferretería es una demostración interna sin autorización de publicación en redes. Para un pilar realizar revisión editorial humana.
Comandos de validación en docs/PRODUCCION_LOCAL.md y tests/studio-integration.mjs.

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
