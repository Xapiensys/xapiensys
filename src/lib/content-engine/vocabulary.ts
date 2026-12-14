export const stages = [
  'Idea',
  'Investigación',
  'Validación',
  'Arena',
  'Guion oficial',
  'Producción',
  'Render',
  'Control de calidad',
  'Extracción',
  'Publicación',
  'Análisis',
  'Optimización',
] as const;
export const channels = [
  'YouTube',
  'YouTube Shorts',
  'TikTok',
  'Instagram Reels',
  'Facebook Reels',
] as const;
export const windows = ['24 h', '72 h', '7 días', '30 días'] as const;
export const checks = {
  editorial: 'Promesa, gancho, claridad, rigor, ritmo, originalidad, resolución y valor',
  visual: 'Legibilidad, tipografía, encuadres, transiciones y ausencia de cuadros negros',
  sound: 'Audio sin saturación, voz clara y subtítulos sincronizados',
  file: 'Duración, formato, resolución, zonas seguras e integridad del archivo',
  brand: 'Identidad, CTA contextual y relevancia comercial sin intrusiones',
  rights: 'Fuentes, licencias, divulgaciones, permiso de uso, autenticidad y políticas',
};
export const weights = [20, 20, 20, 20, 10, 10] as const;
export const fields = [
  'Paquete',
  'Gancho',
  'Narrativa',
  'Evidencia',
  'Reutilización',
  'Estrategia',
] as const;
export const maxBytes = 1024 * 1024;
