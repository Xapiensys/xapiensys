import type { APIRoute } from 'astro';
import { FAL_KEY } from 'astro:env/server';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import { fail, json, readJson } from '@/lib/server/http';
import { z } from 'zod';

export const prerender = false;
const input = z.object({ url: z.url({ protocol: /^https$/ }).max(4096) });

export const GET: APIRoute = ({ cookies }) =>
  json({ enabled: Boolean(FAL_KEY) && isAdmin(cookies) });

export const POST: APIRoute = async ({ cookies, request }) => {
  if (!isAdmin(cookies)) return fail('unauthorized', 401);
  if (!sameOrigin(request)) return fail('forbidden', 403);
  if (!FAL_KEY) return fail('disabled', 404);
  const data = input.safeParse(await readJson(request, 12288).catch(() => null));
  if (!data.success) return fail('invalid_input', 422);
  try {
    const res = await fetch('https://fal.run/fal-ai/esrgan', {
      method: 'POST',
      signal: AbortSignal.timeout(25000),
      headers: { Authorization: 'Key ' + FAL_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_url: data.data.url,
        scale: 2,
        output_format: 'jpeg',
        model: 'RealESRGAN_x2plus',
      }),
    });
    if (res.status === 429) return fail('rate_limit', 429);
    if (!res.ok) return fail('provider_error', 502);
    const result = input.safeParse((await res.json()).image);
    return result.success ? json(result.data) : fail('invalid_image', 502);
  } catch {
    return fail('unavailable', 503);
  }
};
