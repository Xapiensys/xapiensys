import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  productionJob,
  productionId,
  scenes,
  storyboard,
  estimate,
} from '../src/lib/content/production.mjs';
import {
  graphics,
  parsePlan,
  captions,
  subtitleFile,
  reconcile,
  selectVisual,
} from '../scripts/production/motor.mjs';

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
test('conserva el guion y separa recursos, voz y títulos', () => {
  assert.deepEqual(
    storyboard('[plano:pedido] [voz:locucion] Mira.\n\n[titulo:El total] Son 158 soles.'),
    [
      { plano: 'pedido', voz: 'locucion', text: 'Mira.' },
      { titulo: 'El total', text: 'Son 158 soles.' },
    ],
  );
});
test('bloquea rutas, enlaces externos y etiquetas duplicadas', () => {
  for (const input of [
    '[voz:../x] Hola',
    '[plano:https://x] Hola',
    '[voz:a][voz:b] Hola',
    '[plano:demo]',
    '[titulo:] Hola',
  ])
    assert.throws(() => storyboard(input));
});
test('destaca números literales sin introducir importes nuevos', () => {
  const result = graphics('Son 158 soles.', 'El total', 'ruta', 1, 4, 5);
  assert.ok(result.includes('}158\n') && result.includes('}SOLES\n'));
  assert.ok(!result.includes('176'));
});
test('calcula dos bloques y protege el límite sin invalidar el progreso', async () => {
  const input = {
    ...job,
    version: 2,
    text: Array(9).fill('Una escena.').join('\n\n'),
    maxCalls: 4,
  };
  assert.equal(estimate(input.text).blocks, 2);
  assert.equal(await productionId({ ...input, maxCalls: 0 }), await productionId(input));
  for (const maxCalls of [-1, 41, 1.2, undefined])
    assert.throws(() => productionJob({ ...input, maxCalls }));
});
test('valida los roles y corrige cantidades inventadas y planos repetidos', () => {
  const [story] = parsePlan('[{"title":"Paga 900","focus":"total","beat":"prueba"}]', 1, 'Claude');
  const [camera] = parsePlan('[{"layout":"ruta","pace":"rapido","color":"coral"}]', 1, 'Codex');
  const result = reconcile({ text: 'El total es 158.' }, story, camera, { layout: 'ruta' });
  assert.equal(result.focus, 'total');
  assert.equal(result.repairs.length, 2);
  assert.ok(!result.title.includes('900'));
  assert.throws(() => parsePlan('[{"layout":"ruta"}]', 1, 'Codex'));
});
test('Whisper solo puede mover tiempos de frases existentes', () => {
  const text = 'Una historia que merece la pena contar hoy.';
  const { cues, used } = captions(text, 4, [
    { word: 'contar', start: 2.8 },
    { word: 'inventada', start: 3 },
  ]);
  assert.equal(used, 1);
  assert.equal(cues.map((c) => c.text).join(' '), text);
  const srt = subtitleFile([{ start: 2, cues }]);
  assert.ok(srt.includes('00:00:04,800') && !srt.includes('inventada'));
});
test('el material explícito y el ya utilizado tienen prioridad sobre la selección por tema', () => {
  const shot = { text: 'La inteligencia artificial necesita datos para trabajar.' };
  assert.equal(selectVisual(shot, new Set(['red']), new Set()), 'red');
  assert.equal(selectVisual(shot, new Set(['red']), new Set(['red'])), null);
  assert.equal(selectVisual({ ...shot, plano: 'otro' }, new Set(['red']), new Set()), null);
});
