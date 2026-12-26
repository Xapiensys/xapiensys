# Roadmap — xapiensys.com v2

> Claude Code: ejecuta **una fase por sesión**. Al empezar, lee `CLAUDE.md` y `docs/ARCHITECTURE.md`. Al terminar, marca las casillas, anota decisiones nuevas en ARCHITECTURE §12 y no inicies la siguiente fase sin aprobación.

Leyenda: `[ ]` pendiente · `[x]` hecho · 🧑 requiere acción humana (cuentas, claves, textos)

---

## F0 — Higiene del sitio actual (antes de migrar, ~1 h)
Objetivo: dejar el sitio en producción sin errores mientras se construye la v2.
- [x] Eliminar el texto suelto `así va ps` después de `</html>` en `index.html`.
- [x] Eliminar `app.py` vacío del repo.
- [ ] 🧑 Crear correo de dominio (ej. `contacto@xapiensys.com`) y reemplazar `xapiensys@gmail.com` en web y JSON-LD.
- [ ] Verificar que `sameAs` apunte a perfiles que existen y enlazan al sitio.

**Aceptación:** HTML válido (validator.w3.org sin errores), deploy en verde.

> Estado (2026-10-30): el sitio viejo se reemplazó por la v2 (F1), así que los dos primeros puntos quedan resueltos. Correo de dominio sigue pendiente (`TODO(xapiensys)` en `src/lib/site.ts`); `sameAs` ya usa las redes oficiales.

---

## F1 — Migración a Astro con paridad visual
Objetivo: misma página que hoy, sobre la nueva arquitectura y más rápida.
- [x] Crear proyecto Astro + TypeScript estricto + adaptador Vercel (antes Netlify) + `@astrojs/sitemap` + Preact.
- [x] Mover fuentes, favicon, logo y og-image a `public/`.
- [x] Extraer variables de `style.css` a `tokens.css`; resto a `global.css` y CSS por componente.
- [x] Crear `site.ts` (NAP único), `Seo.astro`, `SchemaOrg.astro`, `BaseLayout.astro`.
- [x] Partir el `index.html` actual en componentes de `sections/` y `layout/`.
- [x] Reescribir la escena 3D como `Scene3D.ts` con imports por módulo de `three` (npm), niveles de calidad y pausa fuera de viewport. → Hecho en **WebGL nativo** (ver ARCHITECTURE §12: `three` pesaba ~530 KB).
- [x] `MobileMenu` como isla mínima.
- [x] `vercel.json` (antes `netlify.toml`): cabeceras de seguridad y caché, redirect `www → apex`.
- [x] Borrar `vendor/three.module.min.js`.

> Verificado (2026-10-30, build local con compresión): Lighthouse móvil 99–100 / 100 / 100 / 100 en todas las plantillas; home LCP 1.7 s, CLS 0, TBT 0; JS inicial ≈ 3 KB gzip; escena 3D 6 KB (2.5 KB gzip). Revisión visual con Playwright en 360/768/1440. Pendiente: Rich Results Test sobre la URL pública.

**Aceptación:**
- Diferencias visuales mínimas frente al sitio actual en 360/768/1440 px.
- Lighthouse móvil ≥ 95 en las 4 categorías.
- Chunk 3D ≤ 250 KB minificado; JS inicial ≤ 30 KB gzip.
- JSON-LD válido en Rich Results Test.

---

## F2 — Backend base: leads + cotizador
Objetivo: que cada interesado quede registrado y medido.
- [ ] 🧑 Crear BD Postgres (Neon o Supabase), cuenta Resend con dominio verificado y Turnstile. Cargar variables en Vercel.
- [x] Drizzle: `schema.ts` (`leads`, `quotes`, `rate_limits`) + migración.
- [x] `lib/server/`: `db.ts`, `rateLimit.ts`, `turnstile.ts`, `email.ts`.
- [x] `lib/pricing.ts` con las reglas de ARCHITECTURE §7.4 (valores con `TODO(xapiensys)`).
- [x] `POST /api/lead` y `POST /api/quote` según ARCHITECTURE §7.1–7.2.
- [x] Isla `Quoter.tsx` (5 pasos) embebida en home + página `/cotizar`.
- [x] Hero: segundo CTA → "Cotiza tu proyecto en 1 minuto".
- [x] `lib/whatsapp.ts` con código de lead en el mensaje prellenado.
- [x] `/contacto` con formulario, `/gracias` (noindex), `/privacidad`.
- [ ] 🧑 Revisar y aprobar texto de `/privacidad` y precios del cotizador.

> Verificado contra Postgres local: lead guardado con UTM; honeypot descartado; sin consentimiento → 422; 6.º envío/hora → 429; Turnstile rechaza sin token o con token inválido (falla cerrado); precio enviado por el cliente se ignora (el servidor recalcula). Pendiente con cuentas reales: email de Resend y Turnstile con clave real.

