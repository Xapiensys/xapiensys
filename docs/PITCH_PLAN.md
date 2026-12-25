# F11 — Xapiensys Command: PITCH + ADMIN

Plan maestro del sistema interno de venta en campo. Estado: **núcleo implementado** (2026-12-14): ver §0.1 (decisiones vigentes) y §9 (qué está hecho y qué falta).
Responsables: Claude Code (núcleo) y Codex · ASTRA 6.3 (temas, guiones y revisión). Dirige y aprueba: Jefferson.

> Una línea: el vendedor entra a `/equipo`, ve dos mundos (ADMIN y PITCH) como en el menú de una consola; en ADMIN encuentra negocios en Google Maps, los califica y arma su ruta; en PITCH abre la demo que el sistema ya preparó para ese negocio (su web, con sus fotos y sus colores) y la presenta en pantalla completa con X-Sales, X-Quote y X-Studio funcionando encima. El resultado de cada visita vuelve a ADMIN y alimenta lo que funciona.

---

## 0. Lo que cambiaría del pedido original

Antes de construir, seis correcciones. Cada una protege la venta, no el ego del sistema.

1. **No generar la web delante del cliente.** La generación (Maps → fotos → estilo → textos) tarda entre 20 y 60 s y depende de la red. En una bodega de Lima con 4G irregular, eso es un silencio incómodo. La demo se **prepara antes** (la noche anterior o en la mañana, al armar la ruta) y el pitch corre **sin conexión**. En vivo solo se muestra lo que ya está ensayado.
2. **El pitch se diseña para el mostrador, no para la sala de directorio.** El dueño de una PyME atiende mientras te escucha. Hay que tener una versión de **90 segundos** (la que más se usará) y otra de **5 minutos** (cita agendada). La de 90 s es la que define el diseño; la larga se construye encima.
3. **«El mejor estilo corporativo» no lo inventa una IA desde cero.** Eso es exactamente lo que produce el look genérico de IA. Lo que funciona: **8 temas dirigidos a mano** (uno por familia de rubro), con su retícula, tipografía, ritmo y movimiento propios, que el sistema **parametriza** con la paleta extraída de las fotos o el logo del negocio, sus fotos reales y textos escritos para ese negocio. La IA escribe y elige; el diseño lo ponen los temas.
4. **Fotos de Google Maps: sí, pero en privado y con atribución.** La API de Places permite mostrar las fotos de un lugar con su atribución; no permite guardarlas de forma permanente ni publicar una web con la marca de un tercero. Por eso la demo es **privada** (enlace con token, `noindex`, caduca a los 30 días), lleva la franja «Propuesta de Xapiensys · no es el sitio oficial de {Negocio}» y las fotos se sirven a través de nuestro servidor sin guardarlas. Scrapear Maps queda descartado: viola los términos y se rompe.
5. **Primero que funcione la venta, luego el espectáculo.** El menú tipo PS5 se construye en dos pasos: una versión sobria y funcional en la primera semana, y el pulido audiovisual (sonido, transiciones, fondo 3D) cuando ADMIN y PITCH ya se usaron en visitas reales. Pulir algo que nadie ha usado en campo es la forma más cara de equivocarse.
6. **PS5 en el lenguaje de interacción, no en la estética gamer.** Tomamos de la consola lo que la hace sentir de calidad: mosaicos grandes con foco que respira, fondo que cambia con la selección, sonido corto en cada movimiento, transiciones continuas, navegación total con teclado y control. La paleta, la tipografía y la sobriedad siguen siendo las de Xapiensys (SpaceX/Tesla). Nada de neón saturado, glitch, fuentes «gaming» ni partículas por todas partes: el cliente es un empresario, no un jugador.

## 0.1 Decisiones de Jefferson (2026-12-14) — reemplazan lo que contradigan más abajo

