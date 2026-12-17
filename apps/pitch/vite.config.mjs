import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
  root: fileURLToPath(new URL('./', import.meta.url)),
  base: '/pitch-assets/',
  envDir: false,
  plugins: [
    tailwindcss(),
    {
      name: 'pitch-release',
      // Solo los recursos son públicos. Astro entrega el documento tras validar el acceso.
      generateBundle: {
        order: 'post',
        handler(_, bundle) {
          const page = bundle['index.html'];
          if (!page || page.type !== 'asset') throw new Error('Falta la entrada del pitch');
          const dir = new URL('./.generated/', import.meta.url);
          mkdirSync(dir, { recursive: true });
          writeFileSync(new URL('entry.html', dir), page.source);
          delete bundle['index.html'];
        },
      },
      transformIndexHtml() {
        return [
          {
            tag: 'meta',
            attrs: { name: 'xapiensys-pitch-version', content: pkg.version },
            injectTo: 'head',
          },
        ];
      },
    },
  ],
  oxc: { jsx: { runtime: 'automatic', importSource: 'react' } },
  build: {
    outDir: fileURLToPath(new URL('../../public/pitch-assets/', import.meta.url)),
    emptyOutDir: true,
    rolldownOptions: {
      onwarn(warning, warn) {
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE' && warning.message.includes('use client'))
          return;
        warn(warning);
      },
    },
  },
});
