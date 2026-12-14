/**
 * Tema por rubro. Hoy todos usan Base; Codex reemplaza cada entrada por su tema dirigido
 * (docs/PITCH_PLAN.md §5) sin tocar FORJA ni el reproductor: todos reciben `ThemeProps`.
 */
import type { RubroId } from '@/lib/pitch/contract';
import Base from './Base.astro';

// Codex: agrega aquí `construccion: Ferreteria`, `automotriz: Taller`, etc.
const themes: Partial<Record<RubroId, typeof Base>> = {};

export const themeFor = (rubro: RubroId) => themes[rubro] ?? Base;