1. **Sin Google Cloud ni API de Places.** Verificar la cuenta retiene S/ 95 en la tarjeta. Los datos de Maps entran por **importación** (JSON/CSV): el script local `npm run maps` (Playwright, ventana visible, pausas de 2.5–6 s, tope de 60 por corrida, se detiene ante captcha) o un CSV de cualquier herramienta. Guía y avisos: `scripts/maps/README.md`. Se descarta todo lo que en este plan dice `GOOGLE_MAPS_API_KEY`, Place Details, mapa JS o costo de Places. Aviso honesto: automatizar la web de Maps va contra sus términos; se usa a ritmo humano, para prospección propia y en volúmenes bajos.
2. **`/equipo` lo usa solo Jefferson** (la sesión de `/admin`). Usuarios y roles, más adelante.
3. **Campo: laptop** para el pitch y **celular** para registrar la visita y mandar el enlace por WhatsApp.
4. **Arranque: Villa El Salvador y San Juan de Miraflores**; ferreterías, talleres mecánicos y clínicas/comercios locales.
5. **Enlace privado de la demo: 5 días** desde que se activa (urgencia). Se puede renovar desde la ficha.
6. **Sin fotos de Google** *(reemplazado el 2026-12-24 por pedido de Jefferson: el preparador usa las fotos públicas del negocio en su propuesta; son del negocio o de quien las tomó, así que se pide permiso antes de publicar. Automatizar Maps va contra sus condiciones: usar con pocas fichas y a ritmo humano)*. El arte de cada demo se **dibuja por código** según el rubro (`RubroArt.astro`), con el monograma del negocio: cero stock, cero derechos de terceros, y la regla de `CLAUDE.md` se cumple.

> Discrepancia registrada: `CLAUDE.md` dice «nunca gamer». Se sigue el pedido de Jefferson (calidad audiovisual de consola) dentro de los tokens y la sobriedad de `CLAUDE.md`.

---

## 1. Experiencia: recorrido completo

```
/equipo (login) ──► HUB ──┬──► ADMIN ── Radar (Maps) → Objetivos (A/B/C) → Ruta del día → Visita → Resultado
                          │                                   │
                          │                                   └─► «Preparar demo» ─► FORJA (genera la web)
                          │
                          └──► PITCH ── Demos listas ─► Reproductor a pantalla completa ─► Cierre (QR + WhatsApp)
                                                                     │
                                                                     └─► Resultado de la visita ─► ADMIN
```

### 1.1 HUB (`/equipo`)

- **Arranque**: secuencia de 2,5 s (solo la primera vez del día; se salta con cualquier tecla). Logo que se arma por trazos, una línea de estado real («3 visitas hoy · 2 demos listas · última sincronización 07:42»), fundido al hub.
- **Dos mosaicos grandes**: `ADMIN` y `PITCH`. Al enfocar uno, crece 6 %, su borde se ilumina con un barrido de luz cian y el fondo completo cambia a su «arte»: el de ADMIN es un mapa nocturno de Lima en líneas finas con los objetivos como puntos; el de PITCH, la última demo preparada en un marco de laptop con desenfoque de profundidad.
- **Cada mosaico muestra datos vivos**, no decoración: ADMIN → «12 objetivos A · ruta de hoy: 8 paradas en Miraflores»; PITCH → «Ferretería El Sol · lista · 90 s».
- **Fila inferior** de accesos rápidos: Ruta de hoy, Última demo, Leads (`/admin`), Clientes (`/admin/clientes`), Descargar para sin conexión.
- **Control**: flechas, Tab, Enter, Esc. Funciona con un presentador inalámbrico (envían RePág/AvPág) y con un mando por Gamepad API como extra.
- **Sonido**: síntesis con Web Audio (sin archivos): un «tic» de 40 ms al mover el foco, un acorde corto al entrar. Apagado por defecto en la calle, encendido en reuniones; una tecla lo cambia.

### 1.2 ADMIN — Radar y ruta

| Pantalla | Qué hace |
|---|---|
| **Radar** | Mapa de Google con buscador: rubro + zona («ferreterías en Surquillo»). Resultados como puntos coloreados por prioridad y lista lateral. Botón «Agregar a objetivos» (uno o todos). |
| **Objetivos** | Tabla y tarjetas con puntaje 0–100, prioridad A/B/C, productos que encajan («sin web → Web Express», «muchas reseñas sin respuesta → X-Sales»), estado y próxima acción. Filtros por distrito, rubro y estado. |
| **Ruta del día** | Selecciona 6–10 objetivos; el sistema los ordena por cercanía y genera el enlace de Google Maps con paradas (gratis, sin la API de rutas). Botón «Preparar demos de la ruta» y «Descargar para sin conexión». |
| **Visita** | Desde el celular, en la puerta: cronómetro, «mostré la demo», resultado en dos toques y nota por voz o texto. |
| **Resultados** | Embudo real: visitados → demo vista → interesados → propuesta → ganados, por rubro, distrito, producto y versión del pitch. Solo datos medidos. |

