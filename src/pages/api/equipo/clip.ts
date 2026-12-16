import type { APIRoute } from 'astro';
import { STUDIO_FAL_KEY } from 'astro:env/server';
import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import { json, fail, readJson } from '@/lib/server/http';
import { rateLimit } from '@/lib/server/rateLimit';
import { jobId } from '@/lib/content/webStudio';

export const prerender = false;
const root = 'https://queue.fal.run/fal-ai/kling-video';
const input = z.object({
  key: z.string().regex(/^[a-zA-Z0-9._:-]{0,500}$/),
  task: z.union([
    z.strictObject({
      approve: z.literal(true),
      prompt: z.string().trim().min(1).max(900),
      format: z.enum(['9:16', '16:9']),
      seconds: z.union([z.literal(5), z.literal(10)]),
    }),
    z.strictObject({ id: jobId }),
  ]),
});
export const POST: APIRoute = async ({ request, cookies }) => {
  if (!isAdmin(cookies)) return fail('Sesión necesaria.', 401);
  if (!sameOrigin(request)) return fail('Origen no permitido.', 403);
  const parsed = input.safeParse(await readJson(request).catch(() => null));
  if (!parsed.success) return fail('Revisa la autorización y el plano.', 422);
  const { task, key } = parsed.data;
  const token = STUDIO_FAL_KEY || key;
  if (!token) return fail('Conecta fal para producir movimiento.', 412);
  const start = 'approve' in task;
  if (!(await rateLimit(start ? 'studio:clip' : 'studio:check', start ? 8 : 40, 60000)))
    return fail('Espera un minuto antes de continuar.', 429);
  const send = (path: string, body?: object) =>
    fetch(root + path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Key ' + token, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : null,
      redirect: 'error',
      signal: AbortSignal.timeout(22000),
    });
  try {
    if (start) {
      const res = await send('/v2.6/pro/text-to-video', {
        prompt: task.prompt,
        duration: String(task.seconds),
        aspect_ratio: task.format,
        generate_audio: false,
        negative_prompt:
          'flicker, morphing, frozen action, logos, text, watermark, unnatural anatomy',
      });
      if (!res.ok)
        return fail('fal rechazó el plano (' + res.status + '). Comprueba tu acceso y saldo.', 502);
      return json({ id: jobId.parse((await res.json()).request_id) });
    }
    const path = '/requests/' + task.id;
    const status = await send(path + '/status');
    if (!status.ok)
      return fail('No se pudo consultar el clip. Revisa tu clave y el historial de fal.', 502);
    const state = (await status.json()).status;
    if (state === 'IN_QUEUE' || state === 'IN_PROGRESS') return json({ state });
    if (state !== 'COMPLETED') return fail('Revisa el estado del encargo en fal.', 502);
    const response = await send(path);
    if (!response.ok)
      return fail('fal no entregó el clip. Revisa el encargo antes de descartarlo.', 502);
    const url = new URL((await response.json()).video.url);
    if (
      url.protocol !== 'https:' ||
      !(url.hostname === 'fal.media' || url.hostname.endsWith('.fal.media'))
    )
      return fail('Origen del clip no reconocido.', 502);
    return json({ state, url: url.href });
  } catch {
    return fail(
      'No se confirmó la respuesta. Comprueba el historial de fal antes de repetir un envío.',
      502,
    );
  }
};
