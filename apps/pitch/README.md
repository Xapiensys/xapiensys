# Pitch público de Xapiensys

La URL estable para presentar y compartir es [xapiensys.com/pitch](https://xapiensys.com/pitch). El número de versión se guarda en este directorio, en el campo `version` de `package.json`, en el metadato HTML `xapiensys-pitch-version` y en la etiqueta Git del lanzamiento. La copia anterior en Sites se mantiene independiente.

## Para ventas

Abre **Equipo → PITCH → Abrir cinemática** o usa **Pitch de 42 s** en una ficha. Desde la ficha se copian nombre, rubro, distrito y dominio si se conoce. Revisa los ejemplos de servicio y precio y agrega fotos antes de presentar. No se copian notas, contactos, tokens o identificadores.

Pulsa **C** para configurar, **Espacio** para pausar y las flechas para cambiar de escena. **Compartir** copia la URL pública de la presentación. Lleva en claro los datos comerciales y los enlaces a las fotos. Usa únicamente fotos públicas autorizadas. Las escenas ilustran una venta simulada. Las operaciones de los ejemplos no envían mensajes ni crean pedidos.

- [Combo de S/ 299](https://xapiensys.com/pitch?modo=299&escena=5)
- [Entrada baja de S/ 159](https://xapiensys.com/pitch?modo=159&escena=5)
- [Ejemplo desde la portada](https://xapiensys.com/pitch?negocio=Taller+Pardo&rubro=Taller&distrito=San+Isidro&servicio=Cambio+de+aceite&precio=180)

Elimina `escena=5` para arrancar desde la portada. El resto de los parámetros opcionales son `dominio`, `foto1`, `foto2` y `foto3`. La mejora de fotos usa la API de pago de fal.ai solo al pulsar el botón. Se requiere la variable de servidor FAL_KEY y una sesión de administrador. La clave de Contenido no se comparte.

## Desarrollo y versiones

Usa Node 22.22 o posterior de la rama 22. Ejecuta los comandos desde la raíz del repositorio.

1. Instala con `npm ci`. Ejecuta `npm run dev` y abre `/pitch`. La integración de Astro compila el pitch al iniciar. Tras editar el cliente, ejecuta `npm run pitch:build` y recarga.
2. Edita las escenas en `src/scenes.jsx`, la configuración en `src/data.js` y el cierre en `src/offer.js` y `src/offer.css`. Se reutilizan el teléfono, el catálogo y los importes de campaña del sitio. Revisa los dos modos si cambia la campaña.
3. Sube la versión en `apps/pitch/package.json` y registra el cambio aquí. Verifica `node --test tests/pitch-publico.mjs`, `npm run check` y `npm run build`. No edites el directorio generado `public/pitch`.
4. Tras comprobar el despliegue en producción, etiqueta el commit como `pitch-vX.Y.Z`. Para revertir solo el pitch, revierte el commit del cambio en una rama, verifica y publica la corrección. Mantén la URL estable.

## Historial

**2.1.0** · Primera integración en el dominio principal. Traslada la versión 2 de Sites a Vercel, conecta Equipo con la cinemática sin sustituir el reproductor privado y protege la mejora de fotos con la sesión del equipo.
