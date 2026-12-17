# Pitch de Equipo · Xapiensys

La URL estable para presentar y compartir es [xapiensys.com/equipo/pitch](https://xapiensys.com/equipo/pitch). El número de versión se guarda en este directorio, en el campo `version` de `package.json`, en el metadato HTML `xapiensys-pitch-version` y en la etiqueta Git del lanzamiento. La copia anterior en Sites se conserva como respaldo privado.

## Para ventas

Abre **Equipo → PITCH** o usa **Pitch de 42 s** en una ficha. Desde la ficha se copian nombre, rubro, distrito y dominio si se conoce. Revisa los ejemplos de servicio y precio y agrega fotos antes de presentar. No se copian notas, contactos, tokens o identificadores.

Pulsa **C** para configurar, **Espacio** para pausar y las flechas para cambiar de escena. **Compartir → Copiar enlace** genera un enlace firmado de solo lectura válido por cinco días. Cualquier persona con el enlace podrá abrir la presentación sin iniciar sesión. Para enviar otra oferta, cambia los datos y genera un enlace nuevo. Lleva en claro los datos comerciales y los enlaces a las fotos. Usa únicamente fotos públicas autorizadas. Las escenas ilustran una venta simulada. Las operaciones de los ejemplos no envían mensajes ni crean pedidos.

- [Combo de S/ 299](https://xapiensys.com/equipo/pitch?modo=299&escena=5)
- [Entrada baja de S/ 159](https://xapiensys.com/equipo/pitch?modo=159&escena=5)
- [Ejemplo desde la portada](https://xapiensys.com/equipo/pitch?negocio=Taller+Pardo&rubro=Taller&distrito=San+Isidro&servicio=Cambio+de+aceite&precio=180)

Elimina `escena=5` para arrancar desde la portada. El resto de los parámetros opcionales son `dominio`, `foto1`, `foto2` y `foto3`. La mejora de fotos usa la API de pago de fal.ai solo al pulsar el botón. Se requiere la variable de servidor FAL_KEY y una sesión de administrador. La clave de Contenido no se comparte.

## Desarrollo y versiones

Usa Node 22.22 o posterior de la rama 22. Ejecuta los comandos desde la raíz del repositorio.

1. Instala con `npm ci`. Configura una clave local de al menos 12 caracteres en `ADMIN_PASSWORD`. Ejecuta `npm run dev` y abre `/equipo/pitch`. La integración de Astro compila el pitch al iniciar. Tras editar el cliente, ejecuta `npm run pitch:build` y recarga.
2. Edita las escenas en `src/scenes.jsx`, la configuración en `src/data.js` y el cierre en `src/offer.js` y `src/offer.css`. Se reutilizan el teléfono, el catálogo y los importes de campaña del sitio. Revisa los dos modos si cambia la campaña.
3. Sube la versión en `apps/pitch/package.json` y registra el cambio aquí. Verifica `node --test tests/pitch-publico.mjs`, `npm run check` y `npm run build`. No edites los directorios generados `public/pitch-assets` y `apps/pitch/.generated`.
4. Tras comprobar el despliegue en producción, etiqueta el commit como `pitch-vX.Y.Z`. Para revertir solo el pitch, revierte el commit del cambio en una rama, verifica y publica la corrección. Mantén la URL estable.

## Acceso

Los ejemplos de arriba y la barra de direcciones del vendedor requieren sesión. **Mis demos** abre el listado de FORJA y las muestras anteriores en `/equipo/pitch/demos`. Pulsa el logo para volver a Equipo. La cinemática requiere conexión al abrir y antes de compartir. Las demos clásicas de la ruta conservan su modo sin conexión.

El servidor entrega el HTML tras validar la sesión o la firma. El endpoint `POST /api/equipo/pitch-enlace` exige sesión y mismo origen. La clave para compartir se deriva en servidor con un propósito separado. Rotar `ADMIN_PASSWORD` o `IP_HASH_SALT` invalida también los enlaces. Las rutas antiguas `/pitch` y `/pitch/index.html` redirigen a Equipo. Para clientes con un enlace anterior, genera uno nuevo.

## Historial

**2.2.0** · Entrada directa en Equipo, enlaces de lectura firmados y menú de estadísticas en la cabecera privada.

**2.1.0** · Primera integración en el dominio principal. Traslada la versión 2 de Sites a Vercel, conecta Equipo con la cinemática sin sustituir el reproductor privado y protege la mejora de fotos con la sesión del equipo.
