/**
 * Guiones de video para /admin/guiones. La fuente de verdad vive en el repo `videos-agencia`
 * (`panel/data.json`, generado con `npm run panel`). Se lee en servidor, se valida y se guarda
 * 60 s en memoria: un push a ese repo aparece aquí sin redesplegar el sitio.
 */
import { z } from 'zod';
import { GUIONES_DATA_TOKEN, GUIONES_DATA_URL } from 'astro:env/server';
import { log } from './http';

const DEFAULT_URL =
  'https://raw.githubusercontent.com/jeffersonwin2018-bit/videos-agencia/main/panel/data.json';

const str = z.string().catch('');
const Guion = z.object({
  file: z.string(),
  titulo: z.string(),
  meta: z.record(z.string(), z.string()).catch({}),
  intro: str,
  ganchos: z
    .array(z.object({ var: str, familia: str, voz: str, pantalla: str, cuadro: str }))
    .catch([]),
  beats: z
    .array(
      z.object({
        n: str,
        t: str,
        voz: str,
        pantalla: str,
        visual: str,
        camara: str,
        sfx: str,
        enfasis: str,
      }),
    )
    .catch([]),
  fuentes: z.array(z.object({ dato: str, fuente: str, verificado: str })).catch([]),
  puerta: z.record(z.string(), z.number()).catch({}),
  notasPuerta: z.array(z.string()).catch([]),
  extras: z.array(z.object({ titulo: str, cuerpo: str })).catch([]),
});
const num = z.number().catch(0);
const AgendaIdea = z.object({
  id: z.string(),
  canal: z.string(),
  dia: z.string(),
  estado: z.enum(['candidato', 'elegido', 'descartado']).catch('candidato'),
  titulo: str,
  pilar: str,
  formato: str,
  objetivo: str,
  puerta: num,
  seg: num,
  palabras: num,
  gancho: str,
  texto: str,
  guion: z.array(z.object({ quien: str, texto: str })).catch([]),
  remate: str,
  cta: str,
  envio: str,
  fuente: str,
  verificar: str,
  ficha: str,
  fichaId: str,
});
const AgendaSemana = z.object({
  file: z.string(),
  inicio: z.string(),
  dias: z.number().catch(7),
  meta: z.object({ min: z.number(), max: z.number() }).catch({ min: 3, max: 5 }),
  ideas: z.array(AgendaIdea).catch([]),
});
const Data = z.object({
  generado: z.string(),
  guiones: z.array(Guion),
  agenda: z.array(AgendaSemana).catch([]),
  ganchosBanco: z.array(z.object({ familia: str, plantilla: str, ejemplo: str })).catch([]),
  puertaCriterios: z.array(z.object({ id: str, nombre: str, c0: str, c1: str, c2: str })).catch([]),
  docs: z.record(z.string(), z.string()).catch({}),
});

export type GuionesData = z.infer<typeof Data>;
export type Guion = z.infer<typeof Guion>;
export type AgendaIdea = z.infer<typeof AgendaIdea>;
export type AgendaSemana = z.infer<typeof AgendaSemana>;

export const ESTADOS = ['idea', 'aprobado', 'voz', 'produccion', 'publicado', 'medido'] as const;
export const ESTADO_TXT: Record<string, string> = {
  idea: 'Idea',
  aprobado: 'Aprobado',
  voz: 'Voz',
  produccion: 'Producción',
  publicado: 'Publicado',
  medido: 'Medido',
};

export const guionId = (g: Guion) => g.meta['id'] || g.file.replace(/\.md$/, '');
export const puntaje = (g: Guion) => Object.values(g.puerta).reduce((a, b) => a + (b || 0), 0);
export const pasaPuerta = (g: Guion) =>
  puntaje(g) >= 15 && ['G1', 'G2', 'G5'].every((k) => (g.puerta[k] ?? 0) > 0);

let cache: { at: number; data: GuionesData } | null = null;

export async function loadGuiones(): Promise<{ data: GuionesData | null; error: string | null }> {
  if (cache && Date.now() - cache.at < 60_000) return { data: cache.data, error: null };
  const url = GUIONES_DATA_URL || DEFAULT_URL;
  try {
    const res = await fetch(url, {
      headers: GUIONES_DATA_TOKEN ? { authorization: `Bearer ${GUIONES_DATA_TOKEN}` } : {},
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      return {
        data: cache?.data ?? null,
        error:
          res.status === 404
            ? 'No se encontró panel/data.json en la rama main del repo videos-agencia.'
            : `GitHub respondió ${res.status}.`,
      };
    }
    const parsed = Data.safeParse(await res.json());
    if (!parsed.success)
      return { data: cache?.data ?? null, error: 'El data.json no tiene el formato esperado.' };
    cache = { at: Date.now(), data: parsed.data };
    return { data: parsed.data, error: null };
  } catch (error) {
    log('guiones.load', error);
    return { data: cache?.data ?? null, error: 'No se pudo leer el repo de guiones.' };
  }
}
