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