**Aceptación:**
- Un lead de prueba aparece en la BD y llega por email en < 10 s.
- Envíos con honeypot lleno o sin Turnstile son rechazados; el 6.º envío en 1 h desde la misma IP devuelve 429.
- El precio no se puede alterar desde el cliente (se prueba manipulando el payload).
- Lighthouse se mantiene ≥ 95.

---

## F3 — Chat IA real
Objetivo: la demo en vivo que vende.
- [ ] 🧑 Elegir proveedor/modelo LLM, crear API key con límite de gasto en el panel del proveedor (doble protección). → (2026-11-08) Elegido **Gemini** (`gemini-3.5-flash-lite`). Falta: cargar `LLM_PROVIDER=gemini` y `LLM_API_KEY` en Vercel y poner tope de gasto en Google AI Studio.
- [x] (2026-11-08) Proveedor `gemini` en `llm.ts` (REST + SSE, sin SDK) junto a `anthropic`.
- [x] (2026-11-08) `ChatDemo` rediseñado como terminal "X/CORE": anillo vivo, escaneo y cursor mientras responde, respeta `prefers-reduced-motion`.
- [x] Tablas `chat_sessions`, `chat_messages`, `usage_monthly`.
- [x] `lib/server/llm.ts` (streaming) y `chatPrompt.ts` (base de conocimiento desde `src/content`).
- [x] `POST /api/chat` con SSE y todos los límites de ARCHITECTURE §7.3.
- [x] Isla `ChatDemo.tsx`: streaming, sugerencias, mini-formulario de lead, modo guiado de respaldo.
- [x] (2026-11-09) Gemini activo en producción. Respuestas en texto plano (`chatText.ts`) y formulario de contacto fiable aunque el modelo no llame la herramienta. Probadas 6 preguntas (comercial, precios, contacto, fuera de tema, cambio de instrucciones).
- [x] (2026-11-09) Asistente IA flotante en todas las páginas (`AssistantDock`, el chat se descarga al abrirlo) + botón "Pregúntale a la IA" en el hero y en los héroes de página.
- [x] (2026-11-09) El asistente se llama **Tommy** (avatar original generado en Higgsfield: `src/assets/marca/tommy*.webp`). Herramienta `poner_musica` en el chat.
- [x] (2026-11-09) **Radio Tommy** (`MusicPlayer`): reproductor flotante, en silencio por defecto, búsqueda libre + sugerencias vía `/api/music` (fragmentos oficiales de 30 s de iTunes) y ecualizador con el audio real.
- [x] (2026-11-09) **Simulador de página web** en `/simulador` (`SiteSimulator` + `/api/simulate`, Gemini con salida JSON y plantilla de respaldo por rubro).
- [x] (2026-11-09) WhatsApp verde en todo el sitio (flotante con burbuja, menú, héroes, CTA) + franja de oferta real (`PromoBar`).
- [x] (2026-11-09) Chat: 40 mensajes por conversación (continúa sola en sesión nueva al llegar al tope), reintentos y modelo de respaldo en Gemini, botón «Reintentar» en vez de pasar a modo guiado ante cortes.
- [x] (2026-11-09) Radio Tommy v2: barra mini minimizable, avance arrastrable, anterior/siguiente; motor YouTube (canción completa) + iTunes de respaldo.
- [x] (2026-11-10) `YOUTUBE_API_KEY` cargada: canciones completas con el reproductor de YouTube, probado en producción (búsqueda, Tommy, adelantar, siguiente, minimizar).
- [x] (2026-11-09) Simulador v2: foto real por rubro (`src/assets/simulador/`), color de marca, secciones «Cómo funciona» y franja final, animación de construcción, pantalla completa y vista celular con container queries.
- [x] (2026-11-09) Imágenes en todas las secciones de texto (`SectionVisual` + `sectionVisuals` en `lib/visuals.ts`).
- [x] (2026-11-10) Sin precios públicos: todo «cotización a tu medida» (servicios, FAQ, cotizador, chat, CTA, JSON-LD). El estimado interno queda solo para el equipo.
- [x] (2026-11-10) Navegación sin recarga (`ClientRouter`): la música y Tommy siguen entre páginas; scripts migrados a `onPageLoad` (`src/lib/pageLifecycle.ts`).
- [x] (2026-11-10) Pantalla de carga una vez por sesión (`IntroLoader`), barra de progreso y transición entre páginas; sonidos sutiles de interfaz con interruptor (`src/lib/sfx.ts`).
- [x] (2026-11-10) CSP compartida entre páginas (`integrations/csp-union.mjs`): con navegación sin recarga ya no se bloquean estilos. Probado en navegador real (escritorio y celular): música y Tommy persisten, 0 errores de consola; Lighthouse móvil 100/100/100/100.
- [ ] 🧑 Definir una promo de lanzamiento real (descuento, cupos o fecha) para `PromoBar` — hoy solo muestra el diagnóstico gratuito.
- [ ] Set de 20 preguntas de prueba (comerciales, fuera de tema, intentos de cambiar instrucciones) y revisar respuestas.