**Estados del objetivo**: Nuevo → En ruta → Visitado → Demo mostrada → Interesado → Propuesta → Ganado / Perdido / No volver. «Perdido» exige motivo (precio, no decide, ya tiene, no interesa, volver en…). «Interesado» crea un lead `XP-####` en la tabla existente: el resto del embudo (`/admin`, `/admin/clientes`, compras, «Mi cuenta») ya existe y no se duplica.

**Puntaje (primera versión, ajustable con datos):**

| Señal (de Places + visita) | Peso | Por qué |
|---|---|---|
| Encaje de producto (sin web, web antigua, muchas consultas, catálogo con precios variables) | 35 | Sin un problema visible no hay venta rápida. |
| Capacidad de pago (rubro, nivel de precios, nº de reseñas como proxy de volumen) | 25 | Un local con 400 reseñas factura más que uno con 6. |
| Contactabilidad (teléfono, horario, local físico abierto) | 20 | Venta en campo = puerta abierta. |
| Cercanía a la ruta | 10 | Cada desvío cuesta una visita. |
| Ajuste manual del vendedor | 10 | Lo que se ve en la calle no sale en Maps. |

A ≥ 70, B 45–69, C < 45. Los pesos los propone Codex con investigación y se recalibran con los resultados de las primeras 50 visitas.

### 1.3 FORJA — motor de demos

Pipeline que corre en el servidor al pulsar «Preparar demo» (o en lote para la ruta):

1. **Datos** — Place Details (nombre, rubro, dirección, horario, teléfono, web, rating, reseñas, referencias de fotos). Máscara de campos mínima para controlar el costo.
2. **Fotos** — elige 4–8 por calidad (resolución, horizontalidad, que no sean capturas de menú borrosas). Se sirven por `/api/equipo/foto` sin guardarse; se guarda solo la referencia.
3. **Paleta** — `sharp` (ya instalado) cuantiza la foto de fachada o logo, elige primario y acento y **verifica contraste WCAG AA**; si no pasa, ajusta luminancia. Nada de colores ilegibles.
4. **Tema** — por rubro (8 temas de Codex) y una variante según la paleta (clara/oscura). El vendedor puede cambiarlo con un clic.
5. **Textos** — el modelo configurado (`LLM_PROVIDER`, como en `/api/simulate`) recibe datos reales y devuelve JSON validado con Zod: titular, servicios, propuesta, preguntas frecuentes, **guion del chat de X-Sales**, **líneas de la cotización de X-Quote** y **copys de X-Studio**. Reglas: no inventar premios, años, clientes ni testimonios; las reseñas que se muestren son las reales de Google con autor y atribución.
6. **Revisión** — vista previa en ADMIN con «Aprobar», «Regenerar textos» o «Cambiar tema». Nada llega al PITCH sin aprobar.
7. **Enlace privado** — `/p/{token}`: la web de demo para dejarle al cliente (QR al final del pitch). `noindex`, caduca a los 30 días, franja de propuesta visible.

Costo por demo: unos céntimos de IA + llamadas a Places. Tope diario configurable y alerta de presupuesto en Google Cloud antes de activar.

### 1.4 PITCH — el reproductor

Pantalla completa (Fullscreen API), pantalla siempre encendida (Wake Lock API), cursor oculto tras 2 s, 60 fps en una laptop media. Escenas como **coreografías deterministas**: guionadas, sin red, idénticas cada vez. Lo que impresiona es que todo esté sincronizado y con los datos del negocio, no que sea aleatorio.

