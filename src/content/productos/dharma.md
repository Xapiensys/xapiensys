---
name: Dharma
order: 3
status: disponible
price: 19.9
trial:
  days: 7
  url: https://dharma-gamma-seven.vercel.app/
  founder:
    price: 14.9
    seats: 100
    feed: https://dharma-gamma-seven.vercel.app/api/compra
category: personal
audience: Para ti, en tu celular y tu PC
short: 'Eliges qué quieres lograr y te arma la semana hora por hora. Tú solo vas marcando.'
seoTitle: 'Dharma: tu semana armada en un minuto | Xapiensys'
description: Dharma te arma la semana hora por hora y reúne rutina, diario, notas y finanzas en tu navegador, sin instalar nada. 7 días gratis.
tagline: Tu día,
taglineAccent: ya resuelto.
summary: Dices qué necesitas ahora y a qué hora te levantas, y Dharma te arma la semana completa. Vas marcando cada bloque y ves tu avance. También guarda tu diario, tus notas, tus entrenamientos y tus gastos, y se abre desde el navegador del celular o la PC, sin instalar nada.
features:
  - Semana armada
  - Entrenamiento
  - Diario
  - Notas
  - Planes
  - Finanzas
  - Estudio
  - Se actualiza solo
logo: ../../assets/productos/dharma/logo.png
cover: ../../assets/productos/dharma/hero.webp
coverAlt: Ondas de luz carmesí sobre negro junto al timón, símbolo de la app Dharma
version: 3.15.0
versionFeed: https://dharma-gamma-seven.vercel.app/actualizaciones/latest.json
platforms:
  - id: web
    name: Navegador
    detail: Dharma Invictus {version} · web
    specs: ['Al instante', 'iPhone', 'Android', 'PC o Mac']
    cta: Abrir Dharma en el navegador
    url: https://dharma-gamma-seven.vercel.app/
    kind: open
    helpTitle: Añadirla a la pantalla de inicio
    steps:
      - 'En iPhone: abre en **Safari** y toca **Compartir → Añadir a pantalla de inicio**.'
      - 'En Chrome: menú **⋮ → Instalar aplicación**.'
  - id: android
    name: Android
    detail: Dharma Invictus {version} · app 1.0.0
    bonus: true
    specs: ['APK', '2,6 MB', 'Android 7+', 'Se actualiza sola']
    cta: Descargar APK
    url: https://github.com/Xapiensys/dharma/releases/latest/download/Dharma-Android.apk
    kind: download
    helpTitle: Cómo instalarla
    steps:
      - Toca **Descargar APK** y luego **Abrir**.
      - 'Si avisa de «origen desconocido»: **Configuración → Permitir de esta fuente** y vuelve atrás.'
      - 'Toca **Instalar**. Si sale Play Protect: **Más detalles → Instalar de todas formas**.'
      - Abre Dharma y entra con tu cuenta.
  - id: windows
    name: Windows
    detail: Dharma Invictus {version}
    bonus: true
    specs: ['.exe portable', '264 MB', 'Windows 10 / 11', 'Se actualiza solo']
    cta: Descargar para PC
    url: https://github.com/Xapiensys/dharma/releases/latest/download/Dharma-PC.exe
    urlTemplate: https://github.com/Xapiensys/dharma/releases/download/v{version}/Dharma-PC-{version}.exe
    kind: download
    helpTitle: Cómo abrirla
    steps:
      - Descarga el archivo y ábrelo (no hace falta instalar nada).
      - 'Si Windows avisa: **Más información → Ejecutar de todas formas**.'
      - La primera vez tarda unos segundos; luego entras con tu cuenta.
---