> Verificado con un servidor que simula la API de Anthropic: streaming SSE, historial de 10 turnos, señal de formulario (herramienta `mostrar_formulario_contacto`), lead con `source: "chat"` vinculado a la sesión, y los límites (12 mensajes/sesión, 5 sesiones/IP/día, tope mensual, sin LLM → modo guiado). Pendiente con API key real: latencia del primer token y el set de 20 preguntas.

**Aceptación:**
- Primer token visible en < 1.5 s.
- Fuera de tema → redirige amablemente; intento de cambiar instrucciones → no cede.
- Al superar cualquier límite → modo guiado + WhatsApp, sin error visible.
- Lead creado desde el chat aparece con `source: "chat"`.

---

## F4 — Estructura silo y contenido SEO
Objetivo: páginas que rankean para búsquedas de compra.
- [x] Colecciones `servicios`, `soluciones`, `proyectos`, `faq` con esquemas Zod.
- [x] 4 páginas de servicio y 3 de sector con las plantillas de ARCHITECTURE §4.
- [x] Hubs `/servicios`, `/soluciones`, `/proyectos`; página `/empresa`.
- [x] Breadcrumbs + `BreadcrumbList`; `Service` en servicios.
- [x] OG image por página generada en build.
- [x] Menú y footer con la nueva navegación; enlazado interno según reglas.
- [x] Home reorganizado según ARCHITECTURE §5 (sectores, laboratorio, inversión, FAQ).
- [ ] 🧑 Revisar textos: 1 palabra clave principal por página, sin canibalizar (dos páginas no apuntan al mismo término).

> Verificado: un H1 por página, jerarquía sin saltos, títulos ≤ 60 y descripciones únicas, canonical correcto, JSON-LD parseable en todas; rastreo interno sin enlaces rotos; sitemap con 18 URLs indexables.

**Aceptación:**
- Todas las páginas: un H1, title/description únicos, canonical correcto, JSON-LD válido.
- Sitemap con todas las URLs indexables; sin enlaces rotos (`linkinator` o similar).
- Lighthouse ≥ 95 en todas las plantillas.

---

## F5 — Medición y presencia local
- [x] `lib/analytics.ts` + GA4 diferido + todos los eventos de ARCHITECTURE §9.
- [x] Captura de UTM y `landing_path` enviada con cada lead.
- [ ] 🧑 Search Console: enviar sitemap, revisar cobertura.
- [ ] 🧑 Google Business Profile: crear/verificar con el mismo NAP de `site.ts`, categoría "Diseñador de sitios web" / "Consultor de software", enlace al sitio.
- [ ] 🧑 Configurar conversiones en GA4 (`lead_submit`, `cta_whatsapp_click`).

**Aceptación:** los eventos aparecen en GA4 DebugView; un lead de prueba muestra su UTM en la BD.

---

## F6 — Laboratorio de demos y panel (opcional, después de tener tráfico)
- [x] (2026-11-06) Demos navegables en `/demos/ferreteria`, `/demos/clinica`, `/demos/constructora` (ver `docs/LANZAMIENTO.md`). Faltan sus métricas medidas. (2026-11-09) Capturas reales como portada en `src/assets/proyectos/<slug>/portada.webp`; imágenes de marca por sector en `src/assets/marca/sector-*.webp` (fuente única: `src/lib/visuals.ts`). Original: 3 demos propias (Clínica, Constructora, Comercio) como páginas en `/proyectos/[slug]`, cada una etiquetada "Demo" y con métricas técnicas medidas. → Las páginas existen ("En construcción"); faltan las demos navegables, sus capturas (`src/assets/proyectos/`) y sus métricas.
- [x] Panel `/admin` protegido (auth simple o proveedor externo) para ver leads, cambiar estado y notas. → Contraseña `ADMIN_PASSWORD` + cookie firmada, filtros, búsqueda por campaña, conversación del chat, exportación CSV.
- [x] Panel ampliado (2026-12-08), solo con `ADMIN_PASSWORD` (Jefferson):
  - `/admin/estadisticas`: contador de visitas propio, sin cookies (tabla `page_views`, beacon a `/api/pv`, visitante = hash de IP + navegador + día). Muestra visitantes, vistas, leads, conversión, celular, día a día, páginas y orígenes (utm o referrer).
  - `/admin/guiones`: tablero de guiones de video. Lee `panel/data.json` del repo `videos-agencia` (`GUIONES_DATA_URL`, `GUIONES_DATA_TOKEN` si el repo es privado), con caché de 60 s y sin redesplegar. Incluye puerta de calidad, edición local con "Copiar cambios para Claude", teleprompter y máquina de ganchos.