| # | Escena | Duración (90 s / 5 min) | Qué ve el cliente |
|---|---|---|---|
| 1 | **Apertura** | 5 s / 10 s | Su foto de fachada a pantalla completa, desenfocada, y su nombre en Space Grotesk que aparece letra por letra: «Preparado para Ferretería El Sol». |
| 2 | **Hoy** | — / 30 s | Lo que encontramos, solo hechos medidos: «4,6 ★ con 312 reseñas · sin web · cierran a las 7 p. m.». |
| 3 | **La web** | 20 s / 60 s | Un marco de laptop entra en perspectiva; dentro, su web nueva se desplaza sola: hero con su foto, servicios, mapa, contacto. |
| 4 | **X-Sales** | 25 s / 60 s | Junto a la laptop aparece un celular. Son las 11:40 p. m.; un cliente escribe por WhatsApp «¿tienen cemento Sol?»; el asistente responde con su horario, dirección y catálogo; el contacto cae como lead en un mini panel. |
| 5 | **X-Quote** | 20 s / 45 s | El cliente pide precio de 40 bolsas; la cotización se arma línea por línea con su logo y colores y termina en un PDF que «sale» del celular. |
| 6 | **X-Studio** | 10 s / 30 s | Tres piezas para redes con su paleta y sus fotos, en un carrusel de formato vertical. |
| 7 | **El sistema** | — / 30 s | Las piezas se ordenan en un diagrama vivo: web → chat → cotización → lead → venta. Cada nodo se ilumina en orden. |
| 8 | **Cierre** | 10 s / 30 s | Precio del combo vigente (de `src/lib/promo.ts`, nunca escrito a mano), qué incluye, QR al enlace privado y botón de WhatsApp con mensaje prellenado. |

**Modos**: Express (90 s, avance automático con pausa), Completo (5 min), Libre (saltar a cualquier escena con números 1–8). **Capa del vendedor**: con `N` se ven notas y objeciones en una pantalla secundaria o en el celular; el cliente no las ve.

**Sin conexión**: un Service Worker guarda el reproductor y las demos de la ruta del día al pulsar «Descargar». Las fotos se guardan solo en el dispositivo y se borran al día siguiente. Si algo falta, la escena usa la versión con gráficos de código, nunca un hueco.

**Registro**: cada sesión guarda qué escenas se vieron, cuánto tiempo y el resultado. Así sabremos si X-Quote convence más que X-Sales en ferreterías, con datos y no con intuición.

---

## 2. Dirección de arte audiovisual

**Principio**: cada movimiento tiene un motivo (orientar, revelar o confirmar). Si no lo tiene, se quita.

- **Tokens**: los de `src/styles/tokens.css`. Se agregan solo tokens de movimiento y sonido, no colores sueltos.
- **Movimiento**: tres curvas y tres duraciones, nada más.
  - `--ease-enter: cubic-bezier(.16,1,.3,1)` · `--ease-exit: cubic-bezier(.7,0,.84,0)` · `--ease-spring` (solo foco del hub).
  - `120 ms` (respuesta), `420 ms` (transición), `900 ms` (revelación de escena).
  - Transiciones entre escenas con View Transitions y elementos compartidos: la foto de la apertura *se convierte* en el hero de la web; el celular de X-Sales *es* el mismo que entrega el PDF. Continuidad física, no cortes.
- **Profundidad**: luz y desenfoque, no sombras pesadas. Un solo plano de vidrio por pantalla.
- **Fondo 3D**: WebGL nativo reutilizando el motor de `PlanetScene.ts`/`Scene3D.ts`: un campo de líneas que reacciona al foco. Presupuesto ≤ 250 KB; si el equipo no es apto, una imagen fija generada por código.
- **Tipografía**: Space Grotesk 300 para titulares grandes, cifras tabulares (`font-variant-numeric: tabular-nums`) en todo dato numérico, HUD en Inter 500 de 11 px con espaciado amplio.
- **Sonido**: 4 sonidos sintetizados (foco, entrar, confirmar, error), −18 dB, nunca música automática.
- **Prohibido (lo que delata a la IA genérica)**: manchas de degradado de fondo sin función, emojis, «✨», tarjetas idénticas en rejilla de 3 sin jerarquía, textos tipo «Desbloquea el potencial de tu negocio», íconos de librería sin ajustar, sombras de color, animaciones que rebotan, cifras inventadas.
- **La prueba**: si al taparle el logo una pantalla podría ser de cualquier SaaS, se rehace.

