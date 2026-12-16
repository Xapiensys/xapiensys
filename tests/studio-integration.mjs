// Ensayo Linux opcional. Solo binarios simulados de los agentes y FFmpeg local.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, unlink, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { produce } from '../scripts/production/motor.mjs';

test(
  'dos bloques, pausa, caché y reparación sin gasto',
  { skip: process.platform !== 'linux' },
  async () => {
    const dir = await mkdtemp(join(tmpdir(), 'xapiensys-qa-'));
    const original = process.env;
    try {
      for (const role of ['claude', 'codex']) {
        await writeFile(
          join(dir, role),
          `#!${process.execPath}
const assert=require('node:assert/strict');
const fs=require('node:fs');
if(process.argv[2]==='auth') console.log('{"loggedIn":true,"authMethod":"claude.ai"}');
else if(process.argv[2]==='login')console.error('Logged in using ChatGPT');
else {
 const data=JSON.parse(fs.readFileSync(0,'utf8').split('Guion JSON:\\n').at(-1));
 if(data.contexto.desde===9)assert.equal(data.contexto.decisionesCompartidas.length,3);
 console.log(JSON.stringify(data.fragmentos.map((_,i)=>'${role}'==='claude'?{title:'Ejemplo '+i,focus:'Hola',beat:'prueba'}:{layout:'pulso',color:'menta',pace:'normal'})));
}`,
          { mode: 0o700 },
        );
      }
      await writeFile(
        join(dir, 'espeak-ng'),
        '#!/bin/sh\nexec ffmpeg -v error -y -f lavfi -i sine=duration=0.65 voz.wav\n',
        { mode: 0o700 },
      );
      process.env = { PATH: dir + ':/usr/bin:/bin', HOME: dir };
      const job = {
        mode: 'duo',
        title: 'ejemplo',
        text: Array.from({ length: 9 }, (_, i) => 'Hola ' + (i % 8)).join('\n\n'),
      };
      const states = [];
      const update = async (s) => {
        states.push(s);
        if (s.phase === 'En pausa') await unlink(dir + '.pause');
      };
      await assert.rejects(produce({ ...job, maxCalls: 3 }, dir, update), /requiere 4 consultas/);
      await writeFile(dir + '.pause', '');
      const made = await produce({ ...job, maxCalls: 4 }, dir, update);
      assert.ok(states.some((s) => s.phase === 'En pausa'));
      assert.equal(made.calls, 4);
      assert.equal(made.clips, 9);
      assert.ok(made.verified);
      const times = () =>
        Promise.all(
          Array.from({ length: 9 }, (_, i) =>
            stat(join(dir, String(i), 'clip.mp4')).then((x) => x.mtimeMs),
          ),
        );
      const before = await times();
      await writeFile(dir + '/4/clip.mp4', 'broken');
      const recovered = await produce({ ...job, maxCalls: 0 }, dir, update);
      assert.equal(recovered.calls, 0);
      const after = await times();
      assert.deepEqual(
        before.map((t, i) => t === after[i]),
        before.map((_, i) => i !== 4),
      );
      assert.ok(states.some((s) => s.phase === 'Reparando clip dañado'));
      assert.equal(
        JSON.parse(await readFile(dir + '/guion-tecnico.json', 'utf8')).scenes.length,
        9,
      );
    } finally {
      process.env = original;
    }
  },
);
