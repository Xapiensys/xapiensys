import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initialStudio,
  sequence,
  studioSchema,
  reviewCount,
  productionRows,
} from '../src/lib/content/webStudio.ts';

const review = {
  note: 'Acercamiento motivado',
  motion: 'Follow the hands.',
  delivery: 'En voz baja',
};
test('dirección compartida reanuda solo los bloques que faltan', () => {
  const shots = sequence(Array(7).fill('Una escena.').join('\n'));
  assert.equal(reviewCount(shots, false), 5);
  for (const x of shots.slice(0, 6)) Object.assign(x, { source: 'OpenAI', review });
  assert.equal(reviewCount(shots, true), 2);
  shots[6].source = 'OpenAI';
  assert.equal(reviewCount(shots, true), 1);
  shots[6].review = review;
  assert.equal(reviewCount(shots, true), 0);
  delete shots[3].review;
  assert.equal(reviewCount(shots, true), 1);
});
test('la ficha separa el encargo de fal de los archivos disponibles y no admite claves', () => {
  const project = { ...initialStudio(), shots: sequence('La toma.') };
  const shot = project.shots[0];
  Object.assign(shot, { source: 'OpenAI', review, mediaApproved: true, performer: 'cedar' });
  const files = { 'v:s-0art': 'video/mp4', 'v:s-0voice': 'audio/mpeg' };
  assert.equal(productionRows(project.shots, files, 'v:')[0].approved, true);
  assert.equal(productionRows(project.shots, files, 'otro:')[0].approved, false);
  assert.equal(
    productionRows(project.shots, { ...files, 'v:s-0art': 'image/jpeg' }, 'v:')[0].approved,
    false,
  );
  shot.pendingClip = 'job-12345678';
  assert.ok(studioSchema.safeParse(project).success);
  const [row] = productionRows(project.shots, files, 'v:');
  assert.equal(row.stage, 'Recuperar clip');
  assert.equal(row.approved, false);
  assert.ok(!studioSchema.safeParse({ ...project, fal: 'clave' }).success);
  shot.pendingClip = 'https://example.org';
  assert.ok(!studioSchema.safeParse(project).success);
});
test('la planificación para clips conserva palabras y evita tomas de más de diez segundos', () => {
  const script = Array(90).fill('gira').join(' ');
  const shots = sequence(script, true);
  assert.equal(shots.map((x) => x.line).join(' '), script);
  assert.ok(shots.every((x) => x.seconds <= 10));
  assert.notEqual(shots[0].id, sequence(script)[0].id);
});