---

## 3. Fase 0 — Productos listos para mostrar (antes de todo)

Sin esto no hay pitch que valga. Brechas actuales detectadas en el repo:

| Producto | Hoy | Para salir a vender |
|---|---|---|
| **X-Sales AI** | Demo = Tommy, el asistente de Xapiensys. | Modo «negocio de ejemplo»: Tommy responde como si fuera una ferretería, una clínica o un restaurante (3 configuraciones de muestra), etiquetado «Demo». |
| **X-Quote** | Sin demo propia; remite a la demo de constructora. Koti salió del catálogo. | Demo propia en `/demos/x-quote`: elegir productos, cantidades y cliente → cotización con marca y PDF. Es la escena 5 del pitch como página independiente. |
| **X-Studio** | Sin demo ni muestras. | 6–9 piezas reales hechas por nosotros con negocios ficticios etiquetados, o con las demos propias (clínica, constructora, ferretería). Nunca presentadas como trabajos para clientes. |
| **Web Express** | Simulador funcionando. | Revisar en celular y laptop; que el resultado sea igual de bueno que un tema de FORJA (se le conectan los temas en F11.3). |
| **Casero, Dharma, Prompta** | Publicadas fuera de este repo; acceso VIP. | Prueba de humo en celular y laptop: abre, carga datos de ejemplo, flujo principal completo, sin errores de consola. Clave VIP de demostración para campo. Prompta: confirmar versión (pendiente de F7). |
| **Combo Navidad** | Vigente hasta el 10-ene-2027. | `VIP_ACCESS_KEY` en Vercel (pendiente de F9). El precio del pitch sale de `promo.ts`. |

**Aceptación de la Fase 0**: cada oferta y cada app tiene una demo que carga en < 10 s en 4G desde un celular, sin enlaces rotos, con la etiqueta «Demo» visible y probada por alguien distinto de quien la hizo.

---

## 4. Arquitectura técnica

### 4.1 Rutas

| Ruta | Tipo | Notas |
|---|---|---|
| `/equipo` | servidor, `noindex` | Hub. Misma sesión que `/admin` (`ADMIN_PASSWORD` + cookie firmada). Roles por usuario cuando haya más vendedores. |
| `/equipo/admin/*` | servidor | Radar, objetivos, ruta, visita, resultados. |
| `/equipo/pitch/*` | servidor + SW | Lista de demos y reproductor. |
| `/p/[token]` | servidor, `noindex` | Demo privada para el cliente. Excluida del sitemap. |
| `/api/equipo/*` | servidor | `places/search`, `places/details`, `foto`, `forja`, `visita`, `ruta`. Zod en todo, rate limit, solo con sesión. |

### 4.2 Tablas nuevas (migración `0006_equipo`, solo agrega)

- `prospects`: `place_id` único, nombre, rubro, dirección, distrito, lat/lng, teléfono, web, rating, nº reseñas, `score`, `score_breakdown` (jsonb), `priority`, `products_fit`, `status`, `next_action_at`, `lead_id` (FK a `leads`), `place_fetched_at`.
- `prospect_visits`: prospecto, fecha, resultado, motivo, nota, demo mostrada, escenas vistas.
- `routes`: fecha, vendedor, paradas ordenadas, estado.
- `demo_sites`: prospecto, `token`, tema, paleta, contenido (`DemoSiteData`), referencias de fotos, estado (`borrador`/`aprobada`), `expires_at`.
- `pitch_sessions`: demo, prospecto, inicio, escenas y tiempos, resultado.

Regla de Places: se guarda `place_id` indefinidamente; el resto de datos de Google se refresca o borra a los 30 días (`place_fetched_at`). Las fotos no se guardan.

### 4.3 El contrato (lo primero que se escribe)

`src/lib/pitch/contract.ts`: tipos y esquemas Zod de `DemoSiteData` (marca, paleta, fotos, textos, escenas de apps), `ThemeProps`, `PitchScene` y `PitchScript`. Más `src/lib/pitch/fixtures/` con 3 negocios ficticios completos. **Claude escribe el contrato y los fixtures el día 1; desde ahí ambos trabajan en paralelo sin bloquearse.** Cambiar el contrato requiere PR revisado por los dos.

