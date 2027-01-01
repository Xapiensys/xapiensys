/**
 * Plantillas de web de las demos (docs/PITCH_PLAN.md §5 y F12). Todas reciben `ThemeProps`: ni
 * FORJA, ni el preparador ni el reproductor saben cuál se usa.
 */
import type { DemoSiteData, TemplateId } from '@/lib/pitch/contract';
import { templateOf } from '@/lib/pitch/demoView';
import Base from './Base.astro';
import Calma from './Calma.astro';
import Fuerza from './Fuerza.astro';
import Mesa from './Mesa.astro';

const templates: Record<TemplateId, typeof Base> = {
  mesa: Mesa,
  calma: Calma,
  fuerza: Fuerza,
  clasica: Base,
};

export const themeFor = (data: DemoSiteData) => templates[templateOf(data)];
