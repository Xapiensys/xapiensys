/**
 * Decisiones de presentación de una demo (F12): qué plantilla, qué fotos, qué productos y qué
 * color. Puro y sin red: lo usan las plantillas, el pitch, el preparador y la exportación.
 */
import {
  moduleForRubro,
  type DemoItem,
  type DemoPhoto,
  type DemoSiteData,
  type ModuleId,
  type TemplateId,
} from './contract.ts';
import { waDigits } from '../phone.ts';

/** Las demos guardadas antes del preparador no traen plantilla: siguen viéndose igual. */
export const templateOf = (d: DemoSiteData): TemplateId => d.template ?? 'clasica';
export const moduleOf = (d: DemoSiteData): ModuleId => d.module ?? moduleForRubro[d.business.rubro];

/** Productos cargados o, si no hay, los servicios de los textos (sin precio: «Consultar»). */
export const itemsOf = (d: DemoSiteData): DemoItem[] =>
  d.items?.length ? d.items : d.copy.services.map((s) => ({ name: s.title, desc: s.text }));

export const formatPrice = (n: number): string =>
  `S/ ${n.toLocaleString('es-PE', {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

/** Portada y galería: las del negocio, o la de muestra de su rubro. */
export function photosOf(d: DemoSiteData, sample: DemoPhoto) {
  const own = d.photos ?? [];
  return { cover: own[0] ?? sample, gallery: own.slice(1), isSample: !own.length };
}

/** «+51987654321» → «987 654 321». Los de otro país o fijos se muestran como vinieron. */
export const showPhone = (phone: string): string => {
  const m = phone.replace(/[\s-]/g, '').match(/^(?:\+?51)?(9\d{2})(\d{3})(\d{3})$/);
  return m ? `${m[1]} ${m[2]} ${m[3]}` : phone;
};

/** WhatsApp del negocio. Con teléfono fijo se abre WhatsApp y se elige el contacto. */
export const waBase = (phone: string | undefined): string => {
  const digits = phone ? waDigits(phone) : '';
  return /^519\d{8}$/.test(digits) || (digits.length >= 10 && !digits.startsWith('51'))
    ? `https://wa.me/${digits}`
    : 'https://wa.me/';
};

// ---------- Color de la marca ----------
export const rgbOf = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];
const luminance = (hex: string) => {
  const [r, g, b] = rgbOf(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string): number => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/** Texto legible sobre el color elegido (siempre ≥ 4.5:1 con uno de los dos). */
export const onAccent = (hex: string): string =>
  contrast(hex, '#ffffff') >= 4.5 ? '#ffffff' : '#000000';

/** Regla que reemplaza el acento de la paleta. `null` si la demo usa el del rubro. */
export function accentCss(d: DemoSiteData): string | null {
  const a = d.brand.accent?.toLowerCase();
  return a && /^#[0-9a-f]{6}$/.test(a)
    ? `[data-palette][data-accent]{--d-accent:${a};--d-on-accent:${onAccent(a)}}`
    : null;
}

// ---------- Horario ----------
const dayIndex: Record<string, number> = { lun: 1, mar: 2, mie: 3, jue: 4, vie: 5, sab: 6, dom: 0 };
const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u00a0\u202f]/g, ' ');

function hourOf(raw: string): number | null {
  const m = raw.trim().match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(a|p)?/);
  if (!m) return null;
  let h = Number(m[1]);
  if (m[3] === 'p' && h < 12) h += 12;
  if (m[3] === 'a' && h === 12) h = 0;
  h += Number(m[2] ?? 0) / 60;
  return h <= 24 ? h : null;
}

/**
 * «Lun–Vie 8 a. m.–5 p. m.» → apertura y cierre por día (0 = domingo). `null` cuando algo no se
 * entiende: la reserva ofrece entonces mañana / tarde en vez de horas que podrían ser falsas.
 */
export function openHours(hours: string[] | undefined): ([number, number] | null)[] | null {
  if (!hours?.length) return null;
  const week: ([number, number] | null)[] = Array(7).fill(null);
  for (const line of hours) {
    const m = plain(line).match(
      /^([a-z]{3})[a-z]*\.?(?:\s*(?:[–-]|a)\s*([a-z]{3})[a-z]*\.?)?[\s:]+(.+)$/,
    );
    const from = m ? dayIndex[m[1]!] : undefined;
    const to = m?.[2] ? dayIndex[m[2]] : from;
    if (!m || from === undefined || to === undefined) return null;
    let range: [number, number] | null;
    if (/cerrado/.test(m[3]!)) range = null;
    else if (/24 horas/.test(m[3]!)) range = [0, 24];
    else {
      const parts = m[3]!.split(/\s*[–—-]\s*/);
      const open = hourOf(parts[0] ?? '');
      const close = hourOf(parts[parts.length - 1] ?? '');
      if (parts.length < 2 || open === null || close === null) return null;
      range = [open, close <= open ? 24 : close];
    }
    for (let d = from; ; d = (d + 1) % 7) {
      week[d] = range;
      if (d === to) break;
    }
  }
  return week.some(Boolean) ? week : null;
}