### 4.4 Costos y claves nuevas

- `GOOGLE_MAPS_API_KEY` (servidor: Places) y `PUBLIC_GOOGLE_MAPS_KEY` (navegador: mapa del Radar, restringida por dominio). Cuota diaria y alerta de presupuesto antes de activar. Los precios y niveles gratuitos de Google se verifican en la consola al activar; no se estiman aquí.
- IA: el proveedor y tope mensual existentes (`CHAT_MONTHLY_TOKEN_CAP` como modelo).
- Sin dependencias nuevas de pago. Posible dependencia: el cargador oficial de Maps JS (solo en `/equipo`).

### 4.5 Seguridad y legal

- Todo `/equipo` y `/api/equipo` exige sesión; CSRF en formularios; claves solo en el servidor salvo la del mapa (restringida).
- Ley 29733: se guardan datos públicos de negocios; no se guardan datos personales de dueños salvo los que dé en la visita, con su consentimiento registrado al pasar a lead.
- Demos privadas con franja de propuesta, sin indexar y con caducidad. Nunca se publica una web con marca ajena sin contrato.
- Honestidad: el pitch solo muestra cifras medidas (rating, reseñas) o precios vigentes del sitio. Ningún «aumenta tus ventas un 40 %».

---

## 5. Reparto: Claude Code y Codex (ASTRA 6.3)

Propiedad por carpeta. Nadie edita la carpeta del otro sin acordarlo en `docs/AI_HANDOFF.md`.

### Claude Code — núcleo y sistema

| Entrega | Carpetas |
|---|---|
| Contrato, fixtures, migración, sesión de `/equipo` | `src/lib/pitch/`, `src/lib/server/schema.ts`, `drizzle/` |
| Integración con Places, puntaje, ruta, visitas, puente a leads | `src/pages/api/equipo/`, `src/lib/server/equipo/` |
| FORJA (pipeline, paleta, textos con IA, enlace privado) | `src/lib/server/forja/`, `src/pages/p/` |
| Hub, reproductor de PITCH, motor de escenas y transiciones, SW sin conexión, sonido | `src/pages/equipo/`, `src/components/equipo/`, `src/components/islands/pitch/` |
| Fase 0 técnica: demo de X-Quote, modo negocio de Tommy | `src/pages/demos/`, `src/lib/chatPrompt.ts` |
| Revisión de los temas de Codex: rendimiento, tokens, accesibilidad, contrato | — |

### Codex (ASTRA 6.3) — diseño de temas, venta y revisión

| Entrega | Carpetas |
|---|---|
| **8 temas de web** dirigidos a mano contra `ThemeProps`, probados con los fixtures: Salud, Gastronomía, Construcción/ferretería, Comercio/boutique, Belleza/spa, Estudio profesional, Automotriz/taller, Educación | `src/components/demo-themes/` |
| Guiones de las escenas de apps por rubro: conversación de X-Sales, cotización de X-Quote, piezas de X-Studio (como datos) | `src/content/pitch-scenes/` |
| Guiones del pitch de 90 s y 5 min, manejo de objeciones, rutina diaria de prospección | `src/content/pitch/`, `docs/PLAYBOOK_CAMPO.md` |
| Investigación y pesos del puntaje para Lima por rubro | `docs/PLAYBOOK_CAMPO.md` |
| Fase 0 de apps: prueba de humo de Casero, Dharma y Prompta con informe de fallos; X-Studio: dirección de las piezas de muestra | repos de cada app, `docs/` |
| Revisión de los PR de Claude: seguridad, textos, honestidad, experiencia de venta | — |

### Protocolo

1. Ramas `claude/f11-*` y `codex/f11-*`. Un PR por entrega, pequeño.
2. Antes de empezar, cada uno anota en `docs/AI_HANDOFF.md` qué toma. Si el otro ya lo tiene, no empieza.
3. El contrato manda. Los temas se desarrollan contra los fixtures; el motor, contra un tema de prueba mínimo. Se juntan sin sorpresas.
4. Revisión cruzada obligatoria: ningún PR de F11 se fusiona sin la revisión del otro agente y la aprobación de Jefferson.
5. Cada PR cumple «Antes de dar una tarea por terminada» de `CLAUDE.md`, más una grabación o capturas del flujo.

