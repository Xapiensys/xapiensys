# Xapiensys Content Engine V4 · xapiensys

Agente activo: Codex · publicación web autorizada
Fase actual: entrega a main y verificación del despliegue
Tarea asignada: publicar el estudio privado en la web. Mantener el video pendiente de revisión.
Rama de trabajo: codex/content-v4. Base de publicación: restore/pre-publicacion-v4 (3f4ab62).
Último commit relevante: ce2e5b3 (estudio integrado con PR 14), 2413926 (motor en main de videos-agencia).
Estado: MVP probado con el modo sin conexión de Command. Subida del código autorizada. Verificar main remoto y despliegue. El video sigue en revisión.
Archivos modificados: docs, HANDOFF, ignores, drizzle 0007, schema, server y lib content-engine, página y API de contenido, enlace del hub, componentes privados, tipos de Base.astro y tests. Consultar git diff --stat restore/antes-content-v4.
Decisiones técnicas: contrato único en xapiensys, intercambio explícito con videos-agencia.
Errores pendientes: resuelto el 403 de GitHub al habilitar el conector de Xapiensys. Sin voz ni máster.
Próximo paso: Jefferson revisa el enfoque B de ferretería y el guion. Revisar la voz y el costo antes de cualquier generación.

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