- [ ] 🧑 Mencionar en `/privacidad` el contador de visitas propio (sin cookies, hash diario, sin IP en claro).
- [ ] 🧑 Configurar `ADMIN_PASSWORD` en Vercel.
- [ ] Cuando exista el primer cliente con permiso: primer `proyectos` con `type: "caso"`.

---

## F7 — Prospección y conversión (2026-10-31)
- [x] Landing `/diagnostico` para enlaces de prospección (prellenado con `?empresa=&sector=`, guarda la web del prospecto).
- [x] Correo de confirmación al cliente con su código y el siguiente paso.
- [x] Botón "Agendar una llamada" configurable (`PUBLIC_BOOKING_URL`) en resultado del cotizador, chat, contacto, gracias y CTA final.
- [x] Sistema de imágenes `src/assets/` (AVIF/WebP) + `cover`/`gallery` en proyectos. Guía: `src/assets/README.md`.
- [x] Guía de prospección con UTM y plantillas: `docs/PROSPECCION.md`.
- [x] 🧑 Diagnóstico confirmado: **Diagnóstico Digital Gratuito de 15 minutos** (2026-10-31).
- [ ] 🧑 Crear el enlace de agenda (Cal.com o Calendly) y cargarlo en `PUBLIC_BOOKING_URL`.
- [x] Teléfonos internacionales (2026-11-20): se guardan en E.164 (`src/lib/phone.ts`), con el país de `x-vercel-ip-country` si el cliente no escribe el código. "Responder por WhatsApp" del correo y de `/admin` ya funciona con México, Colombia, Chile, etc. Corregido a mano el primer lead extranjero (XP-6365, México).
- [x] Respuesta automática de WhatsApp por código `XP-####` (`/api/whatsapp`, Cloud API de Meta) con aviso por correo. Probado en local (verificación, firma, envío). Guía: `docs/WHATSAPP_BOT.md`.
- [ ] 🧑 Activar el bot de WhatsApp en Meta y cargar `WHATSAPP_*` en Vercel (pasos en `docs/WHATSAPP_BOT.md`).
- [ ] 🧑 Cargar en Vercel (producción) `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` e `IP_HASH_SALT` (hoy faltan: el anti-bot está apagado).
- [x] Sección **Productos** (2026-12-02): `/productos` en el menú y el footer, colección `src/content/productos/` y ficha de **Dharma** con descarga para Windows, Android y acceso web. La versión y el enlace de Windows se leen en vivo de `latest.json` (Vercel Blob, permitido en `connect-src`) y solo cambian si el `.exe` nuevo ya existe; si no, quedan los valores del `.md`.
- [x] Nuevo producto **Koti** en `/productos` (2026-12-03): cotizador profesional en 30 segundos (modo chat/voz tipo WhatsApp, 4 estilos editoriales, tarjeta HD + PDF A4 y modo Pro) con versiones para Windows (`.exe` portable), Android (`.apk` firmado vía GitHub Releases en `Xapiensys/koti`) y navegador/PWA, conectado a `latest.json` en `xapiensys.com/koti`.
- [x] Producto **Casero** (2026-12-03): app para caseros (cuartos, inquilinos, sub-medidores de luz y agua, cobros, recibos por WhatsApp). Repo propio en `Desktop/Casero` (PWA local primero, lista para Play Store vía TWA; ver su README). Ficha en `/productos` con portada de capturas reales y textos de la página actualizados a los dos productos.
- [x] Casero publicado (2026-12-03) en https://casero-xapiensys.vercel.app (Vercel, equipo `xapiensys`, proyecto `casero-xapiensys`); la ficha ya apunta ahí.
- [ ] 🧑 (Opcional) Dominio propio `casero.xapiensys.com` para Casero, recomendado antes de Play Store.
- [ ] 🧑 Casero en Play Store: cuenta de desarrollador, Bubblewrap, `assetlinks.json` y ficha (íconos y capturas en `Desktop/Casero/store/`).
- [x] Reestructura a **marca de productos** (2026-12-03): portada con productos primero (hero nuevo + catálogo justo después), servicios reencuadrados como «A medida», menú con Productos primero (Simulador al footer), footer con columna de productos, `/empresa`, tagline/description de marca y prompt de Tommy con el catálogo. `/productos` es ahora un catálogo agrupado (Para tu negocio · Para ti · Para empresas · Próximamente) y cada producto tiene su página `/productos/<id>` con `SoftwareApplication` y OG propia.
- [x] Hero **evolution.run()** (2026-12-08): primate → homínido → humano → cyborg → androide con barrido de luz (`islands/evolution.ts`, HUD con etapas, pausa y repetir), planeta 3D en WebGL nativo de un solo triángulo que se arrastra con mouse/dedo/flechas (`islands/PlanetScene.ts`, ~3,6 KB gzip, solo en dispositivos aptos; si no, disco CSS) y cabecera transparente en la portada. Retratos generados para la marca en `src/assets/marca/evolucion/`. Pendiente: Lighthouse móvil de `/` tras el cambio.
- [x] SEO de marca y coherencia visual (2026-12-08): el home se posiciona como "agencia de software y sistemas de tecnología" (title, H1/lede, `WebSite` con `alternateName` para que Google muestre el nombre del sitio y deje de corregir a "Xapiens"); `/empresa` ya no lleva "(Xapiens)" en el title; FAQ "¿Qué es Xapiensys?" con `FAQPage` JSON-LD; `/llms.txt` generado desde las colecciones para asistentes de IA. Cabecera del hero (logo en texto, menú centrado, CTA contorneado) en todo el sitio; botones blancos/contorneados, títulos Space Grotesk 300 con acento lavanda y etiquetas `›` de terminal en todas las subpáginas. Pendiente fuera del código: pedir indexación del home en Search Console y crear el Perfil de Empresa en Google.
- [x] Producto **Prompta** (2026-12-09): convierte una idea o un prompt inicial en una instrucción clara en cinco pasos, adaptada a ChatGPT, Claude, Gemini, Copilot u otra IA; revisar, copiar y guardar. Grupo «Para ti», solo web, publicada en https://prompta.unitedkangaroo16.chatgpt.site/. La ficha no anuncia llamadas a APIs de modelos ni inicio de sesión con Google (aún no existen). Logo y portada son gráficos propios (`src/assets/productos/prompta/`), no capturas.
- [ ] 🧑 Prompta: confirmar la versión publicada antes de publicar (la ficha muestra 1.0.0 como valor provisional NO verificado, `TODO(xapiensys)` en el `.md`) y, si se quiere, reemplazar la portada por capturas reales de la app.
- [ ] INFA y siguientes: un `.md` por producto en `src/content/productos/` (ver ARCHITECTURE, sección de rutas).

