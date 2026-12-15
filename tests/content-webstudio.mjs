import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  sequence,
  cutPlan,
  outcomeSchema,
  studioSchema,
  initialStudio,
  fingerprint,
  record,
  direction,
  timecode,
} from '../src/lib/content/webStudio.ts';

test('segmenta sin inventar texto y respeta instrucciones fuera de la locución', () => {
  const input =
    '[musica:ondas] ¿Qué cambia?\n[voz:a] El pedido ahora cuesta 158 soles.\n(En pantalla: prueba)';
  const shots = sequence(input);
  assert.deepEqual(
    shots.map((x) => x.line),
    ['¿Qué cambia?', 'El pedido ahora cuesta 158 soles.'],
  );
  assert.equal(shots[0].source, 'editor');
  assert.ok(shots[1].visual.includes('158'));
  assert.equal(timecode(76), '01:16');
  assert.throws(() => sequence('[plano:video]'));
});
test('el guion largo conserva el orden y cada escena tiene ID independiente', () => {
  const input = 'El siguiente párrafo explica el proceso de compra en detalle. '.repeat(170).trim();
  const shots = sequence(input);
  assert.equal(shots.map((s) => s.line).join(' '), input);
  assert.equal(new Set(shots.map((x) => x.id)).size, shots.length);
  assert.ok(studioSchema.safeParse({ ...initialStudio(), shots }).success);
});
test('el historial y las decisiones son privados y no admiten secretos en el documento', () => {
  let studio = initialStudio();
  for (let i = 0; i < 160; i++) studio = { ...studio, log: record(studio, String(i)) };
  assert.equal(studio.log.length, 120);
  assert.equal(studio.log[0].event, '159');
  assert.equal(studioSchema.safeParse({ ...studio, openai: 'test' }).success, false);
  assert.equal(direction.safeParse({ hooks: ['uno'] }).success, false);
});
test('un cambio de formato, guion o referencias invalida el plan anterior', async () => {
  const s = initialStudio();
  const hash = await fingerprint(s, 'Uno');
  assert.notEqual(hash, await fingerprint(s, 'Dos'));
  assert.notEqual(hash, await fingerprint({ ...s, references: 'nuevas' }, 'Uno'));
  assert.notEqual(hash, await fingerprint({ ...s, format: '16:9' }, 'Uno'));
});
test('cuenta los dos modelos y todos los recursos de un primer corte, sin duplicar lo guardado', () => {
  const shots = sequence(Array(7).fill('Una escena.').join('\n'));
  assert.equal(cutPlan(shots, false, new Set()).total, 17);
  shots.slice(0, 6).forEach((x) => (x.source = 'OpenAI'));
  const pending = cutPlan(shots, true, new Set(['s-0art', 's-1voice']));
  assert.deepEqual([pending.text, pending.voices, pending.images, pending.total], [1, 6, 6, 13]);
  const complete = new Set(shots.flatMap((x) => [x.id + 'art', x.id + 'voice']));
  shots[6].source = 'OpenAI';
  assert.equal(cutPlan(shots, true, complete).total, 0);
});
test('resultados manuales distinguen un dato ausente de un cero real', () => {
  const data = {
    at: new Date().toISOString(),
    platform: 'TikTok',
    heading: '¿Lo harías?',
    hours: 24,
    views: 1000,
    hold: null,
    completion: 0,
    shares: 8,
  };
  assert.deepEqual(outcomeSchema.parse(data), data);
  assert.ok(!outcomeSchema.safeParse({ ...data, views: 0 }).success);
  assert.ok(!outcomeSchema.safeParse({ ...data, hold: 101 }).success);
  assert.ok(studioSchema.safeParse({ ...initialStudio(), outcomes: [data] }).success);
});
