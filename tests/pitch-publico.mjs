import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { pitchLink } from '../src/lib/equipo/pitchLink.ts';
import { clean, fallback, starts, sectors } from '../apps/pitch/src/data.js';

test('El enlace breve solo copia datos comerciales, sin incluir la ficha privada', () => {
  const url = new URL(
    pitchLink({
      id: 12,
      name: 'Motor & Cía.',
      rubro: 'automotriz',
      district: 'Los Olivos',
      website: 'https://www.ejemplo.pe/visita?codigo=privado',
      phone: 'privado',
      notes: 'privado',
      token: 'privado',
    }),
    'https://xapiensys.com',
  );
  assert.equal(url.pathname, '/pitch');
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    negocio: 'Motor & Cía.',
    rubro: 'Taller mecánico',
    distrito: 'Los Olivos',
    dominio: 'ejemplo.pe',
  });
  const config = clean(Object.fromEntries(url.searchParams));
  assert.equal(config.distrito, 'Los Olivos');
  assert.equal(config.modo, '299');
  assert.equal(clean({ ...config, modo: '159' }).modo, '159');
  assert.equal(clean({ ...config, modo: 'otro' }).modo, '299');
});
test('El pitch mantiene cinco escenas y dos fotos locales por rubro', () => {
  assert.deepEqual(starts, [0, 8, 18, 32, 42]);
  for (const rubro of Object.keys(sectors)) {
    const c = clean({ rubro });
    assert.equal(c.rubro, rubro);
    for (const index of [0, 1]) {
      const src = fallback(c, index);
      assert.match(src, /^\/pitch\//);
      assert.ok(
        existsSync(new URL('../apps/pitch/public/' + src.slice('/pitch/'.length), import.meta.url)),
      );
    }
  }
});
