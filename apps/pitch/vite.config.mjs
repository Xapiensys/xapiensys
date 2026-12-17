import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
  root: fileURLToPath(new URL('./', import.meta.url)),
  base: '/pitch/',
  envDir: false,
  plugins: [
    tailwindcss(),
    {
      name: 'pitch-release',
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
    outDir: fileURLToPath(new URL('../../public/pitch/', import.meta.url)),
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
