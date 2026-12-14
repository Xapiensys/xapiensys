import assert from 'node:assert/strict';
import { test } from 'node:test';
import { productionJob, productionId } from '../src/lib/content/production.mjs';
import { graphics, parsePlan, scenes } from '../scripts/production/motor.mjs';

const job = { version: 1, video: 'a', draft: 'b', n: 1, title: 'Demo', text: 'Hola', mode: 'duo' };
test('separa versiones, ediciones y pruebas sin incorporar órdenes externas', async () => {
  const id = await productionId(job);
  assert.match(id, /^[a-f0-9]{64}$/);
  assert.equal(id, await productionId({ ...job, command: 'extra' }));
  for (const change of [{ text: 'Otro' }, { draft: 'c' }, { n: 2 }, { mode: 'local' }]) {
    assert.notEqual(id, await productionId({ ...job, ...change }));
  }
  for (const change of [
    { video: '../' },
    { mode: 'otra' },
    { text: ' ' },
    { text: 'a'.repeat(20001) },
  ]) {
    assert.throws(() => productionJob({ ...job, ...change }));
  }
});
test('conserva el orden de un guion largo y omite acotaciones', () => {
  const text = 'La tienda responde a tiempo. '.repeat(650).trim();
  const parts = scenes('[INICIO REEL 1]\n' + text + '\n(En pantalla: detalle)\n[FIN REEL 1]');
  assert.ok(parts.length > 24);
  assert.equal(parts.join(' '), text);
});
test('rechaza planes incompletos y neutraliza etiquetas ASS del guion', () => {
  assert.throws(() => parsePlan('["ruta"]', 2, 'Codex'));
  assert.throws(() => parsePlan('["otro"]', 1, 'Codex'));
  assert.throws(() => parsePlan('[null]', 1, 'Claude'));
  assert.deepEqual(parsePlan('["pulso"]', 1, 'Codex'), ['pulso']);
  const ass = graphics('Hola {\\fs900} mundo', 'Prueba', 'ruta', 0, 1, 5);
  assert.ok(!ass.includes('\\fs900'));
});
