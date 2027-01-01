# AI Handoff — Xapiensys

Última actualización: 2026-12-24

## Visión vigente

Aplicar `docs/COMMERCIAL_UPDATE_2.0.md` como la instrucción más reciente sobre navegación, oferta comercial y conversión. Preservar las aplicaciones, demos, simulador e identidad visual que ya aportan valor. Los precios allí son hipótesis; no publicarlos hasta estimar costos, horas y margen.

## Estado actual

- Commercial Update 2.0 está guardada en el repositorio y enlazada desde `CLAUDE.md`.
- Claude Code leyó y confirmó la directiva en una sesión de solo lectura.
- No se han hecho cambios al sitio como parte de esta coordinación.
- La consola de ChatGPT/Codex no pudo consultar Git desde este entorno; Claude Code sí verificó el estado durante la auditoría.

## Tarea activa

**Estado (2026-12-24): F12 «Preparador de demos», implementado por Claude Code y listo para revisión** (rama `claude/preparador-demos`, PR #23 abierto, sin deploy). Detalle en ROADMAP F12.

- Dónde: `/equipo/pitch/demos` (lista de negocios, dentro de PITCH; `/equipo/demos` redirige ahí), `/equipo/demos/[id]` (editor en `src/components/equipo/demos/`), `vista/[id]`; `/p/[token]/pitch` es el enlace del dueño; endpoints `api/equipo/{demo,media,traer}`, `api/pitch/quiero`, `api/casos`, `/p/foto/[key]`. Fotos en Postgres (tabla de la migración 0008).
- Probado en navegador con base local: captura real de Maps, importación, demo creada, editor, conflicto, .zip abierto fuera del sitio, enlace del dueño, pitch, publicación y caso en `/proyectos`, a 360, 768 y 1440 px.
- No probado: producción, entrega con dominio real y textos con IA (en local no hay clave).
- `tests/apps-prompta.mjs` falla en Windows si `public/prompta/index.html` quedó con CRLF; el archivo en Git está bien.
- No pasar Prettier por carpetas completas: cambia fines de línea ajenos.

**Estado (2026-12-14): F11 «Xapiensys Command» con el núcleo implementado por Claude Code** (rama `claude/eager-brahmagupta-1b8fai`). Decisiones de Jefferson en `docs/PITCH_PLAN.md` §0.1: sin Google Cloud (datos de Maps por importación: `npm run maps` local o CSV), solo él usa `/equipo`, laptop + celular, Villa El Salvador y San Juan de Miraflores, enlace de demo de 5 días, arte por código en vez de fotos. Hecho: radar `/equipo/admin`, ficha `/equipo/objetivo/[id]`, FORJA, demo privada `/p/[token]`, PITCH `/equipo/pitch` con reproductor de 8 escenas y ensayo con fixtures (detalle en §9 del plan). Actualización: el trabajo de Codex no llegó a GitHub, así que Claude hizo las cinco personalidades en `src/components/demo-themes/variants.css` (obra, taller, clínica, mercado, estudio; solo «otro» usa la base), el guion de campo con objeciones en `src/lib/pitch/notes.ts` y el modo sin conexión de `/equipo` (`public/equipo-sw.js`). Todo está en `main`. **Para Codex (sin tocar FORJA, rutas ni el reproductor):** 1) si tiene temas propios sin subir, push a una rama `codex/…` para compararlos; 2) pulir textos de los kits en `src/lib/equipo/templates.ts` (sin inventar datos ni precios fuera de `src/lib/promo.ts`/catálogo); 3) revisar pesos de `scoreProspect` en `src/lib/equipo/prospects.ts` con visitas reales; 4) Fase 0 (§3 del plan). Cambiar `src/lib/pitch/contract.ts` requiere acordarlo antes.


**Estado (2026-12-12): cuentas de clientes publicadas.** PR #9 ya estaba en `main` y desplegado, pero apagado por falta de `AUTH_SECRET`. Claude Code la creó en Vercel (Production, sensible) y redesplegó: correo + contraseña queda activo en `/ingresar`. Google, Facebook, GitHub y WhatsApp siguen ocultos hasta cargar sus claves (`docs/CUENTAS.md`).

