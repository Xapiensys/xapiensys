/**
 * `tsc` (a diferencia de `astro check`) no resuelve imports de `.astro` desde archivos `.ts`.
 * Esta declaración le da un tipo; `astro check` sigue usando el componente real.
 */
declare module '*.astro' {
  import type { AstroComponentFactory } from 'astro/runtime/server/index.js';
  const Component: AstroComponentFactory;
  export default Component;
}

declare module '*?raw' {
  const text: string;
  export default text;
}
