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
  assert.equal(url.pathname, '/equipo/pitch');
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
      assert.match(src, /^\/pitch-assets\//);
      assert.ok(
        existsSync(
          new URL('../apps/pitch/public/' + src.slice('/pitch-assets/'.length), import.meta.url),
        ),
      );
    }
  }
});

import { signPitch, validPitch, publicPitch } from '../src/lib/server/pitchAccess.ts';

test('Solo se admite la presentación original mientras está vigente su firma', () => {
  const key = Buffer.from('clave temporal de prueba');
  const c = clean({
    negocio: 'Café & Pan',
    modo: '159',
    foto1: 'https://example.org/f.webp?a=3&b=5',
  });
  const link = signPitch(c, 1000, key);
  const url = new URL(link, 'https://xapiensys.com');
  assert.equal(url.pathname, '/equipo/pitch');
  const params = url.searchParams;
  assert.ok(validPitch(params, key, 999));
  assert.deepEqual(clean(Object.fromEntries(params)), c);
  assert.ok(!validPitch(params, key, 1000));
  assert.ok(!validPitch(params, Buffer.from('otra'), 900));
  for (const [name, value] of Object.entries({
    negocio: 'Otro',
    modo: '299',
    vence: '2000',
    foto1: '',
    firma: 'abc',
    escena: '5',
  })) {
    const changed = new URLSearchParams(params);
    changed.set(name, value);
    assert.ok(!validPitch(changed, key, 900));
    changed.append(name, params.get(name));
    assert.ok(!validPitch(changed, key, 900));
  }
  assert.ok(!publicPitch.safeParse({ ...c, notas: 'privadas' }).success);
  assert.ok(!publicPitch.safeParse({ ...c, foto2: 'file:///tmp/example' }).success);
});
