import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scoreScript } from '../src/lib/content/scriptScore.ts';
import {
  blankVideo,
  boardSchema,
  currentDraft,
  newDraft,
  normalize,
} from '../src/lib/content/videos.ts';

const good = `¿Tu ferretería pierde clientes por no contestar WhatsApp a tiempo?

El 60% de los clientes compra donde le responden primero. Si tardas una hora, ya compró en otro lado.

Con una web simple y un botón de WhatsApp, tu cliente ve precios y te escribe directo. Tú respondes desde el celular, sin apps raras ni pasos extra.

Por ejemplo, una ferretería puede mostrar sus 50 productos más pedidos con precio en S/. Así el cliente decide antes de llamar y tú cierras más rápido.

Escríbeme por WhatsApp y te muestro una demo de tu negocio en 5 minutos.`;

test('Puntaje: un guion trabajado supera a uno flojo y queda en 1–100', () => {
  const a = scoreScript(good);
  const b = scoreScript(
    'Bueno básicamente las webs son importantes porque o sea todos están en internet.',
  );
  assert.ok(a.total >= 80, `bueno: ${a.total}`);
  assert.ok(b.total < 40, `flojo: ${b.total}`);
  assert.equal(scoreScript('').total, 0);
  assert.equal(
    a.criteria.reduce((n, c) => n + c.max, 0),
    100,
  );
  for (const c of b.criteria) if (c.pts < c.max) assert.ok(c.tip, `${c.id} sin consejo`);
});

test('Datos sin versiones: el guion suelto pasa a v1 y vuelve a validar', () => {
  const legacy = { ...blankVideo('Viejo'), script: 'Texto de antes' };
  delete legacy.drafts;
  delete legacy.finalDraft;
  const board = normalize(boardSchema.parse({ version: 1, videos: [legacy] }));
  const v = board.videos[0];
  assert.equal(v.drafts.length, 1);
  assert.equal(v.drafts[0].n, 1);
  assert.equal(v.drafts[0].text, 'Texto de antes');
  assert.deepEqual(normalize(board), board);
  assert.doesNotThrow(() => boardSchema.parse(JSON.parse(JSON.stringify(board))));
});

test('Versión definitiva manda sobre la más reciente', () => {
  const v1 = newDraft(1, 'uno');
  const v2 = newDraft(2, 'dos');
  const v = { ...blankVideo('X'), drafts: [v1, v2], finalDraft: null };
  assert.equal(currentDraft(v).id, v2.id);
  assert.equal(currentDraft({ ...v, finalDraft: v1.id }).id, v1.id);
  const broken = normalize({ version: 1, videos: [{ ...v, finalDraft: 'no-existe' }] });
  assert.equal(broken.videos[0].finalDraft, null);
});
