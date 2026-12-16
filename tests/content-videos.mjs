import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  blankVideo,
  boardSchema,
  currentDraft,
  newDraft,
  normalize,
} from '../src/lib/content/videos.ts';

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