---

## 6. Fases y criterios de aceptación

| Fase | Quién | Entrega | Se acepta cuando |
|---|---|---|---|
| **F11.0 Listo para vender** | ambos | Fase 0 (§3) | Todas las demos pasan la prueba de §3. Jefferson hace un pitch manual de prueba con ellas. |
| **F11.1 Cimientos** | Claude · Codex | Contrato + fixtures + migración + hub sobrio con dos mosaicos · 2 temas (Construcción y Gastronomía) | Login → hub → ADMIN/PITCH con teclado. Los 2 temas renderizan los 3 fixtures sin errores y pasan Lighthouse ≥ 95 en móvil. |
| **F11.2 ADMIN** | Claude · Codex | Radar, objetivos con puntaje, ruta, visita, resultados · pesos y playbook | Buscar «ferreterías en Surquillo», calificar 10, armar ruta de 6 con enlace de Maps, registrar una visita desde el celular y ver el lead creado en `/admin`. |
| **F11.3 FORJA** | Claude · Codex | Pipeline completo · 8 temas · guiones de escenas por rubro | De un objetivo a una demo aprobada en < 60 s con fotos, paleta con contraste AA, textos sin datos inventados y enlace privado funcionando. |
| **F11.4 PITCH** | Claude · Codex | Reproductor con 8 escenas, 3 modos, capa del vendedor, sin conexión · guiones de 90 s y 5 min | El pitch Express corre completo en modo avión, a 60 fps en la laptop de campo, y la sesión queda registrada con su resultado. |
| **F11.5 Pulido audiovisual** | Claude · Codex revisa | Arranque, fondo 3D, sonido, transiciones con elementos compartidos, control con presentador | Prueba ciega: tres personas ajenas al proyecto describen el hub como «producto terminado», no «plantilla». Sin caídas de cuadros visibles. |
| **F11.6 Aprender** | ambos | Embudo por rubro/escena/producto; recalibración del puntaje | Después de 50 visitas: pesos ajustados con datos y una versión del pitch descartada o mejorada por evidencia. |

Orden sugerido para no frenar la venta: F11.0 ya; F11.1 y F11.2 en paralelo con las primeras salidas (con ADMIN se prospecta aunque el pitch aún sea manual); F11.3 y F11.4 juntas; F11.5 al final.

---

## 7. Decisiones que necesitaba Jefferson (resueltas en §0.1)

1. **Google Cloud**: crear el proyecto, activar Places API (New) y Maps JavaScript API, y aprobar un tope de gasto mensual.
2. **Quién usa `/equipo`**: solo tú o más vendedores. Si hay más, se agregan usuarios y roles en F11.1.
3. **Dispositivo de campo**: laptop, tablet o ambos. Cambia el diseño del modo mostrador.
4. **Dónde empezar**: 2 distritos y 3 rubros para las primeras 50 visitas.
5. **Enlace privado para el cliente**: confirmar que se le deja la demo (recomendado) y por cuántos días.
6. **Fotos de Google en la demo**: confirmar el uso privado con atribución descrito en §0.4.

## 8. Riesgos

| Riesgo | Mitigación |
|---|---|
| Sin red en el local | Todo el pitch sin conexión (§1.4). |
| Costo de Places se dispara | Máscaras de campo, caché de 30 días, tope diario y alerta. |
| La demo luce genérica | Temas dirigidos a mano + prueba de §2 + revisión cruzada. |
| El cliente cree que ya tiene su web | Franja de propuesta, caducidad y explicación en el cierre. |
| Dos agentes pisándose | Propiedad por carpeta, contrato y handoff (§5). |
| Construir de más antes de vender | F11.0 primero; pulido al final; medir desde la visita 1. |

## 9. Estado de implementación (2026-12-14)

**Hecho (Claude Code):**

