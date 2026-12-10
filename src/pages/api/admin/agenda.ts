import type { APIRoute } from 'astro';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import { diasDe, esEstado, guardarPick } from '@/lib/server/agenda';
import { loadGuiones } from '@/lib/server/guiones';
import { log } from '@/lib/server/http';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

/**
 * Guarda una decisión de la agenda: { ideaId, dia, estado, hecho }.
 * La idea tiene que existir en la agenda publicada y el día tiene que caer en su semana.
 */
export const POST: APIRoute = async ({ request, cookies }) => {
  if (!isAdmin(cookies)) return json({ ok: false, error: 'Sesión vencida' }, 401);
  if (!sameOrigin(request)) return json({ ok: false, error: 'Origen no permitido' }, 403);
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: 'JSON inválido' }, 400);
  }
  const ideaId = typeof body.ideaId === 'string' ? body.ideaId : '';
  const dia = typeof body.dia === 'string' ? body.dia : '';
  const { estado } = body;
  const hecho = body.hecho === true;
  if (!ideaId || !esEstado(estado)) return json({ ok: false, error: 'Datos incompletos' }, 400);

  const { data } = await loadGuiones();
  const semana = data?.agenda.find((s) => s.ideas.some((i) => i.id === ideaId));
  const idea = semana?.ideas.find((i) => i.id === ideaId);
  if (!semana || !idea) return json({ ok: false, error: 'Esa idea no está en la agenda' }, 404);
  if (!diasDe(semana).includes(dia))
    return json({ ok: false, error: 'Ese día no es de esta semana' }, 400);

  try {
    const ok = await guardarPick({
      ideaId,
      canal: idea.canal,
      dia,
      estado,
      hecho: estado === 'elegido' && hecho,
    });
    if (!ok) return json({ ok: false, error: 'Sin base de datos: no se puede guardar' }, 503);
    return json({ ok: true });
  } catch (error) {
    log('admin.agenda', error);
    return json({ ok: false, error: 'No se pudo guardar' }, 500);
  }
};