**Verificado:** Lighthouse móvil 100/100/100/100 en `/`, `/diagnostico`, `/cotizar` y una página de proyecto; flujos de diagnóstico, cotizador, chat y contacto en navegador; panel probado contra Postgres (login, bloqueo tras 5 intentos, CSRF, cambio de estado, CSV).

---

## F8 — Commercial First (2026-12-09)

Dirección en `docs/ESTRATEGIA.md`: el sitio vende primero un catálogo cerrado y listo para facturar; las apps propias, el simulador y lo a medida siguen vivos, más abajo, como «Más de Xapiensys».

- [x] Colección `src/content/ofertas/` (Zod en `content.config.ts`): **X-Sales AI** (planes desde S/199 y servicio mensual desde S/69), **X-Quote** (desde S/149), **X-Studio** (desde S/79 por edición básica) y **Web Express** como servicio base (desde S/249 en Perú); precios de entrada con alcance limitado, centralizados en `src/lib/catalogPricing.ts`. Cada una con problema, beneficio, alcance, lo que se cotiza aparte, precio de entrada en soles y camino claro para cotizar.
- [x] Páginas `/x-sales`, `/x-quote`, `/x-studio`, `/web-express` (`src/pages/[oferta].astro`) con `Service` + `BreadcrumbList`, OG propia, demo solo si existe (Tommy para X-Sales, Koti etiquetado «Referencia real · no es X-Quote», simulador para Web Express) y formulario de cotización con el producto preseleccionado.
- [x] Portada nueva: hero «Software, automatización y contenido que impulsan tu negocio» (se mantienen evolución y planeta), CTA «Cotizar proyecto» / «Explorar soluciones», catálogo, proceso con piloto pagado, «Reglas claras» (compromisos de la estrategia §6), chat, y debajo «Más de Xapiensys»: apps, simulador, demos y a medida. TechProof, ValueMatrix, SectorsGrid y PricingHint salen de la portada pero no se borran.
- [x] Formulario de solicitud (`QuoteRequest.astro`, `source: 'solicitud'`): producto, nombre, empresa, contacto, país, necesidad y presupuesto opcional; validado con Zod en `/api/lead`, honeypot, Turnstile, rate limit y consentimiento Ley 29733. Sin BD ni Resend responde 503 y la página lo dice con salida a WhatsApp: nunca simula un envío exitoso. Funciona sin JS (POST + redirect).
- [x] Menú, footer (columna Soluciones), `/cotizar` (solicitud primero, cotizador a medida después), FAQ de precios y piloto pagado, `llms.txt`, panel `/admin` con la nueva fuente y los productos.
- [x] Corregido el `pattern` del teléfono (inválido con el flag `v` de los navegadores) en los tres formularios.
- [ ] Probar el envío real de una solicitud en un preview de Vercel (BD + Resend) y verla en `/admin`.
- [x] Hero de evolución (2026-12-10): el barrido de luz `.evo-scan` se anima con `transform` en vez de `left` (era el 100 % del CLS: 0,064–0,083 → 0); la primera etapa (LCP en móvil) sin `decoding="async"` y con `sizes` ajustado al ancho real (en el móvil de Lighthouse baja de la versión de 1280 px a la de 960 px). Probado `content-visibility: auto` en las secciones de la portada: sin mejora medible, se descartó.
- [ ] Lighthouse móvil en el preview de Vercel. En local (build con brotli, alternando antes/después) la portada queda en LCP 2,1–2,2 s (antes 2,3 s) y CLS 0; TBT y Performance no son fiables en esta PC (índice de CPU de Lighthouse entre 500 y 3300 por carga de otros programas). Si el preview sigue sobre 2,0 s de LCP, lo siguiente es lo que corre antes del primer pintado: el script de `ClientRouter` y el estilo/maquetado de toda la portada.
- [ ] 🧑 Confirmar o ajustar precios, alcances y textos de `src/content/ofertas/*.md` antes de publicar.
- [x] Catálogo final (2026-12-10): **3 soluciones principales** (X-Sales AI, X-Quote, X-Studio) + **3 apps como plus** (Casero, Dharma, Prompta, esta última traída de `main`); Web Express sigue como servicio base. **X-Quote reemplaza a Koti**: Koti sale del catálogo (`koti.md` borrado, recuperable desde git), `/productos/koti` redirige a `/x-quote` (301 en `vercel.json`) y X-Quote ya no la muestra como demo. Se mantienen `/koti` (PWA), `/koti/latest.json`, el `.exe` y `/api/koti-apk` para quien ya la instaló. La sección de apps de la portada cuenta las apps publicadas («tres apps listas para usar»).
- [ ] Versión en inglés de las páginas de oferta (estructura bilingüe pendiente).