- Contrato `src/lib/pitch/contract.ts`, fixtures (3 negocios ficticios), notas del vendedor `src/lib/pitch/notes.ts`.
- Migración `drizzle/0006_equipo.sql` (solo agrega `prospects`, `prospect_visits`, `demo_sites`, `pitch_sessions`). Corre sola en el deploy de Vercel.
- Captura e importación: `scripts/maps/capturar.mjs`, `src/lib/equipo/capture.ts` (CSV/JSON flexible, dedupe por id de lugar de Maps), `/api/equipo/import`.
- Reglas del radar `src/lib/equipo/prospects.ts`: rubro por categoría, puntaje A/B/C (encaje 35, capacidad 25, contacto 20, zona 10, ajuste ±10), productos que encajan, ruta por cercanía y enlaces de Google Maps con paradas (gratis).
- `/equipo` (hub con dos mosaicos, teclado y sonido opcional), `/equipo/admin` (radar, ruta, importación, alta manual, embudo), `/equipo/objetivo/[id]` (ficha para celular: llamar, WhatsApp, visita, demo, puntaje, edición).
- FORJA `src/lib/server/forja.ts`: plantilla por rubro con textos honestos + reescritura opcional con IA (Gemini, 60/día) con respaldo a plantilla.
- Tema base `src/components/demo-themes/Base.astro` + 5 paletas en tokens + arte por rubro, con **tres personalidades** en `variants.css`: obra (ferreterías y construcción: industrial, recto), taller (automotriz: técnico, oscuro, retícula) y clínica (salud y belleza: calma, esquinas suaves), cada una con su tarjeta en el hero. Registro por rubro en `registry.ts`.
- Radar: «Descartar marcados» (estado «No volver»), etiqueta «Fijo» para teléfonos sin WhatsApp y «Revisar rubro» cuando no se pudo clasificar. Primera captura real (20 ferreterías de Villa El Salvador) correcta.
- Demo privada `/p/[token]`: franja de propuesta, días restantes, «Quiero esta web» por WhatsApp, asistente de chat de demostración; vencida → 404 con CTA.
- PITCH: `/equipo/pitch` (ruta de hoy primero, otras demos, **ensayo con negocios ficticios** sin base de datos) y reproductor `PitchPlayer.astro` con 8 escenas, modos Express/Completo/Libre, notas (N), pantalla completa, Wake Lock y registro de la sesión.
- **Cinco personalidades** (2026-12-14, segunda tanda): se suman mercado (comercio y gastronomía: ticket de pedido, etiquetas, sellos) y estudio (profesional y educación: editorial, filetes finos, números). Solo «otro» usa la base. Muestras ficticias nuevas: bodega, restaurante y academia.
- Guion de campo en `notes.ts`: notas comunes + preguntas por rubro (`rubroNotes`) + objeciones en el cierre. Corregido: el panel de notas mostraba las de todas las escenas a la vez.
- Sin conexión: `public/equipo-sw.js` (alcance `/equipo/`). Páginas con red primero y copia de respaldo; `/_astro` y fuentes en caché. Al abrir PITCH se guardan la ficha y el pitch de cada objetivo de la ruta de hoy.
- **Captura sin terminal** (2026-12-14): en `/equipo/admin` → «Buscar negocios» se elige qué y dónde, se abre Google Maps y el marcador «Capturar a Xapiensys» (`src/lib/equipo/maps-capture.js`, se arrastra una vez a la barra de favoritos) lee la lista a ritmo humano en el navegador del vendedor. Al terminar, «Enviar a Xapiensys» abre `/equipo/recibir`, que deja los datos en `sessionStorage` y sigue al radar, donde se importan solos (la cookie de sesión es `SameSite=Strict` y no viaja en el salto desde google.com; si la sesión venció, la captura espera al login). `npm run maps` queda como alternativa.
- Acceso «Equipo» en la cabecera del home (junto al logo, discreto); sale del pie de página.
- Visitas «Interesado»/«Compró» crean lead `XP-####` con fuente «Visita en campo» en `/admin`.

**Pendiente:**

- Codex: su trabajo de temas no llegó al repositorio (2026-12-14); Claude cubrió los rubros. Queda abierto: revisar pesos del puntaje con datos reales de visitas.
- Fase 0 (§3): demo propia de X-Quote, muestras de X-Studio, pruebas de humo de las apps.
- Pulido F11.5 (fondo 3D, transiciones compartidas, presentador/Gamepad).
