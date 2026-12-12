# Cuentas de clientes

`/ingresar` (ingreso y registro) y `/cuenta` («Mi cuenta»: compras, apps, solicitudes y datos).
El equipo registra las ventas en `/admin/clientes`.

Cada método aparece **solo si tiene sus claves**. Sin `AUTH_SECRET` o sin `DATABASE_URL`, las
cuentas quedan apagadas, el enlace «Ingresar» no existe y el sitio sigue igual.

| Método | Variables en Vercel | Estado al 2026-12-11 |
| --- | --- | --- |
| Correo + contraseña | `AUTH_SECRET` (+ `DATABASE_URL`, `RESEND_API_KEY`, `EMAIL_FROM`) | Solo falta `AUTH_SECRET` |
| Google / Gmail | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Por crear |
| Facebook | `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET` | Por crear |
| GitHub | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Por crear |
| Teléfono (WhatsApp) | `WHATSAPP_OTP_TEMPLATE`, `WHATSAPP_OTP_LANG` + `WHATSAPP_TOKEN` y `WHATSAPP_PHONE_NUMBER_ID` | Por crear |

## Activación (🧑)

Carga cada valor en Vercel → proyecto `xapiensys` → *Settings → Environment Variables* →
**Production**, marcado como sensible, y vuelve a desplegar al final. Nunca en el repositorio ni
en un chat.

### 1. Lo mínimo: correo y contraseña

`AUTH_SECRET`: 32 caracteres aleatorios o más (un gestor de contraseñas sirve). Cambiarla cierra
todas las sesiones. Recomendado además: las dos claves de Turnstile, porque estos formularios
envían correos.

### 2. Google (cubre Gmail)

1. console.cloud.google.com → proyecto nuevo → *Google Auth Platform*: nombre «Xapiensys», correo
   de soporte, público **Externo**, dominio autorizado `xapiensys.com`, enlace a
   `https://xapiensys.com/privacidad`.
2. *Clients → Create client* → **Web application**.
   - Origen: `https://xapiensys.com`
   - URI de redirección: `https://xapiensys.com/api/auth/callback/google`
3. Copia el ID y el secreto. En *Audience*, pulsa **Publish app** (si no, solo entran los
   usuarios de prueba). Solo se piden nombre y correo.

### 3. GitHub

github.com → *Settings → Developer settings → OAuth Apps → New OAuth App* (mejor en la
organización `Xapiensys-com`). Página: `https://xapiensys.com`. Callback:
`https://xapiensys.com/api/auth/callback/github`. Genera el *client secret* y cópialo.

### 4. Facebook

1. developers.facebook.com → *Crear app* → caso de uso **Autenticar y solicitar datos a usuarios
   con el inicio de sesión con Facebook**. Vincúlala al portafolio comercial de Xapiensys.
2. Permisos: `public_profile` y `email`.
3. *Inicio de sesión con Facebook → Configuración* → URI de redirección válida:
   `https://xapiensys.com/api/auth/callback/facebook`
4. *Configuración → Básica*: dominio `xapiensys.com`, política de privacidad
   `https://xapiensys.com/privacidad`, eliminación de datos
   `https://xapiensys.com/privacidad#eliminar-cuenta`. Copia el ID y la clave secreta.
5. Pasa la app a **Publicada**. Meta puede pedir verificar el negocio antes.

### 5. Teléfono con código de WhatsApp

1. Haz los pasos 1 a 3 de `docs/WHATSAPP_BOT.md` (número y token permanente).
2. WhatsApp Manager → *Plantillas* → categoría **Autenticación**, botón **Copiar código**, idioma
   español. Al aprobarse, pon su nombre en `WHATSAPP_OTP_TEMPLATE` y su idioma exacto en
   `WHATSAPP_OTP_LANG` (`es` por defecto; usa `es_MX`, etc., si la creaste así).
3. Meta cobra cada código enviado. Límites: 5 por hora por IP y 4 por hora por número.

### Comprobar

Entra a `https://xapiensys.com/ingresar` con cada método. En los previews de Vercel, Google,
Facebook y GitHub no funcionan: solo aceptan la dirección registrada.

## Uso diario: registrar una venta

1. `/admin` → abre el lead → **Registrar venta** (o `/admin/clientes` → *Registrar una venta*).
2. Elige qué compró, el total, el estado y el **correo o teléfono con el que el cliente ingresará**.
3. El cliente la ve al entrar con ese dato verificado. Si aún no tiene cuenta, la venta queda
   «Sin cuenta aún» y se vincula sola.
4. Las apps se habilitan desde «Pago confirmado» y hasta la fecha que pongas (vacío = sin
   vencimiento). El combo incluye X-Quote, Casero, Dharma y Prompta.

La **nota** es visible para el cliente. Las notas internas y los estimados de los leads nunca se
le muestran.

No hay cobro en línea: los pagos se siguen cerrando por WhatsApp y el equipo los confirma aquí.

## Cómo está hecho

- [Better Auth](https://better-auth.com) dentro del propio sitio, sobre la misma base de datos
  (tablas `customers`, `customer_sessions`, `customer_accounts`, `customer_verifications`,
  `purchases`). Configuración: `src/lib/server/auth.ts`. Sin costo por usuario.
- Las contraseñas de Google, Facebook y GitHub se escriben en su página oficial: nunca pasan por
  Xapiensys. De la contraseña propia se guarda solo el hash. No se guardan tokens de las redes, ni
  la foto, ni la IP.
- Una compra o solicitud solo se vincula por correo o teléfono **verificado**. Facebook no
  garantiza que el correo sea del cliente, así que quien entra con Facebook debe confirmarlo antes
  de ver lo comprado con ese correo, y Facebook no se ofrece en «Conectar».
- Límites de intentos por IP y por destino, honeypot, Turnstile (si está configurado) y rechazo
  de peticiones de otros orígenes.
- Los enlaces de las apps son los mismos del acceso VIP: quitar el acceso en la cuenta oculta los
  enlaces, pero no desactiva una app ya instalada.
- `/ingresar` y `/cuenta` no cargan GA4 ni ClientRouter y van con `no-store` y `noindex`.
- Una cuenta de cliente nunca da acceso a `/admin`.

## Probar en local

Con `npm run dev`, `DATABASE_URL` y `AUTH_SECRET` de prueba, el enlace del correo y el código de
WhatsApp salen en la consola del servidor en lugar de enviarse. Sin Postgres instalado sirve
`npx pglite-server --port 5455 --max-connections 10` con
`DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5455/postgres` y luego `npm run db:migrate`.
