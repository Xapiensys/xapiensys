import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createFilm } from '../src/components/equipo/piloto/film.mjs';

const script = JSON.parse(
  readFileSync(new URL('../src/components/equipo/piloto/guion.json', import.meta.url)),
);

test('Piloto sin WebGL conserva cantidades, corrección y reto al saltar entre capítulos', () => {
  const texts = [];
  const ctx = {
    beginPath() {},
    fill() {},
    fillRect() {},
    roundRect() {},
    arc() {},
    stroke() {},
    save() {},
    restore() {},
    setTransform() {},
    translate() {},
    rotate() {},
    createRadialGradient: () => ({ addColorStop() {} }),
    fillText: (s) => texts.push(String(s)),
  };
  const film = createFilm({ width: 720, getContext: () => ctx }, script);
  function at(t) {
    texts.length = 0;
    film.frame(t);
    return texts.join(' ');
  }
  assert.match(at(58), /158 − 12 = \?/);
  assert.match(at(30), /Rodillos − 2 × 18 36.*S\/ 176/);
  assert.match(at(31), /Rodillos − 1 × 18 36.*S\/ 176/);
  assert.match(at(48), /Rodillos 1 × 18 18.*S\/ 158/);
  for (const [time, line] of script) assert.ok(at(time).endsWith(line));
  film.dispose();
});
