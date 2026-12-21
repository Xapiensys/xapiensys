import { narration } from './narration.ts';
import { z } from 'zod';

export const studioId = z.string().regex(/^[a-z0-9-]{1,40}$/);
const text = (n: number) => z.string().max(n);
export const direction = z.strictObject({
  hooks: z.array(z.string().min(1).max(240)).length(3),
  promise: text(500),
  arc: text(800),
  look: text(500),
  ending: text(500),
});
export const shotDesign = z.strictObject({
  heading: z.string().max(90),
  visual: text(600),
  sound: text(240),
  cut: text(220),
  purpose: text(240),
});
export const performers = ['marin', 'cedar', 'coral', 'onyx', 'sage'] as const;
export const critique = z.strictObject({
  note: z.string().trim().min(1).max(280),
  motion: z.string().trim().min(1).max(900),
  delivery: z.string().trim().min(1).max(240),
});
export const jobId = z.string().regex(/^[a-zA-Z0-9_-]{8,100}$/);
export const shotSchema = shotDesign.extend({
  id: studioId,
  review: critique.optional(),
  framing: z.enum(['fit', 'fill']).optional(),
  showTitle: z.boolean().optional(),
  captions: z.boolean().optional(),
  pendingClip: jobId.optional(),
  performer: z.enum(performers).optional(),
  mediaApproved: z.boolean().optional(),
  line: text(1100),
  seconds: z.number().min(1).max(180),
  source: z.enum(['editor', 'OpenAI']),
  done: z.boolean(),
});
export const outcomeSchema = z.strictObject({
  at: z.iso.datetime(),
  platform: z.enum(['YouTube', 'Shorts', 'TikTok', 'Reels', 'Facebook', 'LinkedIn']),
  heading: text(90),
  hours: z.int().min(1).max(87600),
  views: z.int().min(1).max(100000000000),
  ctr: z.number().min(0).max(100).nullable().optional(),
  avgSeconds: z.number().min(0).nullable().optional(),
  hold30: z.number().min(0).max(100).nullable().optional(),
  revenue: z.number().nonnegative().nullable().optional(),
  hold: z.number().min(0).max(100).nullable(),
  completion: z.number().min(0).max(100).nullable(),
  shares: z.int().min(0).max(100000000000).nullable(),
});
export type Outcome = z.infer<typeof outcomeSchema>;
export const studioSchema = z.strictObject({
  performer: z.enum(performers).optional(),
  tone: text(300).optional(),
  targetMinutes: z.int().min(1).max(60).optional(),
  renderTimes: z.array(z.number().positive()).max(200).optional(),
  release: z
    .strictObject({
      title: text(100),
      description: text(4800),
      cover: text(90),
      chapters: text(3500),
    })
    .optional(),
  remount: z.boolean().optional(),
  audience: text(500),
  references: text(4000),
  style: text(1600),
  format: z.enum(['9:16', '16:9']),
  script: text(20000),
  brief: direction.nullable(),
  fingerprint: text(64),
  approved: z.boolean(),
  shots: z.array(shotSchema).max(200),
  step: z.number().int().min(0).max(4),
  log: z.array(z.strictObject({ at: z.iso.datetime(), event: text(300) })).max(120),
  notes: text(4000),
  delivery: text(500),
  outcomes: z.array(outcomeSchema).max(100).optional(),
  renderedTitle: text(90).optional(),
});
export type Studio = z.infer<typeof studioSchema>;
export type Shot = z.infer<typeof shotSchema>;
export const initialStudio = (): Studio => ({
  audience: '',
  references: '',
  style: '',
  format: '9:16',
  script: '',
  brief: null,
  fingerprint: '',
  approved: false,
  shots: [],
  step: 0,
  log: [],
  notes: '',
  delivery: '',
});
export const blocksOf = 6;
export const timecode = (seconds: number) =>
  [Math.floor(seconds / 60), Math.floor(seconds % 60)]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