**Estado (2026-12-11): cuentas de clientes, lista para revisión.** Jefferson pidió ingreso con Facebook, Google, GitHub, teléfono y contraseña, con los datos y compras del cliente guardados en Xapiensys. Claude Code lo implementó en la rama `feat/cuentas-clientes`. Detalle, claves pendientes y decisiones en `docs/CUENTAS.md`; pendientes en `docs/ROADMAP.md` (F10). La migración `0005_cuentas` solo agrega tablas y corre en el deploy.

**Estado (2026-12-10, tarde): lista para revisión.** Jefferson pidió convertir la web en una tienda de cierre rápido hasta el 10-ene-2027. Claude Code lo implementó en la rama `codex/commercial-update-2-0-2026-12-10`, con revisión previa de Codex (copy, clave VIP y prompt de Tommy). El detalle está en `docs/ROADMAP.md` §F9. Esta tarea **sustituye la exclusión «No cambiar apps»** del brief anterior, por orden de Jefferson.

- Archivos nuevos: `src/lib/promo.ts`, `src/lib/comboData.ts`, `src/lib/vipLinks.ts`, `src/lib/server/vip.ts`, `src/pages/api/vip.ts`, `src/components/sections/ComboOffer.astro`, `src/components/ui/VipModal.astro`.
- Archivos tocados: Hero, OfferCard, ProductCard, ProductShowcase, ProductsCatalog, PromoBar, SimulatorTeaser (`id="simulador"`), `index.astro`, `[oferta].astro`, `productos/[slug].astro`, `chatPrompt.ts`, `catalogPricing.ts` (`storeLabels`), `whatsapp.ts`, `content.config.ts` (`price`), las 3 apps, FAQ `piloto-pagado.md`, `global.css`, `astro.config.mjs` y `.env.example` (`VIP_ACCESS_KEY`).
- Decisión: Jefferson pidió validar la clave VIP en el cliente con Base64. Como el repo es público, la clave se valida en el servidor contra `VIP_ACCESS_KEY` y no está escrita en ningún archivo. Es un bloqueo de presentación, no un DRM.
- Decisión: el «por separado» del combo se calcula (S/ 714); Jefferson había escrito S/ 685, que omitía Prompta.
- Actualización (2026-12-10, tarde): Jefferson aprobó precios de Navidad ~20 % menores y combo a S/ 299 (fuente: `xmasPrices` en `src/lib/promo.ts`); portada, tarjetas, fichas y Tommy ya los usan, con el precio de lista tachado. Diseño festivo con tokens `--color-xmas-*` y `Countdown.astro`. El margen de estos precios no se validó con costos.
- Verificado: `npm run check` (0 errores), `npm run build` OK, sin enlaces de descarga en el HTML generado, flujo VIP probado en local con una clave de prueba, vistas en 360, 768 y 1440 px.
- Pendiente (Jefferson): crear `VIP_ACCESS_KEY` en Vercel, definir el tamaño del paquete inicial de conversaciones y la duración del acceso VIP, decidir si se mantiene el soporte mensual opcional de X-Sales (S/ 69) y redesplegar el 11-ene-2027. Pendiente técnico: Lighthouse móvil en el preview.
- `docs/ESTRATEGIA.md` aún dice «Proponer anticipo del 50 %»; no se tocó (decisión de Jefferson).

**Estado anterior:** auditoría completada y registrada; no hay cambios de producto. Falta priorizar la implementación.

**Objetivo:** coordinar estrategia, implementación y revisión para actualizar Xapiensys según Commercial Update 2.0, minimizando exploración repetida y evitando que ChatGPT y Claude Code trabajen sobre los mismos archivos simultáneamente.

**Resultado:** Claude Code revisó Git y auditó menú, portada, catálogo, simulador, demos, apps y precios. ChatGPT/Codex revisó y resumió los hallazgos abajo. No se modificó código del sitio. Próxima fase por definir: priorizar mejoras de conversión, luego definir alcance y costos de los planes antes de publicar precios.

## Decisiones confirmadas

- Mercado inicial: Perú; expansión internacional gradual.
- Productos: X-Sales AI, X-Quote, X-Studio y Web Express.
- Recuperar acceso visible al simulador y conservar las funcionalidades valiosas existentes.
- Los precios publicados requieren estimación previa y aprobación de Jefferson.
- No inventar clientes, resultados, testimonios ni capacidades.
- No publicar ni incurrir en gastos nuevos sin autorización.

