import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

test('El worker excluye el estudio y la cinemática, pero conserva las demos clásicas', async () => {
  const origin = 'https://example.org';
  const events = {};
  const requests = [];
  runInNewContext(readFileSync(new URL('../public/equipo-sw.js', import.meta.url), 'utf8'), {
    self: { location: { origin }, addEventListener: (name, listener) => (events[name] = listener) },
    URL,
    Request,
    Response,
    caches: { open: async () => ({ put: async () => {} }) },
    fetch: async (url) => {
      requests.push(url);
      return new Response('ok');
    },
  });
  for (const path of [
    '/equipo/contenido',
    '/equipo/contenido?x=1',
    '/api/equipo/contenido',
    '/equipo/pitch/',
    '/equipo/pitch?firma=abc',
  ]) {
    events.fetch({
      request: { method: 'GET', mode: 'navigate', url: origin + path },
      respondWith: () => assert.fail('Ruta privada interceptada'),
    });
  }
  let done;
  events.message({
    data: {
      type: 'precache',
      urls: [
        '/equipo/contenido',
        '/equipo/pitch/../contenido',
        '/equipo/pitch',
        '/equipo/pitch?firma=a',
        '/equipo/pitch/demos',
      ],
    },
    ports: [],
    waitUntil: (p) => {
      done = p;
    },
  });
  await done;
  assert.deepEqual(requests, ['/equipo/pitch/demos']);
});