## F9 — Tienda de cierre rápido: Combo Navidad (2026-12-10 → 2027-01-10)

- [x] Combo de Navidad, configurado en `src/lib/promo.ts` (`isComboActive`): hero «Asistente con IA en WhatsApp + web por S/ 300 pago único», S/ 0 de adelanto, CTA a WhatsApp con mensaje prellenado y al simulador (`#simulador`). Sección `ComboOffer.astro` con los 3 pilares y el desglose. El «por separado» (S/ 714) se calcula sumando los precios de lista del sitio, nunca a mano. La franja superior anuncia el combo.
- [x] Modo tienda: las 4 ofertas muestran su precio («S/199 + consumo según uso», «S/249 pago único», «S/149 pago único», «desde S/79 por pieza») y un botón «Pedir por WhatsApp» (`storeLabels` en `catalogPricing.ts`).
- [x] Apps con precio (`price` en `src/content/productos`): Casero S/ 49, Dharma S/ 39, Prompta S/ 29. Cada tarjeta tiene «Comprar acceso» por WhatsApp y «Tengo clave de acceso / Soy cliente».
- [x] Los enlaces de descarga y apertura salieron del HTML estático. El modal VIP (`VipModal.astro` + `src/lib/vipLinks.ts`) envía la clave a `POST /api/vip`, que la compara con `VIP_ACCESS_KEY` en el servidor (Zod, mismo origen, 5 intentos cada 15 min por IP) y devuelve los enlaces de X-Quote (hoy Koti), Casero, Dharma y Prompta. El navegador guarda solo los enlaces y la hora (30 días), nunca la clave. «Cerrar sesión VIP» vuelve a bloquear.
- [x] «Cómo trabajamos» con muestra en vivo (S/ 0 adelanto) y entrega con pago único; se quitó el «anticipo del 50 %» de la FAQ y de las páginas de oferta. Tommy prioriza el combo y cierra hacia WhatsApp o el simulador.
- [x] Revisión de Codex (copy, diseño VIP, prompt de Tommy) incorporada; probado en local: clave errónea, clave válida, persistencia al recargar y cierre de sesión; vista en 360, 768 y 1440 px.
- [x] Campaña visual de Navidad (2026-12-10, aprobada por Jefferson): combo a **S/ 299** y precios de Navidad de ~20 % en todo el catálogo (X-Sales S/ 159, Web Express S/ 199, X-Quote S/ 119, X-Studio desde S/ 59; Casero S/ 39, Dharma S/ 29, Prompta S/ 19), con el precio de lista tachado. Todo en `xmasPrices` de `src/lib/promo.ts`. Colores de campaña en `tokens.css` (`--color-xmas-*`), sección del combo como tarjeta regalo con todo lo que incluye, ahorro y cuenta regresiva real (`Countdown.astro`), insignias «−20 % Navidad» en tarjetas y fichas, y Tommy con los precios de Navidad. Margen de los nuevos precios sin validar con costos.
- [x] Dharma se vende sin clave (2026-12-21): `trial` en `src/content/productos/dharma.md`. La ficha enlaza directo a la app, que da 7 días gratis y cobra S/ 19.90 una sola vez en la propia cuenta. Precio de lista único, fuera de `xmasPrices` (sin tachado). El valor por separado del combo baja solo, porque se calcula. A quien compre el combo se le activa Dharma en la app: Ajustes → Ventas, con su correo.
- [ ] 🧑 Crear `VIP_ACCESS_KEY` en Vercel (Production y Preview) antes de publicar.
- [ ] 🧑 Definir cuántas conversaciones trae el paquete inicial y cuánto dura el acceso VIP (`TODO(xapiensys)` en `promo.ts`).
- [ ] 🧑 Redesplegar el 11 de enero de 2027 para retirar la oferta (el sitio es estático).
- [ ] Lighthouse móvil de la portada en el preview de Vercel.

