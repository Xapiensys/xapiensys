// tsc no interpreta plantillas .astro importadas desde registry.ts. Astro valida la plantilla.
import type { ThemeProps } from '@/lib/pitch/contract';
declare const Fuerza: (
  props: ThemeProps & { live?: boolean },
) => import('astro/jsx-runtime').JSX.Element;
export default Fuerza;
