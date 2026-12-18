import test from 'node:test';
import assert from 'node:assert/strict';
import { ticket } from '../src/lib/order.ts';
import { clean } from '../apps/pitch/src/data.js';
import { pitchLink } from '../src/lib/equipo/pitchLink.ts';
import { scoreScript } from '../src/lib/content/scriptScore.ts';
import { cues, subtitles, narration } from '../src/lib/content/narration.ts';
import { sequence, initialStudio, studioSchema } from '../src/lib/content/webStudio.ts';

test('La ficha de gastronomía propone el mismo plato que la demo pública', () => {
  const path = pitchLink({ name: 'Pollería Los Olivos', rubro: 'gastronomia' });
  const c = clean(Object.fromEntries(new URL(path, 'https://xapiensys.com').searchParams));
  assert.equal(c.rubro, 'Pollería');
  assert.equal(c.servicio, 'Pollo a la brasa');
  assert.equal(c.precio, '59');
  assert.equal(ticket(+c.precio, 2, 1).total, 'S/ 76');
  assert.equal(ticket(+c.precio, 1, 1).total, 'S/ 70');
  assert.equal(ticket(+c.precio, 2, 0).total, 'S/ 71');
  assert.match(ticket(59.95, 0, 2).message, /Sin bebidas.*67.95/);
  for (const bad of [
    [0, 1, 1],
    [59, -1, 0],
    [59, 1, 3],
    [59, 1.5, 0],
  ])
    assert.throws(() => ticket(...bad));
});
test('Las instrucciones y la numeración de tomas no se locutan. El importe sí.', () => {
  const text = '1. ¿Cuánto pagas?\n(En pantalla: ticket)\n2. [plano: caja] Son S/ 70.';
  assert.deepEqual(
    sequence(text).map((s) => s.line),
    ['¿Cuánto pagas?', 'Son S/ 70.'],
  );
  assert.equal(narration('2026. Lima.\n176. El total.'), '2026. Lima.\n176. El total.');
  assert.throws(() => sequence('(En pantalla: captura)'));
});
test('Un episodio de 9 min tiene su propio objetivo de duración', () => {
  const txt = 'Tu pedido cambia. '.repeat(450);
  const duration = (minutes) =>
    scoreScript(txt, '', true, minutes).criteria.find((c) => c.id === 'dur');
  assert.equal(duration(9).pts, 15);
  assert.match(duration(15).tip, /2250/);
  assert.ok(studioSchema.safeParse({ ...initialStudio(), targetMinutes: 9 }).success);
});
test('El subtítulo final dura hasta el último fotograma y el SRT acumula los tiempos', () => {
  const line = '¿Cobrarías este pedido? Si mandas ese total, cobras de más.';
  const parts = cues(line, 5.25);
  assert.equal(parts.at(-1).end, 5.25);
  assert.equal(parts.map((c) => c.text).join(' '), line);
  const srt = subtitles([
    { line, seconds: 5.25 },
    { line: 'Fin.', seconds: 2 },
  ]);
  assert.match(srt, /00:00:05,250 --> 00:00:07,250\nFin\./);
});
