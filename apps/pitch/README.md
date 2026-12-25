# Pitch de Equipo · Xapiensys

La URL estable para presentar y compartir es [xapiensys.com/equipo/pitch](https://xapiensys.com/equipo/pitch). El número de versión se guarda en este directorio, en el campo `version` de `package.json`, en el metadato HTML `xapiensys-pitch-version` y en la etiqueta Git del lanzamiento. La copia anterior en Sites se conserva como respaldo privado.

## Versión 2.4.0 · El pitch lleva la página web del negocio

Los negocios están en **Equipo → PITCH → Demos** (`/equipo/pitch/demos`). Cada uno abre su pitch con sus fotos y un producto real, y **Ver tu página** abre su web de muestra desde la portada, durante la cinemática y en la propuesta. Al compartir el pitch se abre también esa web, al menos por los mismos cinco días. El enlace corto para el dueño es `/p/<token>/pitch`: usa siempre los últimos datos guardados en el editor. Si en **Configurar cliente** se cambia a otro negocio, la web deja de viajar en el pitch.

## Versión 2.3.0 · Pollerías

En **Configurar**, selecciona **Pollería**, ajusta el plato y el precio y usa imágenes autorizadas del local. El arte por defecto es ilustrativo. En la cuarta escena invita al cliente a cambiar la cantidad de gaseosas y la zona. La primera interacción pausa la reproducción. Con **Reproducir** se llega a la propuesta. La carta de S/ 59 y dos gaseosas con reparto de S/ 5 da S/ 76. Al quitar una bebida da S/ 70. Son los mismos importes de la demo pública en `/#pedido`.

La cotización se calcula con el catálogo y la vigencia de la campaña. Los modos 159 y 299 en enlaces existentes identifican el tipo de oferta. Los consumos, las integraciones y el carrito se deben aclarar antes de cerrar. El ejemplo de pedido y el botón final para consultar una muestra tienen funciones distintas.

## Para ventas

Abre **Equipo → PITCH** o usa **Pitch de 42 s** en una ficha. Desde la ficha se copian nombre, rubro, distrito y dominio si se conoce. Revisa los ejemplos de servicio y precio y agrega fotos antes de presentar. No se copian notas, contactos, tokens o identificadores.

Pulsa **C** para configurar, **Espacio** para pausar y las flechas para cambiar de escena. **Compartir → Copiar enlace** genera un enlace firmado de solo lectura válido por cinco días. Cualquier persona con el enlace podrá abrir la presentación sin iniciar sesión. Para enviar otra oferta, cambia los datos y genera un enlace nuevo. Lleva en claro los datos comerciales y los enlaces a las fotos. Usa únicamente fotos públicas autorizadas. Las escenas ilustran una venta simulada. Las operaciones de los ejemplos no envían mensajes ni crean pedidos.

- [Oferta completa](https://xapiensys.com/equipo/pitch?modo=299&escena=5)
- [Oferta de entrada](https://xapiensys.com/equipo/pitch?modo=159&escena=5)
- [Ejemplo desde la portada](https://xapiensys.com/equipo/pitch?negocio=Taller+Pardo&rubro=Taller&distrito=San+Isidro&servicio=Cambio+de+aceite&precio=180)

Elimina `escena=5` para arrancar desde la portada. El resto de los parámetros opcionales son `dominio`, `foto1`, `foto2` y `foto3`. La mejora de fotos usa la API de pago de fal.ai solo al pulsar el botón. Se requiere la variable de servidor FAL_KEY y una sesión de administrador. La clave de Contenido no se comparte.

## Desarrollo y versiones

Usa Node 22.22 o posterior de la rama 22. Ejecuta los comandos desde la raíz del repositorio.

1. Instala con `npm ci`. Configura una clave local de al menos 12 caracteres en `ADMIN_PASSWORD`. Ejecuta `npm run dev` y abre `/equipo/pitch`. La integración de Astro compila el pitch al iniciar. Tras editar el cliente, ejecuta `npm run pitch:build` y recarga.
2. Edita las escenas en `src/scenes.jsx`, la configuración en `src/data.js` y el cierre en `src/offer.js` y `src/offer.css`. Se reutilizan el teléfono, el catálogo y los importes de campaña del sitio. Revisa los dos modos si cambia la campaña.
3. Sube la versión en `apps/pitch/package.json` y registra el cambio aquí. Verifica `node --test tests/pitch-publico.mjs`, `npm run check` y `npm run build`. No edites los directorios generados `public/pitch-assets` y `apps/pitch/.generated`.
4. Tras comprobar el despliegue en producción, etiqueta el commit como `pitch-vX.Y.Z`. Para revertir solo el pitch, revierte el commit del cambio en una rama, verifica y publica la corrección. Mantén la URL estable.

## Acceso

Los ejemplos de arriba y la barra de direcciones del vendedor requieren sesión. **Demos** abre los negocios del equipo y las muestras de ensayo en `/equipo/pitch/demos`. Pulsa el logo para volver a Equipo. La cinemática requiere conexión al abrir y antes de compartir. Las demos clásicas de la ruta conservan su modo sin conexión.

El servidor entrega el HTML tras validar la sesión o la firma. El endpoint `POST /api/equipo/pitch-enlace` exige sesión y mismo origen. La clave para compartir se deriva en servidor con un propósito separado. Rotar `ADMIN_PASSWORD` o `IP_HASH_SALT` invalida también los enlaces. Las rutas antiguas `/pitch` y `/pitch/index.html` redirigen a Equipo. Para clientes con un enlace anterior, genera uno nuevo.

## Historial

**2.2.0** · Entrada directa en Equipo, enlaces de lectura firmados y menú de estadísticas en la cabecera privada.

**2.1.0** · Primera integración en el dominio principal. Traslada la versión 2 de Sites a Vercel, conecta Equipo con la cinemática sin sustituir el reproductor privado y protege la mejora de fotos con la sesión del equipo.