## F10 — Cuentas de clientes (2026-12-11)

Guía de claves y uso diario: `docs/CUENTAS.md`.

- [x] `/ingresar`: Google (Gmail), Facebook, GitHub, teléfono con código de WhatsApp y correo o teléfono con contraseña. Cada método aparece solo si tiene sus claves; sin `AUTH_SECRET` el sitio sigue igual.
- [x] `/cuenta`: compras con su avance, apps compradas, solicitudes, datos, métodos de ingreso, cierre de sesiones y eliminación de la cuenta.
- [x] `/admin/clientes`: registrar ventas (también desde un lead) y cambiar su estado. Se vinculan al cliente por correo o teléfono verificado.
- [x] «Ingresar» / «Mi cuenta» en la cabecera, política de privacidad actualizada y migración `0005_cuentas` (solo agrega tablas y una columna).
- [x] Probado en local contra Postgres de prueba: 70 controles automáticos del flujo, build de producción con y sin claves, vistas en 360, 768 y 1440 px, foco con teclado y Lighthouse móvil de `/ingresar` 100 en Performance (94 en una de cuatro corridas), Accessibility y Best Practices (SEO baja a propósito: `noindex`).
- [x] `AUTH_SECRET` creado en Vercel (Production, sensible) y producción redesplegada el 2026-12-12: correo + contraseña activo en `/ingresar`.
- [x] Legibilidad (2026-12-12): la barra de avance de cada compra nombra sus pasos (Pedido · Pagado · En curso · Entregado) y dice qué sigue; `/ingresar` explica en celular para qué sirve la cuenta y muestra un ejemplo en el campo de correo.
- [ ] 🧑 Crear las claves de Google, Facebook, GitHub y la plantilla de WhatsApp en Vercel.
- [ ] 🧑 Revisar el nuevo texto de `/privacidad` (sigue siendo borrador legal).
- [ ] Probar cada método con sus claves reales en producción (el regreso desde Google, Facebook y GitHub no se puede probar sin ellas).

---

## Ajustes de portada en PC (2026-12-12)

- [x] Hero: texto, botones y las 4 soluciones van en una sola columna en flujo; ya no se enciman en pantallas bajas o anchas (probado en 1024×700, 1280×720, 1366×650, 1440×900, 1841×640 y 1920×1080). Tipografía según ancho y alto, velo suave detrás del texto y figura que no invade la columna.
- [x] Catálogo: las 4 tarjetas comparten filas (subgrid); título, texto, precio y botones quedan a la misma altura.
- [x] Pie de página: enlaces en gris claro con cian al pasar el mouse.
- [ ] Lighthouse móvil y de escritorio en producción tras publicar.

---

## F11 — Xapiensys Command: PITCH + ADMIN (núcleo implementado, 2026-12-14)

Plan, reparto Claude/Codex y criterios en `docs/PITCH_PLAN.md`.

