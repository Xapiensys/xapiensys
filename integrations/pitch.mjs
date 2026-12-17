/**
 * La app pública tiene su propio runtime de React. Se compila aparte para que el
 * resto del sitio siga cargando solo Preact y no herede sus estilos globales.
 */
import { fileURLToPath } from 'node:url';

export default function pitch() {
  return {
    name: 'xapiensys:pitch',
    hooks: {
      'astro:config:setup': async ({ command, updateConfig }) => {
        if (command !== 'build' && command !== 'dev') return;
        if (command === 'dev') {
          // El servidor local no usa la reescritura de vercel.json.
          updateConfig({
            vite: {
              plugins: [
                {
                  name: 'pitch-local',
                  configureServer(server) {
                    server.middlewares.use((request, _response, next) => {
                      request.url = request.url?.replace(
                        /^\/pitch\/?(?=\?|$)/,
                        '/pitch/index.html',
                      );
                      next();
                    });
                  },
                },
              ],
            },
          });
        }
        const { build } = await import('vite');
        await build({
          configFile: fileURLToPath(new URL('../apps/pitch/vite.config.mjs', import.meta.url)),
        });
      },
    },
  };
}
