> **Ya no hace falta la terminal:** usa el botón «Capturar a Xapiensys» en `/equipo/admin` → «Buscar negocios». Este script queda como alternativa.

# Captura de Google Maps sin API key

El radar (`/equipo/admin`) no usa Google Cloud ni la API de Places, porque activarlas exige
una retención de S/ 95 en la tarjeta. Los datos entran por **importación**: un JSON o CSV con
negocios. Ese archivo se puede generar de dos maneras.

## A. Script local (`npm run maps`)

Corre **en tu laptop**, no en Vercel. Abre un Chromium visible, hace la búsqueda en Google Maps
como lo harías tú y lee cada ficha con pausas de 2.5 a 6 s entre negocios.

```bash
npm i --no-save playwright
npx playwright install chromium
```

Los dos comandos de arriba se corren una sola vez. Después:

```bash
npm run maps -- "ferreterías en Villa El Salvador"
npm run maps -- "talleres mecánicos en San Juan de Miraflores" --max 30
```

El resultado queda en `capturas/AAAA-MM-DD-HH-MM_<busqueda>.json` y `.csv` (la carpeta está en
`.gitignore`, porque tiene teléfonos de negocios). Súbelo en **/equipo/admin → Importar captura**.
Si cargas la misma búsqueda otra vez, se actualiza sin duplicar: la deduplicación usa el id del
lugar que va en el enlace de Maps, y se respetan tus notas, tu estado y tu ajuste manual.

Qué lee de cada ficha: nombre, categoría, dirección, teléfono, web, calificación, número de
reseñas, enlace de Maps, horario y coordenadas. **No descarga fotos**: el arte de cada demo se
dibuja por código según el rubro.

### Límites y avisos (léelos)

- **Tope de 60 negocios por corrida** (por defecto, 40). Haz pocas búsquedas por día, bien
  enfocadas (rubro + distrito), mejor que muchas.
- Automatizar la web de Google Maps **va contra sus Términos de servicio**. Es para tu
  prospección personal, a ritmo humano y con volúmenes bajos. No lo uses para revender datos ni
  lo pongas en un servidor.
- Google puede mostrar un captcha. El script lo detecta, guarda lo que capturó hasta ahí y se
  detiene. Resuelve el captcha en la ventana y vuelve más tarde. No lo fuerces.
- Google cambia el HTML de Maps sin aviso. Si un campo sale vacío en todos los negocios (por
  ejemplo, la calificación), el selector de `capturar.mjs` quedó viejo: corrígelo o usa la
  opción B. El script **no se ha probado contra Maps en vivo desde el entorno donde se escribió**,
  así que la primera corrida en tu laptop sirve también de prueba.

## B. Cualquier CSV

El importador acepta un CSV (con `,` o `;`) o un JSON exportado por cualquier herramienta o hecho
a mano. Reconoce encabezados en español o en inglés:

| Campo | Encabezados válidos (ejemplos) |
| --- | --- |
| Nombre (obligatorio) | `name`, `nombre`, `title`, `negocio` |
| Categoría | `category`, `categoria`, `rubro` |
| Dirección | `address`, `direccion` |
| Teléfono | `phone`, `telefono`, `celular` |
| Web | `website`, `web`, `url`, `sitio web` |
| Calificación / reseñas | `rating`, `calificacion` / `reviews`, `resenas` |
| Enlace de Maps | `mapsUrl`, `maps`, `link`, `google maps` |
| Horario | `hours`, `horario` (separa los días con `\|` o `;`) |
| Coordenadas | `lat`, `lng` |

El tope es de 500 filas y 2 MB por archivo. También puedes agregar un negocio a mano desde el
radar.
