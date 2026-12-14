import assert from 'node:assert/strict';
import { test } from 'node:test';
import { engine, decode } from '../src/lib/content-engine/content-engine.schema.ts';
import bank from '../src/lib/content-engine/bank.json' with { type: 'json' };
import { checks } from '../src/lib/content-engine/vocabulary.ts';
test('V4 Banco y respaldo sin pérdida', () => {
  const doc = decode(JSON.parse(JSON.stringify(bank)));
  assert.deepEqual(bank, doc);
  assert.equal(doc.projects.length, 3);
  assert.equal(doc.projects[0].script.approvedAt, undefined);
});
for (const [name, change] of Object.entries({
  'versión desconocida': (_, d) => (d.schemaVersion = 5),
  'id duplicado': (_, d) => d.projects.push(d.projects[0]),
  'ruta ascendente': (p) => (p.assets[0].path = 'captures/../private.png'),
  'ruta absoluta': (p) => (p.assets[0].path = 'C:\\temp\\a.png'),
  'campo desconocido': (p) => (p.code = 'x'),
  'URL rota': (p) => (p.publications[0].link = 'bad'),
  'esquema de URL': (p) => (p.publications[0].url = 'javascript:alert(1)'),
  'credencial en enlace': (p) => (p.publications[0].link = 'https://user:pass@demo.invalid/'),
  'título repetido': (p) => (p.packaging.titles[1] = p.packaging.titles[0]),
  'exceso de puntaje': (p) => (p.proposals[0].audit.score[5] = 11),
  'sin aprobación': (p) => (p.stage = 'Guion oficial'),
  'corte sin tiempos': (p) => (p.clips[0].verified = true),
  'publicación sin revisión': (p) => (p.publications[0].status = 'Publicada'),
  'referencia huérfana': (p) => (p.assets[0].sceneId = 'otra'),
  'métrica de borrador': (p) =>
    p.metrics.push({
      id: 'm',
      date: '2026-12-14',
      publicationId: 'post0',
      window: '24 h',
      views: 0,
    }),
})) {
  test('Rechazar ' + name, () => {
    const d = structuredClone(bank);
    change(d.projects[0], d);
    assert.equal(engine.safeParse(d).success, false);
  });
}
test('Ensayo de aprobación, revisión, publicación y medición sin tocar la BD', () => {
  const d = structuredClone(bank),
    p = d.projects[0],
    at = p.updatedAt;
  p.selection = { proposal: 'B', at };
  p.script.approvedAt = at;
  p.stage = 'Guion oficial';
  decode(d);
  p.script.scenes.forEach((s) => (s.state = 'Lista'));
  p.renders = ['Prueba', 'Máster'].map((kind, i) => ({
    id: 'r' + i,
    kind,
    compositionId: 'Pilar',
    seconds: 90,
    path: i ? 'renders/ferreteria.mp4' : 'previews/horizontal.mp4',
  }));
  p.stage = 'Extracción';
  assert.equal(engine.safeParse(d).success, false);
  p.qa = Object.keys(checks);
  Object.assign(p.clips[0], { start: 0, end: 91, verified: true });
  assert.equal(engine.safeParse(d).success, false);
  p.clips[0].end = 32;
  p.stage = 'Análisis';
  Object.assign(p.publications[1], {
    status: 'Publicada',
    url: 'https://example.org/test',
    date: '2026-12-14',
  });
  p.metrics = [{ id: 'm', date: '2026-12-15', publicationId: 'post1', window: '24 h', views: 0 }];
  assert.equal(decode(d).projects[0].metrics[0].views, 0);
  assert.equal(p.metrics[0].ctr, undefined);
  p.metrics.push({ ...p.metrics[0], id: 'x' });
  assert.equal(engine.safeParse(d).success, false);
});
