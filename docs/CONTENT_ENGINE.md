# Content Engine V4 · auditoría del 14 de diciembre de 2026

## Antes de editar

El entorno llegó sin checkout. Se identificó Xapiensys/xapiensys por el dominio, las rutas y el historial. Copia limpia de main 9f6cf88 (PR 13). La rama de Claude para Command está integrada. No había HANDOFF.md ni AGENTS.md. Se revisaron CLAUDE.md, docs/AI_COORDINATION.md y docs/AI_HANDOFF.md. La tarea anterior reserva FORJA, rutas de campo y reproductor PITCH. Ninguno requiere cambios. No se puede inspeccionar el trabajo sin subir de la laptop o PC.

Astro 7 estático + Vercel con excepciones SSR, Preact 11, TypeScript estricto, Zod 4, Drizzle y PostgreSQL. EquipoLayout privado con tokens y tipografías locales. /equipo enlaza radar, ficha, PITCH y panel clásico. Sus páginas comprueban isAdmin (cookie HttpOnly firmada de 12 h, sin acceso sin contraseña), POST usa sameOrigin. Las cuentas de clientes tienen otra sesión. El sitemap excluye /equipo y /api. Sin variables reales de producción. Riesgos de regresión en CSP, CSS global, migración de despliegue y agenda comercial.

src/lib/server/guiones.ts identifica jeffersonwin2018-bit/videos-agencia. Copia limpia de main dd1854c, sin HANDOFF ni AGENTS. Remotion 4.0.548 y React 19 aislados allí, MyComp retorna null, sin kit 3D ni audio de voz. Se conservan guiones, música, panel/data.json y agenda legacy con agenda_picks. Esos flujos siguen siendo responsables de sus reels previos. No importarlos otra vez como proyectos V4. Ambos repositorios deben tratarse como públicos.

Antes de editar se creó restore/antes-content-v4 en cada repositorio y se cambió a codex/content-v4. Con el árbol limpio, git switch restore/antes-content-v4 recupera el código base. No aplica cambios a datos. Sin push, pagos ni despliegue. No usar vercel-build con credenciales de producción para probar.

## Decisiones previas a la interfaz

Un documento versionado del equipo. Esquema Zod en src/lib/content-engine/content-engine.schema.ts. Identidad de hijos dentro del proyecto. Los valores de una ficha comparten versión, fechas e historial del padre. Un guion aprobado referencia la propuesta y las escenas del mismo documento. Banco inicial en servidor, después manda la fila de la BD. Concurrencia optimista por revisión, copia JSON antes de restaurar. POST privado, tamaño acotado y validación íntegra. Sin credenciales ni datos comerciales en localStorage. Si falta BD se permite trabajar en memoria y transferir archivos. Ningún comando de render se ejecuta desde la web.

Nueva tabla aislada, migración aditiva. Solo se reconocen documentos V4. Si cambia el contrato, incorporar conversor versionado y pruebas antes de admitirlos. No convertir silenciosamente datos de otros formatos. El motor local lee el mismo contrato desde la copia vecina. Las referencias son relativas a media-workspace, jamás rutas de servidores web. No colocar medios en public. El estado de disponibilidad es declarado por el operador.
