import {
  WHATSAPP_OTP_LANG,
  WHATSAPP_OTP_TEMPLATE,
  WHATSAPP_PHONE_NUMBER_ID,
  WHATSAPP_TOKEN,
} from 'astro:env/server';

/**
 * Envía el código de ingreso por WhatsApp con una plantilla de AUTENTICACIÓN aprobada por Meta
 * (cuerpo con el código y botón «Copiar código»). Meta cobra cada envío: los límites están en
 * auth.ts. En local, sin plantilla, el código sale en la consola del servidor.
 */
export async function sendWhatsAppCode(phone: string, code: string): Promise<void> {
  if (!WHATSAPP_OTP_TEMPLATE || !WHATSAPP_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
    if (import.meta.env.DEV) console.info(`[cuentas:dev] Código para ${phone}: ${code}`);
    return;
  }
  const text = [{ type: 'text', text: code }];
  const res = await fetch(`https://graph.facebook.com/v23.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: { authorization: `Bearer ${WHATSAPP_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: phone.replace(/\D/g, ''),
      type: 'template',
      template: {
        name: WHATSAPP_OTP_TEMPLATE,
        language: { code: WHATSAPP_OTP_LANG },
        components: [
          { type: 'body', parameters: text },
          { type: 'button', sub_type: 'url', index: '0', parameters: text },
        ],
      },
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`whatsapp_otp_${res.status}`);
}
