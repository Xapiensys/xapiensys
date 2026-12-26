/**
 * Descarga de páginas y fotos públicas que el equipo indica (web del negocio, Google Maps).
 * Solo http(s) hacia direcciones públicas, con tope de tamaño, tiempo y redirecciones: ninguna
 * URL escrita en el panel puede usarse para llegar a una red interna.
 */
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

export class RemoteError extends Error {
  code: 'url' | 'bloqueado' | 'pesado' | 'tipo' | 'sin_respuesta';
  constructor(code: RemoteError['code']) {
    super(code);
    this.code = code;
  }
}

export function isPublicIp(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split('.').map(Number) as [number, number];
    return !(
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 168 || b === 0)) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  // IPv6: solo unicast global (2000::/3), sin túneles que envuelven IPv4.
  return isIP(ip) === 6 && /^[23]/.test(ip) && !/^2002:|^2001:0?:/i.test(ip);
}

async function assertPublic(url: URL) {
  if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.port)
    throw new RemoteError('url');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const ips = isIP(host)
    ? [host]
    : (await lookup(host, { all: true }).catch(() => [])).map((r) => r.address);
  if (!ips.length) throw new RemoteError('sin_respuesta');
  if (!ips.every(isPublicIp)) throw new RemoteError('url');
}

export async function fetchPublic(
  raw: string,
  opts: { maxBytes: number; accept: RegExp; timeoutMs?: number },
): Promise<{ body: Buffer; type: string; url: string }> {
  if (!URL.canParse(raw)) throw new RemoteError('url');
  let url = new URL(raw);
  const signal = AbortSignal.timeout(opts.timeoutMs ?? 9000);
  for (let hop = 0; hop < 5; hop += 1) {
    await assertPublic(url);
    let res: Response;
    try {
      res = await fetch(url, {
        redirect: 'manual',
        signal,
        headers: {
          'user-agent': 'Mozilla/5.0 (compatible; PreparadorWeb/1.0)',
          accept: 'text/html,image/webp,image/*;q=0.9,*/*;q=0.5',
          'accept-language': 'es-PE,es;q=0.9',
        },
      });
    } catch {
      throw new RemoteError('sin_respuesta');
    }
    const next = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && next) {
      await res.body?.cancel();
      url = new URL(next, url);
      continue;
    }
    if (!res.ok || !res.body) throw new RemoteError('bloqueado');
    const type = (res.headers.get('content-type') ?? '').toLowerCase();
    if (!opts.accept.test(type)) throw new RemoteError('tipo');
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
        size += chunk.byteLength;
        if (size > opts.maxBytes) throw new RemoteError('pesado');
        chunks.push(chunk);
      }
    } catch (error) {
      throw error instanceof RemoteError ? error : new RemoteError('sin_respuesta');
    }
    return { body: Buffer.concat(chunks), type, url: url.href };
  }
  throw new RemoteError('bloqueado');
}

/** Tipo y medidas leídos de los bytes: la extensión y el content-type pueden mentir. */
export function imageInfo(b: Buffer): { mime: string; ext: string; w: number; h: number } | null {
  if (b.length < 32) return null;
  const ok = (mime: string, ext: string, w: number, h: number) =>
    w > 0 && h > 0 && w <= 12000 && h <= 12000 ? { mime, ext, w, h } : null;
  if (b.readUInt32BE(0) === 0x89504e47)
    return ok('image/png', 'png', b.readUInt32BE(16), b.readUInt32BE(20));
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const kind = b.toString('latin1', 12, 16);
    if (kind === 'VP8 ')
      return ok('image/webp', 'webp', b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff);
    if (kind === 'VP8L') {
      const n = b.readUInt32LE(21);
      return ok('image/webp', 'webp', (n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1);
    }
    if (kind === 'VP8X')
      return ok('image/webp', 'webp', b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1);
    return null;
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) return null;
      const marker = b[i + 1]!;
      if (marker === 0xff) {
        i += 1;
        continue;
      }
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
        return ok('image/jpeg', 'jpg', b.readUInt16BE(i + 7), b.readUInt16BE(i + 5));
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}
