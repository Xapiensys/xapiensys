---
name: Dharma
order: 3
status: disponible
price: 39
category: personal
audience: Para ti, en tu PC y tu celular
short: 'Tu día como sistema de juego: rutina, diario, notas, finanzas y estudio en una sola app, con tus datos protegidos.'
seoTitle: 'Dharma: diario, notas y finanzas en una app | Xapiensys'
description: Dharma reúne diario, notas, planes, finanzas y estudio en una sola app para Windows y Android, con tus datos protegidos por tu contraseña.
tagline: Tu mente,
taglineAccent: en orden.
summary: Tu día como un sistema de juego —rutina, niveles y registro diario— junto a diario, notas, finanzas y estudio. Los mismos datos en tu PC y en tu celular, protegidos con tu contraseña.
features:
  - Sistema y niveles
  - Diario
  - Notas
  - Planes
  - Finanzas
  - Estudio
  - Se actualiza solo
logo: ../../assets/productos/dharma/logo.png
cover: ../../assets/productos/dharma/hero.webp
coverAlt: Ondas de luz carmesí sobre negro junto al timón, símbolo de la app Dharma
version: 3.11.1
versionFeed: https://dharma-gamma-seven.vercel.app/actualizaciones/latest.json
platforms:
  - id: windows
    name: Windows
    detail: Dharma Invictus {version}
    specs: ['.exe portable', '162 MB', 'Windows 10 / 11', 'Se actualiza solo']
    cta: Descargar para PC
    url: https://github.com/Xapiensys/dharma/releases/latest/download/Dharma-PC.exe
    urlTemplate: https://github.com/Xapiensys/dharma/releases/download/v{version}/Dharma-PC-{version}.exe
    kind: download
    helpTitle: Cómo abrirla
    steps:
      - Descarga el archivo y ábrelo (no hace falta instalar nada).
      - 'Si Windows avisa: **Más información → Ejecutar de todas formas**.'
      - La primera vez tarda unos segundos; luego escribe tu contraseña.
  - id: android
    name: Android
    detail: Dharma Invictus {version} · app 1.0.0
    specs: ['APK', '2,6 MB', 'Android 7+', 'Se actualiza sola']
    cta: Descargar APK
    url: https://github.com/Xapiensys/dharma/releases/latest/download/Dharma-Android.apk
    kind: download
    helpTitle: Cómo instalarla
    steps:
      - Toca **Descargar APK** y luego **Abrir**.
      - 'Si avisa de «origen desconocido»: **Configuración → Permitir de esta fuente** y vuelve atrás.'
      - 'Toca **Instalar**. Si sale Play Protect: **Más detalles → Instalar de todas formas**.'
      - Abre Dharma y escribe tu contraseña.
  - id: web
    name: Navegador
    detail: Dharma Invictus {version} · web
    specs: ['iPhone', 'Mac', 'Cualquier equipo']
    cta: Abrir Dharma en el navegador
    url: https://dharma-gamma-seven.vercel.app/#/hoy
    kind: open
    helpTitle: Añadirla a la pantalla de inicio
    steps:
      - 'En iPhone: abre en **Safari** y toca **Compartir → Añadir a pantalla de inicio**.'
      - 'En Chrome: menú **⋮ → Instalar aplicación**.'
---