## Registro breve

- 2026-12-10 — Se compartió y confirmó la lectura de Commercial Update 2.0 en Claude Code (solo lectura).
- 2026-12-10 — Se asignó a Claude Code la auditoría inicial del sitio, sin cambios de producto; ChatGPT/Codex revisará el informe.
- 2026-12-10 — Auditoría revisada y registrada en este handoff. La implementación queda pendiente de priorización.
## Auditoría inicial de Claude Code — 2026-12-10

**Estado:** revisión de solo lectura; sin cambios de producto ni pruebas.

- Git: rama `mejora-comercial-lanzamiento`, ya fusionada en `main` vía PR #6 (`6494d87f`); sin commits propios. Hay cambios locales de coordinación: `CLAUDE.md` modificado y `docs/AI_COORDINATION.md`, `docs/AI_HANDOFF.md`, `docs/COMMERCIAL_UPDATE_2.0.md`, `.claude/` sin seguimiento. Verificar estado antes de abrir una rama de implementación.
- Brechas principales: precios en USD/PEN duplicados entre colecciones, FAQ, Tommy, cotizador y datos estructurados; no hay planes Essential/Pro/Business; el menú muestra productos separados y no enlaza directamente al simulador; «Piloto pagado» es repetitivo; la portada relega simulador/demos; no hay índice de demos ni demos específicas de X-Quote/X-Studio.
- Lo que se conserva: simulador, demos de clínica/constructora/ferretería, Casero, Dharma, Prompta y escena 3D. No se necesita revertir código.
- Estimación muy preliminar de Claude: 45–60 h para la actualización sin inglés ni demos nuevas; +25–50 h para demos específicas; +25–40 h para traducción completa. No es una cotización ni una medición validada.
- Costos operativos presentes pero sin montos: Vercel, Neon, Resend, Turnstile, Anthropic, Gemini, Meta WhatsApp y YouTube. Para márgenes faltan horas y alcance exacto por paquete, costo de uso de IA/WhatsApp, planes y asignación de infraestructura, hosting de clientes, IGV, comisiones y licencias de producción.

**Recomendación de ChatGPT/Codex:** dividir el trabajo. Primero un pase comercial acotado sobre navegación, orden del home, coherencia de información y etiquetado honesto; luego planes y demos solo cuando su alcance y costos estén definidos. No publicar los precios propuestos hasta cerrar esas cifras. Posponer inglés y demos nuevas para proteger tiempo y presupuesto.

**Decisiones pendientes antes de publicar precios:** IGV incluido o separado; alcance de cada nivel; quién asume hosting; selector PEN/USD (tipo de cambio fijo o actualizado); si se lanzan demos de X-Quote y X-Studio en esta fase. No bloquean una auditoría ni cambios de navegación.
## Brief aprobado para implementación y publicación

### Precios y alcance

Usa los precios de Commercial Update 2.0 (PEN): X-Sales AI S/199 / S/499 / S/899+; X-Quote S/149 / S/299 / S/599+; X-Studio S/79 / S/179 / S/349+; Web Express S/249 / S/449 / S/799+. X-Sales AI indica servicio desde S/69 al mes. Todos son precios de entrada para alcances limitados, con CTA de cotización y alcance final por escrito; no convertirlos en compra automática ni dar a entender que el software completo ya está construido. Los consumos de IA/WhatsApp y demás proveedores se detallan y aprueban antes de contratar; no ocultar cargos ni sumar costos sorpresa. Mostrar importes en soles como precio total anunciado y aclarar los límites.

Referencia rápida de mercado consultada el 2026-12-10:
- Landing de agencia en Perú: S/400–S/1,850 antes de IGV; el paquete de entrada suele ser una sola página con plantilla, formulario y WhatsApp. Web Express desde S/249 debe limitarse a una landing con contenido entregado por el cliente, sin dominio/hosting, páginas extra o integraciones.
- Edición de video corto publicada desde S/90 por pieza; X-Studio desde S/79 debe ser solo una edición básica con material del cliente, sin filmación ni licencias de pago.
- Un proveedor peruano publica bots de WhatsApp a S/99/mes con instalación incluida. X-Sales a S/69/mes solo es viable con soporte y consumo acotados; Meta/API/modelo se cotizan por uso y se aprueban de antemano.
- No se encontró un comparable limpio para X-Quote; presentar S/149 como entrada a un flujo acotado, no como un ERP o sistema ilimitado.

