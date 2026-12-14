import { z } from 'zod';

export const stages = [
  'Idea',
  'Investigación',
  'Validación',
  'Arena',
  'Guion oficial',
  'Producción',
  'Render',
  'Control de calidad',
  'Extracción',
  'Publicación',
  'Análisis',
  'Optimización',
] as const;
export const channels = [
  'YouTube',
  'YouTube Shorts',
  'TikTok',
  'Instagram Reels',
  'Facebook Reels',
] as const;
export const windows = ['24 h', '72 h', '7 días', '30 días'] as const;
export const checks = {
  editorial: 'Promesa, gancho, claridad, rigor, ritmo, originalidad, resolución y valor',
  visual: 'Legibilidad, tipografía, encuadres, transiciones y ausencia de cuadros negros',
  sound: 'Audio sin saturación, voz clara y subtítulos sincronizados',
  file: 'Duración, formato, resolución, zonas seguras e integridad del archivo',
  brand: 'Identidad, CTA contextual y relevancia comercial sin intrusiones',
  rights: 'Fuentes, licencias, divulgaciones, permiso de uso, autenticidad y políticas',
};
export const weights = [20, 20, 20, 20, 10, 10] as const;
export const fields = [
  'Paquete',
  'Gancho',
  'Narrativa',
  'Evidencia',
  'Reutilización',
  'Estrategia',
] as const;
const obj = z.strictObject,
  id = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/);
const text = z.string().trim().min(1).max(4000);
const date = z.iso.date(),
  time = z.iso.datetime();
const qty = z.int().min(0).max(1e10),
  ratio = z.number().min(0).max(100);
const link = z
  .url({ protocol: /^https?$/ })
  .max(1200)
  .refine((x) => !new URL(x).username && !new URL(x).password);
