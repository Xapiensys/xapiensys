import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readEpisode, prepareEpisode } from '../src/lib/content/chat.ts';
import { currentDraft, blankVideo, newDraft, boardSchema } from '../src/lib/content/videos.ts';
import { fingerprint, productionRows, studioSchema } from '../src/lib/content/webStudio.ts';

const empty = { version: 1, videos: [] };
const input = {
  titulo: 'Una consulta real',
  fecha: '2026-12-20',
  gancho: '¿Precio?',
  minutos: 7,
  portada: 'Del chat al pedido',
  descripcion: 'Ejemplo ilustrativo',
  capitulos: '00:00 La consulta',
  escenas: Array.from({ length: 60 }, (_, i) => ({
    voz: 'La toma ' + (i + 1) + ' conserva la voz en orden.',
    plano: 'Demostración ' + (i + 1),
    segundos: 7,
    rotulo: 'Paso ' + (i + 1),
    sonido: 'Ambiente',
    corte: 'Directo',
    objetivo: 'Aclarar la duda',
  })),
};
test('episodio de siete minutos en el tablero, la agenda y la secuencia sin aprobación ni publicación', async () => {
  const { board, videoId, draftId, studio } = await prepareEpisode(empty, null, input);
  const [v] = boardSchema.parse(board).videos;
  assert.equal(empty.videos.length, 0);
  assert.equal(v.id, videoId);
  assert.equal(currentDraft(v).id, draftId);
  assert.equal(v.stage, 'guion');
  assert.deepEqual(v.platforms, ['YouTube']);
  assert.equal(v.date, input.fecha);
  assert.equal(v.finalDraft, null);
  assert.equal(v.url, '');
  assert.equal(studio.approved, false);
  assert.equal(studio.step, 2);
  assert.equal(studio.format, '16:9');
  assert.equal(studio.release.cover, input.portada);
  assert.equal(studio.script, v.script);
  assert.equal(studio.fingerprint, await fingerprint(studio, v.script));
  assert.equal(studioSchema.parse(studio).shots.length, 60);
  assert.equal(readEpisode(input).seconds, 420);
  assert.equal(studio.shots[59].visual, 'Demostración 60');
  assert.equal(new Set(studio.shots.map((x) => x.id)).size, 60);
  assert.ok(studio.shots.every((x) => !x.done && !x.pendingClip && !x.mediaApproved));
  assert.equal(productionRows(studio.shots, {}, '')[0].stage, 'Añadir voz');
  assert.equal(
    productionRows(studio.shots, { 'chat-0voice': 'audio/wav', 'chat-0art': 'image/png' }, '')[0]
      .stage,
    'Ver muestra',
  );
  await assert.rejects(prepareEpisode(board, null, input), /ya está guardado/);
  await assert.rejects(prepareEpisode(board, v.id, { ...input }), /ya está guardado/);
});
test('otra versión conserva el original, la fecha y los datos del proyecto', async () => {
  const v = {
    ...blankVideo('Original'),
    drafts: [newDraft(4, 'Versión previa')],
    notes: 'Preservar',
    platforms: ['Reels'],
    date: '2027-01-01',
  };
  const base = { version: 1, videos: [v] };
  const { board } = await prepareEpisode(base, v.id, input);
  const [next] = board.videos;
  assert.equal(next.title, v.title);
  assert.equal(next.notes, v.notes);
  assert.equal(next.date, v.date);
  assert.deepEqual(next.platforms, ['Reels', 'YouTube']);
  assert.equal(currentDraft(next).n, 5);
  assert.deepEqual(next.drafts[0], v.drafts[0]);
  assert.equal(v.drafts.length, 1);
  await assert.rejects(prepareEpisode(base, 'ausente', input), /existe/);
  v.finalDraft = v.drafts[0].id;
  await assert.rejects(prepareEpisode(base, v.id, input), /cerrado/);
  v.finalDraft = null;
  v.stage = 'publicado';
  await assert.rejects(prepareEpisode(base, v.id, input), /publicado/);
});
test('guion simple conserva texto y excluye indicaciones de la voz', () => {
  const { shots } = readEpisode({ titulo: 'Prueba', guion: 'Hola.\n(En pantalla: foto)\nAdiós.' });
  assert.deepEqual(
    shots.map((s) => s.line),
    ['Hola.', 'Adiós.'],
  );
});
test('rechaza datos ambiguos, atributos sensibles y límites excedidos sin truncar escenas', () => {
  for (const extra of [
    { guion: 'Duplicado' },
    { approved: true },
    { apiKey: 'x' },
    { fecha: '2026-02-30' },
    { escenas: [{ voz: 'Hola', plano: 'A', pendingClip: 'abc' }] },
    { escenas: Array(201).fill(input.escenas[0]) },
    { escenas: Array(20).fill({ voz: 'a'.repeat(1001), plano: 'Detalle' }) },
    { escenas: [{ voz: '(En pantalla: hola)', plano: 'Foto' }] },
    { escenas: [{ voz: 'Hola', plano: '', segundos: 0 }] },
  ])
    assert.throws(() => readEpisode({ ...input, ...extra }));
});
