/**
 * CONTENIDO · tablero simple de videos (reemplaza la vista principal del estudio V4).
 * Un video pasa por 4 etapas: Idea → Guion → Grabar → Publicado. Sin auditorías obligatorias:
 * se avanza cuando el vendedor quiere. Se comparte entre el cliente (isla) y el servidor.
 */
import { z } from 'zod';

export const stageIds = ['idea', 'guion', 'grabar', 'publicado'] as const;
export type StageId = (typeof stageIds)[number];
export const stageLabels: Record<StageId, string> = {
  idea: 'Idea',
  guion: 'Guion',
  grabar: 'Grabar y editar',
  publicado: 'Publicado',
};
export const stageHints: Record<StageId, string> = {
  idea: 'Temas que podrías grabar',
  guion: 'Escribiendo qué decir',
  grabar: 'Listo para grabar o en edición',
  publicado: 'Ya está en redes',
};

export const platforms = ['TikTok', 'Reels', 'Shorts', 'YouTube', 'Facebook', 'LinkedIn'] as const;
export type Platform = (typeof platforms)[number];

const line = (max: number) => z.string().max(max);

/** Una versión del guion (v1, v2, v3…). El texto de cada versión se conserva tal cual. */
export const draftSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  n: z.int().min(1).max(99),
  text: line(20_000),
  note: line(300),
  createdAt: z.iso.datetime(),
});
export type Draft = z.infer<typeof draftSchema>;
export const MAX_DRAFTS = 20;

export const videoSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  title: line(160),
  stage: z.enum(stageIds),
  hook: line(400),
  script: line(20_000),
  platforms: z.array(z.enum(platforms)).max(platforms.length),
  date: z.union([z.iso.date(), z.literal('')]),
  url: z.union([z.url({ protocol: /^https?$/ }).max(600), z.literal('')]),
  views: z.int().min(0).max(1e9).nullable(),
  leads: z.int().min(0).max(1e6).nullable(),
  notes: line(4000),
  /** Versiones del guion; `script` refleja la definitiva o, si no hay, la más reciente. */
  drafts: z.array(draftSchema).max(MAX_DRAFTS).default([]),
  /** Id de la versión definitiva. Con ella el proyecto queda cerrado (se puede reabrir). */
  finalDraft: z.string().max(40).nullable().default(null),
  updatedAt: z.iso.datetime(),
});
export type Video = z.infer<typeof videoSchema>;

export const boardSchema = z.strictObject({
  version: z.literal(1),
  videos: z.array(videoSchema).max(300),
});
export type Board = z.infer<typeof boardSchema>;

export const newId = () =>
  `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`.slice(0, 40);

export function blankVideo(title: string, stage: StageId = 'idea'): Video {
  return {
    id: newId(),
    title: title.trim().slice(0, 160),
    stage,
    hook: '',
    script: '',
    platforms: [],
    date: '',
    url: '',
    views: null,
    leads: null,
    notes: '',
    drafts: [],
    finalDraft: null,
    updatedAt: new Date().toISOString(),
  };
}

export function newDraft(n: number, text = '', note = ''): Draft {
  return { id: newId(), n, text, note, createdAt: new Date().toISOString() };
}

/** Texto que manda: la versión definitiva o, si no hay, la más reciente. */
export function currentDraft(v: Video): Draft | null {
  return (
    v.drafts.find((d) => d.id === v.finalDraft) ??
    v.drafts.reduce<Draft | null>((a, d) => (!a || d.n > a.n ? d : a), null)
  );
}

/**
 * Datos de antes de las versiones: un guion suelto pasa a ser su v1 y se limpian referencias
 * rotas. Idempotente: se aplica al abrir, en el servidor y en el cliente.
 */
export function normalize(board: Board): Board {
  return {
    ...board,
    videos: board.videos.map((v) => {
      let drafts = v.drafts;
      if (!drafts.length && v.script.trim())
        drafts = [{ ...newDraft(1, v.script), createdAt: v.updatedAt }];
      const finalDraft = drafts.some((d) => d.id === v.finalDraft) ? v.finalDraft : null;
      return drafts === v.drafts && finalDraft === v.finalDraft ? v : { ...v, drafts, finalDraft };
    }),
  };
}

/**
 * Convierte el banco del estudio V4 (Codex) a videos simples, sin perder lo escrito:
 * título, gancho, guion por escenas, títulos alternativos y fecha objetivo.
 */
export function fromEngine(doc: unknown): Board {
  const projects = (doc as { projects?: unknown[] })?.projects;
  if (!Array.isArray(projects)) return { version: 1, videos: [] };
  const clip = (s: unknown, n: number) => (typeof s === 'string' ? s.slice(0, n) : '');
  const videos: Video[] = projects.map((raw, i) => {
    const p = raw as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    const proposals: any[] = Array.isArray(p.proposals) ? p.proposals : []; // eslint-disable-line @typescript-eslint/no-explicit-any
    const chosenId = p.selection?.proposal ?? p.script?.proposal;
    const chosen = proposals.find((x) => x.id === chosenId);
    const scenes: any[] = Array.isArray(p.script?.scenes) ? p.script.scenes : []; // eslint-disable-line @typescript-eslint/no-explicit-any
    const script = scenes
      .map(
        (s, n) => `${n + 1}. ${s.voice ?? ''}${s.visual ? `\n   (En pantalla: ${s.visual})` : ''}`,
      )
      .join('\n\n');
    const published = Array.isArray(p.publications)
      ? p.publications.find((x: { status?: string }) => x.status === 'Publicada')
      : undefined;
    const stage: StageId = published
      ? 'publicado'
      : ['Producción', 'Render', 'Control de calidad', 'Extracción', 'Publicación'].includes(
            p.stage,
          )
        ? 'grabar'
        : scenes.length
          ? 'guion'
          : 'idea';
    const titles: string[] = [
      ...(p.packaging?.titles ?? []),
      ...proposals.map((x) => x.title),
    ].filter((t, k, all) => typeof t === 'string' && all.indexOf(t) === k);
    const title = chosen?.title ?? titles[0] ?? p.idea ?? `Video ${i + 1}`;
    const otherIdeas = proposals
      .filter((x) => x !== chosen)
      .map((x) => `Versión ${x.id}: «${x.title}». Gancho: ${x.hook}`);
    const notes = [
      p.idea && p.idea !== title ? `Idea: ${p.idea}` : '',
      titles.filter((t) => t !== title).length
        ? `Otros títulos:\n- ${titles.filter((t) => t !== title).join('\n- ')}`
        : '',
      otherIdeas.length ? otherIdeas.join('\n') : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    return {
      id:
        clip(
          String(p.id ?? `v${i}`)
            .toLowerCase()
            .replace(/[^a-z0-9-]/g, '-'),
          40,
        ) || newId(),
      title: clip(title, 160),
      stage,
      hook: clip(chosen?.hook ?? p.packaging?.hook ?? '', 400),
      script: clip(script, 20_000),
      platforms: [],
      date: typeof p.target === 'string' ? p.target : '',
      url: clip(published?.url ?? '', 600),
      views: null,
      leads: null,
      notes: clip(notes, 4000),
      drafts: [],
      finalDraft: null,
      updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : new Date().toISOString(),
    };
  });
  return normalize(boardSchema.parse({ version: 1, videos }));
}