- [ ] F11.0 Productos listos para mostrar: demo propia de X-Quote, muestras de X-Studio, Tommy en modo negocio, prueba de humo de Casero, Dharma y Prompta.
- [x] F11.1 Cimientos: contrato `src/lib/pitch/contract.ts`, fixtures, migración `0006_equipo`, hub en `/equipo`. Temas: personalidades obra, taller, clínica, mercado y estudio en `variants.css` (solo «otro» usa la base). Guion de campo con objeciones, `/equipo` sin conexión (Service Worker) y captura de Maps sin terminal (marcador del navegador). Contenido: tablero simple de videos en `/equipo/contenido` (estudio V4 en `/avanzado`) con acceso en el hub; guiones por versión (v1, v2…) con puntaje 1–100, versión definitiva que cierra el proyecto, registro por mes y calendario.
- [x] F11.2 ADMIN: radar con importación de Maps sin API (`npm run maps` o CSV), puntaje A/B/C, ruta del día con enlace de Maps, registro de visita, puente a leads. Falta: primera corrida real del script en la laptop.
- [ ] F11.3 FORJA: hecho con arte por código (sin fotos de Google), textos de plantilla o IA sin datos inventados y enlace privado `/p/[token]` de 5 días. Falta: temas dirigidos por rubro y revisión AA de las 5 paletas.
- [ ] F11.4 PITCH: hecho con 8 escenas, modos Express/Completo/Libre, notas, ensayo con negocios ficticios y registro de sesión. Falta: Service Worker para recargar sin conexión.
- [ ] F11.5 Pulido audiovisual del hub y del reproductor.
- [ ] F11.6 Recalibrar puntaje y pitch con 50 visitas.
- [x] (2026-12-26) Acceso a PublicadorX: módulo PUBLICADOR en el hub y enlace en la barra de `/equipo` (`src/lib/equipo/publicador.ts`). Conserva su propia contraseña.
- [ ] 🧑 Decisiones de §7 del plan (Google Cloud y tope, usuarios, dispositivo, zonas, enlace privado, fotos).

---

## F12 — Preparador de demos (implementado, 2026-12-24; sin desplegar)

La web de muestra de cada negocio se prepara, se muestra, se entrega y se publica como caso dentro de PITCH, en `/equipo/pitch/demos`. El pitch es lo que ve el cliente; la web se abre desde ahí.

- [x] F12.1 Captura de Maps: teléfono, web, horario, reseñas y hasta 6 fotos del local. Se pausa si la pestaña queda oculta (Maps no dibuja la ficha en segundo plano) y avisa cuántas fichas no abrieron.
- [x] F12.2 Plantillas Mesa, Calma y Fuerza (además de la clásica) con pedido, reserva o cotización que termina en WhatsApp.
- [x] F12.3 Tablero y editor con guardado solo, vista en vivo, «Traer» datos de su web, carta pegada como texto, color de marca y aviso de edición simultánea. Si la página enlazada no nombra al negocio, no copia nada hasta confirmarlo.
- [x] F12.4 Pitch conectado: abre con sus fotos y un producto real, y «Ver tu página» lleva a su web desde la portada, la cinemática y la propuesta. Al dueño se le envía `/p/<token>/pitch`; compartir abre también la web por el mismo plazo. «Quiero esta web» mueve el negocio a «Quieren su web».
- [x] F12.5 Entrega: .zip estático e independiente (Lighthouse móvil 95–99, LCP 2.0 s, medido en local) con pasos para dominio y repo privado.
- [x] F12.6 Casos: `/proyectos` muestra solo webs publicadas con permiso del dueño (`/api/casos`).
- [ ] F12.7 🧑 Desplegar (la migración 0008 corre sola) y volver a guardar el marcador «Capturar a Xapiensys» en la barra de favoritos.
- [ ] F12.8 🧑 Decidir el hosting de los clientes: el plan gratuito de Vercel no admite uso comercial.
- [ ] F12.9 Primera entrega real de punta a punta (dominio, DNS y pedido de prueba).

---

## Prompt de arranque por fase (para pegar en Claude Code)

```
Lee CLAUDE.md, docs/ARCHITECTURE.md y docs/ROADMAP.md completos.
Vamos a ejecutar la fase F<N>. Antes de escribir código:
1) resume en 5 líneas qué vas a hacer y qué archivos vas a crear o tocar,
2) lista lo que necesitas de mí (marcado 🧑) y espera mi confirmación.
Luego implementa, verifica los criterios de aceptación de la fase con comandos reales
(build, check, Lighthouse) y termina con un resumen de lo hecho y lo pendiente.
```

## Content Engine V4 · rama local del 14 de diciembre

- [x] Prototipo funcional privado, contrato, copia recuperable y banco inicial. Ver [auditoría y pruebas](CONTENT_ENGINE.md).
- [x] Ensayos locales de la corrección del pedido en dos formatos, en videos-agencia.
- [ ] Revisión humana del candidato 03, voz, montaje del pilar y auditoría del máster.
- [ ] Cortes y publicaciones reales, seguimiento y autorización independiente de despliegue.
