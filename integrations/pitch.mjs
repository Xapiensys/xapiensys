/**
 * La cinemática tiene su propio runtime de React. Se compila aparte para que el
 * resto del sitio siga cargando solo Preact y no herede sus estilos globales.
 */
import { fileURLToPath } from 'node:url';

export default function pitch() {
  return {
    name: 'xapiensys:pitch',
    hooks: {
      'astro:config:setup': async ({ command }) => {
        if (!['build', 'dev', 'sync'].includes(command)) return;
        const { build } = await import('vite');
        await build({
          configFile: fileURLToPath(new URL('../apps/pitch/vite.config.mjs', import.meta.url)),
        });
      },
    },
  };
}
