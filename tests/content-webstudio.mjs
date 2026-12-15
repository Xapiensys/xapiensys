import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  sequence,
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
