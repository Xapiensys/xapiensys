/** Correos de las cuentas de clientes (Resend). En local, los enlaces salen en la consola. */
import { site } from '../site';
import { isTempEmail } from '../account';
import { esc, sendRaw } from './email';

interface Recipient {
  name: string;
  email: string;
}

async function sendAccountEmail(
  to: Recipient,
  subject: string,
  paragraphs: string[],
  action: { label: string; url: string },
  footer: string,
): Promise<void> {
  if (isTempEmail(to.email)) return;
  if (import.meta.env.DEV) console.info(`[cuentas:dev] ${subject} → ${to.email}\n${action.url}`);
  const first = esc(to.name.trim().split(/\s+/)[0] ?? '');
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#111;max-width:520px">
<p>Hola ${first}:</p>
${paragraphs.map((p) => `<p>${p}</p>`).join('\n')}
<p style="margin:28px 0"><a href="${esc(action.url)}" style="display:inline-block;padding:13px 22px;border-radius:8px;background:#050608;color:#ffffff;text-decoration:none;font-weight:bold">${esc(action.label)}</a></p>
<p style="font-size:13px;color:#666">Si el botón no abre, copia este enlace en tu navegador:<br>${esc(action.url)}</p>
<p>— Equipo ${esc(site.name)}</p>
<p style="font-size:12px;color:#666">${footer}</p>
</div>`;
  await sendRaw({ to: [to.email], subject, html, reply_to: site.email }, 'email.account');
}

export const sendVerifyEmail = (user: Recipient, url: string): Promise<void> =>
  sendAccountEmail(
    user,
    `Confirma tu correo — ${site.name}`,
    ['Solo falta un paso para entrar a tu cuenta: confirma que este correo es tuyo.'],
    { label: 'Confirmar mi correo', url },
    'El enlace vence en 24 horas. Si no creaste una cuenta en Xapiensys, ignora este mensaje.',
  );

export const sendResetEmail = (user: Recipient, url: string): Promise<void> =>
  sendAccountEmail(
    user,
    `Crea una nueva contraseña — ${site.name}`,
    ['Recibimos un pedido para cambiar la contraseña de tu cuenta.'],
    { label: 'Crear nueva contraseña', url },
    'El enlace vence en 1 hora y cierra tus otras sesiones. Si no lo pediste, ignora este mensaje: tu contraseña sigue igual.',
  );

/** Alguien intentó registrarse con un correo que ya tiene cuenta (la web no lo revela). */
export const sendExistingAccountEmail = (user: Recipient): Promise<void> =>
  sendAccountEmail(
    user,
    `Ya tienes una cuenta en ${site.name}`,
    [
      'Alguien intentó crear una cuenta con este correo, pero ya tienes una. Ingresa con tu método habitual; si no recuerdas tu contraseña, puedes crear otra desde la misma página.',
    ],
    { label: 'Ingresar a mi cuenta', url: `${site.url}/ingresar` },
    'Si no fuiste tú, no tienes que hacer nada.',
  );
