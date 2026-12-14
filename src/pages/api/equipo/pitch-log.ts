import type { APIRoute } from 'astro';
import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import { logPitch } from '@/lib/server/equipo';
import { fail, json, log, readJson } from '@/lib/server/http';
import { pitchModes, sceneIds } from '@/lib/pitch/contract';

export const prerender = false;

const schema = z.object({
  demoId: z.number().int().positive(),
  mode: z.enum(pitchModes),
  scenes: z
    .array(z.object({ id: z.enum(sceneIds), ms: z.number().int().min(0).max(3_600_000) }))
    .max(80),
});

/** Registro de una presentación (lo envía el reproductor al cerrar). */
export const POST: APIRoute = async ({ request, cookies }) => {
  if (!isAdmin(cookies)) return fail('unauthorized', 401);
  if (!sameOrigin(request)) return fail('forbidden', 403);
  try {
    const parsed = schema.safeParse(await readJson(request, 8192));
    if (!parsed.success) return fail('invalid_input', 422);
    const visible = parsed.data.scenes.filter((s) => s.ms >= 800);
    if (!visible.length) return json({ ok: true, skipped: true });
    return json({ ok: await logPitch(parsed.data.demoId, parsed.data.mode, visible) });
  } catch (error) {
    log('equipo.pitch', error);
    return fail('server_error', 500);
  }
};