const file = z
  .string()
  .max(200)
  .regex(
    /^(assets|audio|images|video|captures|previews|renders|exports)\/([a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.[a-zA-Z0-9]{2,6}$/,
  );
const variant = z.enum(['A', 'B']);
const proposal = obj({
  id: variant,
  title: text,
  thumbnail: text,
  hook: text,
  structure: text,
  surprise: text,
  demo: text,
  resolution: text,
  cta: text,
  segments: text,
  audit: obj({
    score: z
      .array(z.int().nonnegative())
      .length(6)
      .refine((a) => a.every((n, i) => n <= weights[i]!)),
    strength: text,
    weakness: text,
    risk: text,
    fix: text,
  }),
});
const research = obj({
  topic: text,
  date,
  audience: text,
  evidence: text,
  competition: text,
  originality: text,
  feasibility: text,
  resources: text,
  hours: z.number().positive().max(10000),
  story: text,
  business: text,
  sources: z.array(obj({ id, reference: text, finding: text })).min(1),
  trends: z.array(obj({ id, sourceId: id, signal: text })),
});
const scene = obj({
  id,
  seconds: z.number().positive().max(1800),
  voice: text,
  goal: text,
  visual: text,
  extras: text,
  capture: text,
  camera: text,
  motion: text,
  screen: text,
  subtitles: text,
  music: text,
  sfx: text,
  transition: text,
  state: z.enum(['Pendiente', 'En curso', 'Lista']),
  marker: text.optional(),
});
const asset = obj({
  id,
  sceneId: id.optional(),
  kind: text,
  path: file,
  license: text,
  availability: z.enum(['No disponible', 'Local', 'Sincronizado']),
  artwork: obj({
    purpose: text,
    description: text,
    composition: text,
    format: text,
    resolution: text,
    style: text,
    palette: text,
    light: text,
    exclude: text,
  }).optional(),
});
const publication = obj({
  id,
  clipId: id.optional(),
  platform: z.enum(channels),
  title: text,
  description: text,
  cta: text,
  path: file,
  thumbnail: file.optional(),
  link: link.optional(),
  date: date.optional(),
  url: link.optional(),
  status: z.enum(['Borrador', 'Programada', 'Publicada']),
});
const metric = obj({
  id,
  publicationId: id,
  window: z.enum(windows),
  date,
  views: qty.optional(),
  impressions: qty.optional(),
  ctr: ratio.optional(),
  unique: qty.optional(),
  seconds: z.number().nonnegative().optional(),
  retention: z.number().nonnegative().optional(),
  completion: ratio.optional(),
  subscribers: z.int().optional(),
  followers: z.int().optional(),
  comments: qty.optional(),
  shares: qty.optional(),
  saves: qty.optional(),
  clicks: qty.optional(),
  leads: qty.optional(),
  conversions: qty.optional(),
  notes: text.optional(),
});
const project = obj({
  id,
  createdAt: time,
  updatedAt: time,
  version: z.int().positive(),
  history: z.array(obj({ at: time, action: text })).max(100),
  idea: text,
  line: z.enum(['Alcance', 'Autoridad', 'Conversión']),
  stage: z.enum(stages),
  blocker: z.string().max(500),
  target: date.optional(),
  research: research.optional(),
  packaging: obj({
    titles: z.array(text).min(3),
    thumbnails: z.array(text).min(2),
    promise: text,
    hook: text,
    difference: text,
    click: text,
    stay: text,
    share: text,
  }).optional(),
  proposals: z.array(proposal).max(2),
  selection: obj({ proposal: variant, at: time }).optional(),
  script: obj({
    proposal: variant,
    scenes: z.array(scene).min(1),
    approvedAt: time.optional(),
  }).optional(),
  assets: z.array(asset),
  narrations: z.array(
    obj({ id, sceneId: id, path: file, duration: z.number().positive(), voice: text }),
  ),
  compositions: z.array(
    obj({
      id,
      format: z.enum(['16:9', '9:16']),
      fps: z.int().positive().max(120),
      scenes: z.array(id).min(1),
    }),
  ),
  renders: z.array(
    obj({
      id,
      compositionId: id,
      path: file,
      seconds: z.number().positive(),
      kind: z.enum(['Prueba', 'Máster']),
    }),
  ),
  qa: z.array(z.enum(Object.keys(checks))).refine((a) => new Set(a).size === a.length),
  clips: z.array(
    obj({
      id,
      sceneId: id,
      hook: text,
      context: text,
      development: text,
      reward: text,
      subtitles: text,
      framing: text,
      title: text,
      description: text,
      path: file,
      start: z.number().nonnegative().optional(),
      end: z.number().positive().optional(),
      verified: z.boolean(),
    }).refine((c) => !c.verified || (c.start != null && c.end != null && c.end > c.start)),
  ),
  publications: z.array(publication),
  metrics: z.array(metric),
  experiments: z.array(
    obj({
      id,
      hypothesis: text,
      format: text,
      variable: text,
      result: text.optional(),
      evidence: text.optional(),
      limitations: text.optional(),
      conclusion: text.optional(),
      next: text,
    }),
  ),
  leads: z.array(obj({ id, publicationId: id, alias: text, service: text, state: text })),
  conversions: z.array(obj({ id, leadId: id, date })),
  finances: z.array(
    obj({
      id,
      publicationId: id.optional(),
      conversionId: id.optional(),
      date,
      kind: z.enum(['Ingreso', 'Costo', 'Proyección']),
      source: text,
      cents: qty,
      minutes: qty,
    }),
  ),
  eligibility: z.array(
    obj({
      id,
      platform: z.enum(channels),
      state: text,
      requirements: text,
      verified: date,
      source: link,
      progress: text,
      limits: text,
    }),
  ),
  opportunities: z.array(
    obj({
      id,
      kind: z.enum(['Afiliación', 'Patrocinio', 'Producto propio']),
      company: text,
      product: text,
      proposal: text,
      state: text,
      terms: text,
      disclosure: text,
    }),
  ),
});
export type Project = z.infer<typeof project>;
export type Scene = z.infer<typeof scene>;
export type Proposal = z.infer<typeof proposal>;
const unique = (rows: { id: string }[]) => new Set(rows.map((r) => r.id)).size === rows.length;
export const engine = obj({
  schemaVersion: z.literal(4),
  active: id,
  projects: z.array(project).min(1).max(100),
}).superRefine((d, ctx) => {
  function check(ok: unknown, message: string) {
    if (!ok) ctx.addIssue({ code: 'custom', message });
  }
  check(
    unique(d.projects) && d.projects.some((p) => p.id === d.active),
    'Proyecto duplicado o activo desconocido',
  );
  for (const p of d.projects) {
    const step = stages.indexOf(p.stage),
      scenes = p.script?.scenes ?? [];
    const hasScene = (s: string) => scenes.some((x) => x.id === s);
    const pub = (s: string) => p.publications.find((x) => x.id === s);
    for (const rows of [
      scenes,
      p.proposals,
      p.assets,
      p.narrations,
      p.compositions,
      p.renders,
      p.clips,
      p.publications,
      p.metrics,
      p.experiments,
      p.leads,
      p.conversions,
      p.finances,
      p.eligibility,
      p.opportunities,
      p.research?.sources ?? [],
      p.research?.trends ?? [],
    ])
      check(unique(rows), 'Identificador repetido');
    check(
      !p.research ||
        p.research.trends.every((t) => p.research!.sources.some((s) => s.id === t.sourceId)),
      'Tendencia sin fuente',
    );
    check(step < 2 || p.research, 'Falta investigación');
    check(
      step < 3 ||
        (p.packaging &&
          new Set(p.packaging.titles).size >= 3 &&
          new Set(p.packaging.thumbnails).size >= 2 &&
          p.proposals.length === 2),
      'Faltan títulos, miniaturas o propuestas',
    );
    check(
      [p.selection, p.script].every((x) => !x || p.proposals.some((a) => a.id === x.proposal)),
      'Propuesta desconocida',
    );
    check(
      step >= 4 === Boolean(p.script?.approvedAt) &&
        (!p.script?.approvedAt || p.selection?.proposal === p.script.proposal),
      'Revisa el guion y la propuesta',
    );
    check(
      p.assets.every((a) => (!a.sceneId || hasScene(a.sceneId)) && (!a.artwork || a.sceneId)) &&
        p.narrations.every((a) => hasScene(a.sceneId)) &&
        p.compositions.every((c) => c.scenes.every(hasScene)) &&
        p.renders.every((r) => p.compositions.some((c) => c.id === r.compositionId)) &&
        p.clips.every((c) => hasScene(c.sceneId)),
      'Referencia audiovisual inválida',
    );
    check(step < 7 || p.renders.some((r) => r.kind === 'Máster'), 'Registra un máster');
    check(step < 8 || p.qa.length === Object.keys(checks).length, 'Completa la auditoría');
    for (const a of p.publications) {
      const clip = p.clips.find((c) => c.id === a.clipId);
      check(!a.clipId || clip, 'Clip desconocido');
      check(
        a.status === 'Borrador' ||
          (a.date &&
            step >= 8 &&
            (clip
              ? clip.verified && clip.path === a.path
              : p.renders.some((r) => r.kind === 'Máster' && r.path === a.path))),
        'Verifica archivo, fecha y calidad',
      );
      check(a.status !== 'Publicada' || (a.url && step >= 9), 'Falta URL o etapa de publicación');
    }
    check(
      step < 10 || p.publications.some((a) => a.status === 'Publicada'),
      'Registra una publicación',
    );
    check(
      p.metrics.every((m) => pub(m.publicationId)?.status === 'Publicada') &&
        new Set(p.metrics.map((m) => m.publicationId + m.window)).size === p.metrics.length,
      'Medición duplicada o sin publicación',
    );
    check(
      p.leads.every((l) => pub(l.publicationId)?.status === 'Publicada') &&
        p.conversions.every((c) => p.leads.some((l) => l.id === c.leadId)) &&
        p.finances.every(
          (f) =>
            (!f.publicationId || pub(f.publicationId)) &&
            (!f.conversionId || p.conversions.some((c) => c.id === f.conversionId)),
        ),
      'Atribución desconocida',
    );
  }
});
export type Engine = z.infer<typeof engine>;
export function decode(input: unknown) {
  return engine.parse(input);
}