Fuentes: https://agenciasdigitales.pe/blog/cuanto-cuesta-una-landing-page-en-peru/ · https://cernextec.com/es/servicios/edicion-video · https://ventixs.com/pricing/ · https://repositorio.indecopi.gob.pe/backend/api/core/bitstreams/2ff03d52-c9e1-4990-8096-f735ba00a35f/content

### Asistencia visual de ChatGPT/Codex

Reutiliza activos existentes y trátalos como ilustraciones conceptuales, nunca como capturas de un producto terminado: `src/assets/marca/chatbot.webp` (X-Sales AI), `src/assets/marca/seccion-precios.webp` o la demo demostrativa de cotizador (X-Quote), `src/assets/marca/seccion-entregables.webp` (X-Studio), `src/assets/marca/web.webp` (Web Express). Usa `alt` descriptivo y carga optimizada. No generar ni comprar imágenes nuevas; no agregar dependencias de pago. Conserva el estilo oscuro/cian/violeta. Las demos deben seguir etiquetadas como demostración.

### Alcance de esta entrega

- Navegación agrupada en Soluciones (4 ofertas), Simulador, Demos, Apps, Empresa y CTA de cotización; no mostrar selector de inglés/idioma hasta que exista una versión traducida completa.
- Reordenar la portada a Hero → 4 ofertas → Simulador → Demos → Tommy IA → Metodología → A medida → Apps → Empresa/internacional (solo datos reales) → FAQ/contacto.
- Tarjetas compactas con visual auténtico/conceptual bien identificado, beneficio, precio desde y CTA. Web Express con igual jerarquía.
- Quitar la etiqueta repetida «Piloto pagado», conservando una descripción honesta del proceso acotado.
- Unificar precios entre catálogo, páginas, FAQ, Tommy, cotizador y JSON-LD; los precios del catálogo en PEN, y el cotizador aún puede pedir presupuesto en USD solo si el texto lo identifica explícitamente como preferencia de presupuesto, no precio de venta.
- No crear demos nuevas ni selector de divisas en esta entrega; usar las demos ya existentes. No cambiar apps.
- Rama/repo tienen cambios locales de documentación de coordinación; preservarlos y no descartar. Revisar `git status`/`diff` antes de editar y desplegar. No incluir `.env`, credenciales ni datos privados en el build.

# Content Engine V4 · 2026-12-14

Codex en codex/content-v4. Alcance, turnos y pruebas en [HANDOFF.md](../HANDOFF.md). Conserva Command, FORJA, PITCH y agenda.

MVP probado localmente en 06cc261. Sin push ni despliegue. Véanse [pruebas y límites](CONTENT_ENGINE.md). El turno de edición queda libre.

# Dharma con prueba gratis · 2026-12-21

Claude en claude/dharma-venta. Dharma deja la clave VIP: campo `trial` (días y enlace) en el esquema de productos, precio con decimales (`formatSoles`) y enlaces directos en tarjeta y ficha. Casero, Prompta y X-Quote no cambian. El cobro vive en la app Dharma, no en este repo.

# Dharma: Acceso Fundador · 2026-12-21

Claude en claude/dharma-fundador. La web app es el producto y el APK y el .exe van como bono (`platforms[].bonus`). `trial.founder` guarda precio, cupo y `feed`; `src/lib/founderOffer.ts` lee ese JSON en el navegador y, con el cupo lleno, muestra `price`. El cupo lo cuenta Dharma con ventas reales, no este repo.

# Dharma: Acceso Fundador a S/ 10 · 2026-12-31

Jefferson bajó el Acceso Fundador de S/ 14.90 a S/ 10 (`trial.founder.price` en `src/content/productos/dharma.md`). El cupo (100) y el precio normal (S/ 19.90) no cambian. El cobro vive en la app Dharma: allí también hay que poner S/ 10.
