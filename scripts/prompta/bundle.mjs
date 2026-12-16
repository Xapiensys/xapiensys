import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { transformSync } from 'esbuild';
import { createHash } from 'node:crypto';
const root = process.argv[2];
const read = (name) => readFileSync(join(root, name), 'utf8');
const css = transformSync(
  read('wizard.css') +
    read('wizard-extra.css') +
    'body,button,input,textarea,select{font-family:system-ui,sans-serif}body{line-height:1.5}button{touch-action:manipulation}',
  { loader: 'css', minify: true },
).code;
const script = transformSync(read('app.js'), { minify: true, target: 'es2020' }).code;
const hash = createHash('sha256').update(script).digest('base64');
const result = read('index.html')
  .replace(/ *<link [^>]+>/g, '')
  .replace(
    '<script src="./app.js" defer></script>',
    () =>
      `<meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'"><style>${css}</style>`,
  )
  .replaceAll(
    './wand-orb.svg',
    'data:image/svg+xml;base64,' + Buffer.from(read('wand-orb.svg')).toString('base64'),
  )
  .replace(
    /Tu cuenta<\/strong><span>Este espacio privado[^<]+/,
    'Tu espacio local</strong><span>Tus borradores y favoritos se guardan en este dispositivo. Cada navegador o instalación tiene su propia biblioteca.',
  )
  .replace('</body>', () => '<script>' + script + '</script></body>');
writeFileSync('public/prompta/index.html', result);
