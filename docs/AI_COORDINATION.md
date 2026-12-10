# Coordinación ChatGPT / Claude Code

## Propósito

Usar el mismo repositorio y la misma visión de Xapiensys sin reconstruir contexto en cada sesión ni duplicar trabajo. La coordinación se hace mediante archivos versionados. No existe sincronización automática de mensajes entre las dos aplicaciones: quien toma una tarea debe leer y actualizar el handoff.

## Fuente de verdad

- `CLAUDE.md`: instrucciones permanentes del repositorio.
- `docs/COMMERCIAL_UPDATE_2.0.md`: visión comercial vigente para precios, navegación y conversión.
- `docs/AI_HANDOFF.md`: tarea activa, decisiones, estado y próximo paso.
- `docs/ESTRATEGIA.md` y `docs/ARCHITECTURE.md`: estrategia base y restricciones técnicas; la actualización comercial más reciente prevalece solo en los temas que declara.

Si dos documentos discrepan, registra la discrepancia en el handoff. No inventes una decisión.

## Reparto de trabajo

- Jefferson dirige el producto, define prioridades y aprueba precios, gastos y publicación.
- ChatGPT/Codex ayuda con estrategia, investigación, briefs concretos, análisis de opciones y revisión de los cambios de Claude. Devuelve hallazgos accionables y los anota en el handoff.
- Claude Code es el implementador del repositorio cuando el handoff le asigna una tarea. Inspecciona solo los archivos necesarios, implementa en cambios pequeños y deja evidencia de verificaciones.

## Flujo por tarea

1. Leer `CLAUDE.md`, este archivo y `docs/AI_HANDOFF.md`; abrir solo los documentos y archivos que requiera la tarea.
2. Acordar un único responsable de implementación. No hacer que ambos agentes editen los mismos archivos a la vez.
3. Escribir en el handoff objetivo, alcance, exclusiones, aceptación y próximo paso antes de editar.
4. El implementador actualiza el handoff al terminar con archivos tocados, decisiones, comprobaciones ejecutadas y pendientes.
5. ChatGPT/Codex revisa el resultado y anota observaciones concretas. El implementador corrige o Jefferson decide.
6. Jefferson autoriza publicación, gastos y decisiones comerciales irreversibles.

## Ahorro de contexto y tokens

- El handoff es el resumen vigente; no releas ni resumas conversaciones completas si el brief contiene lo necesario.
- Antes de explorar, usa búsquedas acotadas y abre únicamente los archivos implicados.
- Mantén el registro breve: decisiones permanentes van en estrategia; estado temporal va en el handoff.
- No repitas un análisis ya documentado. Si falta contexto, anota la pregunta precisa.

## Seguridad y calidad

No copiar credenciales al chat ni al repositorio. No publicar precios hasta estimar alcance, horas, costos y margen. No afirmar que se hicieron pruebas que no se ejecutaron. No publicar el sitio sin autorización de Jefferson.