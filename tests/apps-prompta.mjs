import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { applyVip } from '../src/lib/vipLinks.ts';

const folder = new URL('../public/prompta/', import.meta.url);
const read = (name) => readFileSync(new URL(name, folder));
test('Prompta conserva el mismo asistente local en web, Windows y Android', () => {
  const page = read('index.html');
  const html = page.toString();
  const script = html.match(/<script>([\s\S]+?)<\/script>/)[1];
  const hash = createHash('sha256').update(script).digest('base64');
  assert.ok(html.includes("script-src 'sha256-" + hash + "'"));
  assert.doesNotMatch(html, /(?:src|href)="https?:/);
  const exe = read('Prompta-1.0.0.exe');
  assert.equal(exe.toString('ascii', 0, 2), 'MZ');
  assert.ok(exe.includes(page));
  assert.deepEqual(
    execFileSync('unzip', ['-p', 'Prompta-1.0.0.apk', 'assets/index.html'], { cwd: folder }),
    page,
  );
  for (const line of read('SHA256SUMS').toString().trim().split('\n')) {
    const [checksum, name] = line.split('  ');
    assert.equal(createHash('sha256').update(read(name)).digest('hex'), checksum);
  }
});
test('la sesión anterior mantiene sus enlaces y ofrece renovarlos', () => {
  const notice = { hidden: true };
  const root = { querySelectorAll: (sel) => (sel === '[data-prompta-renew]' ? [notice] : []) };
  applyVip({ prompta: [{ platform: 'web' }] }, root);
  assert.equal(notice.hidden, false);
  applyVip({ prompta: [{ platform: 'web' }, { platform: 'windows' }] }, root);
  assert.equal(notice.hidden, true);
  applyVip(null, root);
  assert.equal(notice.hidden, true);
});
