import { z } from 'zod';
import { blankVideo, boardSchema, MAX_DRAFTS, newDraft, type Board } from './videos.ts';
import {
  fingerprint,
  initialStudio,
  sequence,
  studioSchema,
  timecode,
  type Shot,
} from './webStudio.ts';
import { narration } from './narration.ts';

const field = (n: number) => z.string().trim().max(n).default('');
const scene = z.strictObject({
  voz: z.string().trim().min(1).max(1100),
  plano: z.string().trim().min(1).max(600),
  rotulo: field(90),
  sonido: field(240),
  corte: field(220),
  objetivo: field(240),
  segundos: z.number().min(1).max(180).optional(),
});
const packet = z.strictObject({
  titulo: z.string().trim().min(1).max(160),
  gancho: field(400),
  publico: field(500),
  estilo: field(1600),
  referencias: field(4000),
  notas: field(4000),
  minutos: z.int().min(1).max(60).optional(),
  fecha: z.iso.date().optional(),
  portada: field(90),
  descripcion: field(4800),
  capitulos: field(3500),
  guion: z.string().trim().min(1).max(20000).optional(),
  escenas: z.array(scene).min(1).max(200).optional(),
});

export function readEpisode(input: unknown) {
  const parsed = packet.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;
    throw Error(
      'Revisa ' +
        (issue.path.join('.') || 'los campos del episodio') +
        '. Usa el formato de ejemplo.',
    );
  }
  const p = parsed.data;
  if (!!p.guion === !!p.escenas) throw Error('Usa guion o escenas, solo uno de los dos.');
  const script = p.guion ?? p.escenas!.map((s) => s.voz).join('\n');
  if (script.length > 20000) throw Error('La narración supera los 20 000 caracteres.');
  if (p.escenas && narration(script) !== script)
    throw Error(
      'Reserva voz para la narración. Pon las indicaciones en plano y quita los índices.',
    );
  const shots: Shot[] =
    p.escenas?.map((s, i) => ({
      id: 'chat-' + i,
      line: s.voz,
      visual: s.plano,
      heading: s.rotulo,
      showTitle: !!s.rotulo,
      purpose: s.objetivo,
      sound: s.sonido,
      cut: s.corte,
      source: 'editor' as const,
      done: false,
      seconds: s.segundos ?? Math.max(2, Math.ceil(s.voz.split(/\s+/).length / 2.5)),
    })) ?? sequence(script).map((s, i) => ({ ...s, id: 'chat-' + i }));
  const seconds = shots.reduce((t, s) => t + s.seconds, 0);
  if (seconds > 3600) throw Error('Divide el episodio en partes de hasta una hora.');
  return { p, script, shots, seconds };
}

export async function prepareEpisode(board: Board, target: string | null, input: unknown) {
  const { p, script, shots, seconds } = readEpisode(input);
  const previous = board.videos.find((v) => v.id === target);
  if (target !== null && !previous) throw Error('Ya no existe ese proyecto.');
  if (previous && (previous.finalDraft || previous.stage === 'publicado'))
    throw Error('El proyecto está cerrado o publicado. Crea otro proyecto.');
  const video = previous ?? blankVideo(p.titulo, 'guion');
  const n = 1 + Math.max(0, ...video.drafts.map((d) => d.n));
  if (n > 99 || video.drafts.length >= MAX_DRAFTS)
    throw Error('Este proyecto alcanzó su límite de versiones.');
  if (!previous && board.videos.length >= 300) throw Error('El tablero está lleno.');
  const studio = initialStudio();
  let elapsed = 0;
  const chapters = shots
    .map((shot, i) => {
      const label =
        i % 6 === 0 ? timecode(elapsed) + ' ' + (shot.heading || 'Escena ' + (i + 1)) : '';
      elapsed += shot.seconds;
      return label;
    })
    .filter(Boolean)
    .join('\n');
  Object.assign(studio, {
    format: '16:9',
    targetMinutes: p.minutos ?? Math.max(1, Math.round(seconds / 60)),
    audience: p.publico,
    references: p.referencias,
    style: p.estilo,
    notes: p.notas,
    script,
    shots,
    step: 2,
    release: {
      title: p.titulo.slice(0, 100),
      cover: p.portada,
      description: p.descripcion,
      chapters: p.capitulos || chapters,
    },
    log: [
      {
        at: new Date().toISOString(),
        event: 'Desde el chat · ' + shots.length + ' escenas · borrador v' + n,
      },
    ],
  });
  studio.fingerprint = await fingerprint(studio, script);
  // Identidad estable del envío, independiente de la hora y de la revisión del tablero.
  const id = 'chat-' + (await fingerprint(studio, JSON.stringify(p))).slice(0, 32);
  if (board.videos.some((v) => v.drafts.some((d) => d.id === id)))
    throw Error('Este episodio ya está guardado. Abre la versión existente.');
  const draft = { ...newDraft(n, script, 'Desde el chat · YouTube'), id };
  const updated = {
    ...video,
    script,
    drafts: [...video.drafts, draft],
    updatedAt: draft.createdAt,
    stage: video.stage === 'idea' ? 'guion' : video.stage,
    platforms: Array.from(new Set([...video.platforms, 'YouTube'])),
    ...(!previous ? { date: p.fecha ?? '', hook: p.gancho, notes: p.notas } : {}),
  };
  const videos = previous
    ? board.videos.map((v) => (v === previous ? updated : v))
    : [updated, ...board.videos];
  const next = boardSchema.parse({ version: 1, videos });
  const bytes = (data: unknown) => new TextEncoder().encode(JSON.stringify(data)).length;
  if (
    bytes({ board: next, revision: 2147483646 }) > 4000000 ||
    bytes({ studio, revision: 1 }) > 1799000
  )
    throw Error('No queda espacio para guardar este episodio completo.');
  return { board: next, studio: studioSchema.parse(studio), videoId: video.id, draftId: id };
}