export function sequence(script: string, cinema = false): Shot[] {
  const cleaned = narration(script);
  if (!cleaned) throw Error('Falta el texto de la narración.');
  const parts: string[] = [];
  for (const paragraph of cleaned.split(/\n+/)) {
    let line = '';
    for (const word of paragraph.trim().split(/\s+/).filter(Boolean)) {
      if (word.length > 120) throw Error('Pasa los enlaces largos al campo de referencias.');
      if (
        (cinema &&
          (line.split(' ').length >= 22 ||
            (line.split(' ').length >= 12 && /[,;:…!? .]$/.test(line)))) ||
        line.length + word.length > 165 ||
        (line.length > 48 && /[.!?…]$/.test(line))
      ) {
        parts.push(line);
        line = '';
      }
      line = (line + ' ' + word).trim();
    }
    if (line) parts.push(line);
  }
  if (parts.length > 200) throw Error('Agrupa los párrafos en un máximo de 200 escenas.');
  return parts.map((line, i) => {
    const number = line.match(/(?:S\/\s*)?\d+(?:[.,]\d+)?%?/i)?.[0];
    const first = i === 0,
      last = i === parts.length - 1;
    const question = line.includes('?');
    const subject = line.split(' ').slice(0, 6).join(' ').slice(0, 90);
    const cue = number || subject;
    return {
      id: (cinema ? 'c-' : 's-') + i,
      line,
      seconds: Math.max(2, Math.ceil(line.split(' ').length / 2.5)),
      heading:
        line.split(/(?<=[?!…])\s/)[0]!.length <= 65
          ? line.split(/(?<=[?!…])\s/)[0]!
          : number || 'Escena ' + (i + 1),
      purpose: first
        ? 'Abrir con el resultado y dejar pendiente la explicación.'
        : last
          ? 'Resolver la pregunta inicial y pedir una acción concreta.'
          : number
            ? 'Comprobar el dato con una fuente visible.'
            : question
              ? 'Dar tiempo al espectador para anticipar la respuesta.'
              : 'Mostrar la acción que explica esta frase.',
      visual: number
        ? 'Aísla «' + number + '» y muestra de dónde sale en una captura.'
        : first
          ? 'Abre en primer plano con «' + cue + '». Muestra el efecto antes de explicarlo.'
          : last
            ? 'Vuelve al encuadre inicial y revela qué cambió.'
            : 'Muestra «' + cue + '» en contexto. Corta al detalle que lo demuestra.',
      sound: first
        ? 'Voz en seco. Entrada musical después de la primera frase.'
        : question
          ? 'Pausa breve antes de la respuesta.'
          : last
            ? 'Retira la base bajo la última frase.'
            : 'Mantén la voz en primer plano.',
      cut: last
        ? 'Cierre limpio.'
        : number
          ? 'Corta al detalle del dato.'
          : 'Corte al cambio de idea.',
      source: 'editor',
      done: false,
    };
  });
}
export function record(studio: Studio, event: string) {
  return [{ at: new Date().toISOString(), event }, ...studio.log].slice(0, 120);
}
export async function fingerprint(
  input: Pick<Studio, 'style' | 'format' | 'audience' | 'references'>,
  script: string,
) {
  const data = JSON.stringify([
    input.style,
    input.format,
    input.audience,
    input.references,
    script,
  ]);
  return Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data))),
    (v) => v.toString(16).padStart(2, '0'),
  ).join('');
}

// Cuenta peticiones, no precios. Una respuesta incompleta nunca se vuelve a solicitar a escondidas.
export function cutPlan(shots: Shot[], resume: boolean, existing: Set<string>) {
  const jobs: { at: number; kind: 'art' | 'voice' }[] = [];
  let text = resume ? 0 : 1;
  for (let start = 0; start < shots.length; start += blocksOf) {
    if (!resume || shots.slice(start, start + blocksOf).some((x) => x.source !== 'OpenAI')) text++;
  }
  for (const [at, shot] of shots.entries()) {
    for (const kind of ['art', 'voice'] as const)
      if (!existing.has(shot.id + kind)) jobs.push({ at, kind });
  }
  const images = jobs.filter((j) => j.kind === 'art').length;
  return { jobs, text, images, voices: jobs.length - images, total: text + jobs.length };
}

export function productionRows(shots: Shot[], files: Record<string, string>, base: string) {
  return shots.map((shot, i) => {
    const key = base + shot.id;
    const video = !!files[key + 'art']?.startsWith('video/');
    const voice = !!files[key + 'voice'];
    const approved = !!(shot.mediaApproved && video && voice && !shot.pendingClip);
    return {
      i,
      video,
      voice,
      approved,
      stage: shot.pendingClip
        ? 'Recuperar clip'
        : shot.id.startsWith('chat-') && shot.source === 'editor'
          ? !shot.visual.trim()
            ? 'Falta plano'
            : !voice
              ? 'Añadir voz'
              : !files[key + 'art']
                ? 'Añadir imagen o clip'
                : approved
                  ? 'Aprobada'
                  : 'Ver muestra'
          : shot.source !== 'OpenAI'
            ? 'Falta plano'
            : !shot.review
              ? 'Falta revisión'
              : !voice
                ? 'Probar voz'
                : !video
                  ? 'Crear clip'
                  : !approved
                    ? 'Ver muestra'
                    : 'Aprobada',
    };
  });
}
export function reviewCount(parts: Shot[], resume: boolean) {
  let n = resume ? 0 : 1;
  for (let i = 0; i < parts.length; i += blocksOf) {
    const block = parts.slice(i, i + blocksOf);
    if (!resume || block.some((x) => x.source !== 'OpenAI')) n += 2;
    else if (block.some((x) => !x.review)) n++;
  }
  return n;
}
