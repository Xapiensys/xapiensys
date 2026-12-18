import { narration } from './narration.ts';
/**
 * Puntaje de un guion de 1 a 100 con una rúbrica fija y visible: gancho, duración, estructura,
 * llamado a la acción, claridad, trato directo y datos concretos. No predice vistas: mide oficio
 * (lo que sí depende de cómo está escrito). Corre en el navegador, al instante y sin costo.
 */

export interface Criterion {
  id: string;
  label: string;
  pts: number;
  max: number;
  /** Qué falta para el puntaje completo; vacío si ya está completo. */
  tip: string;
}
export interface ScriptScore {
  total: number;
  grade: string;
  criteria: Criterion[];
}

const CTA =
  /(?<!\p{L})(escr[ií]be(me|nos)?|comenta|s[ií]gue(me|nos)?|gu[aá]rda(lo)?|comparte|link|enlace|whatsapp|agenda|cotiza|visita|entra|descarga|pide|llama|mensaje|dm|suscr[ií]bete|reg[ií]strate|haz clic|toca|pregunta(me|nos)?)(?!\p{L})/iu;
const YOU = /(?<!\p{L})(t[uú]|te|tus?|ti|contigo|usted(es)?|su negocio|tu negocio)(?!\p{L})/giu;
const FILLER =
  /(?<!\p{L})(b[aá]sicamente|o sea|literalmente|realmente|digamos|este\.\.\.|bueno,|en plan|tipo que)(?!\p{L})/giu;
const HOOK_POWER =
  /[¿?!]|\d|(?<!\p{L})(error|secreto|nadie|deja de|no sabes|por qu[eé]|c[oó]mo|antes de|nunca|siempre|esto|mira)(?!\p{L})/iu;

const words = (t: string) => t.match(/[\p{L}\p{N}]+/gu) ?? [];
const sentences = (t: string) =>
  t
    .split(/(?<=[.!?¿…])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => words(s).length > 0);

export const gradeOf = (n: number) =>
  n >= 80 ? 'Listo para grabar' : n >= 60 ? 'Bueno' : n >= 40 ? 'Le falta trabajo' : 'Borrador';

export function scoreScript(
  text: string,
  hook = '',
  horizontal = false,
  minutes?: number,
): ScriptScore {
  const body = narration(text);
  const all = words(body);
  const n = all.length;
  const lines = sentences(body);
  const opening = hook.trim() || lines[0] || '';
  const openWords = words(opening).length;

  // 1. Gancho (20): corto y con tensión (pregunta, número, negación, «tú»).
  let hookPts = 0;
  if (openWords > 0) hookPts += openWords <= 18 ? 12 : openWords <= 28 ? 6 : 2;
  if (opening && HOOK_POWER.test(opening)) hookPts += 8;
  const hookTip =
    openWords === 0
      ? 'Abre con una frase que detenga el scroll.'
      : openWords > 18
        ? 'Acorta la primera frase: 18 palabras o menos.'
        : hookPts < 20
          ? 'Dale tensión al inicio: una pregunta, un número o un «deja de…».'
          : '';

  // 2. Duración (15): 90–220 palabras ≈ 35 s a 1 min 30 s, lo que rinde en video corto.
  const long = horizontal || n > 320;
  const target = minutes ? minutes * 150 : 0;
  const near = target > 0 && Math.abs(n - target) <= target * 0.2;
  const durPts = long
    ? target
      ? near
        ? 15
        : 9
      : n >= 90
        ? 15
        : n > 0
          ? 6
          : 0
    : n < 15
      ? 0
      : n >= 90 && n <= 220
        ? 15
        : n >= 50 && n <= 320
          ? 9
          : 4;
  const durTip = long
    ? target && !near
      ? 'A 150 palabras/min, el objetivo es de unas ' +
        target +
        ' palabras. Ajusta el ritmo o la duración prevista.'
      : ''
    : durPts === 15
      ? ''
      : n < 90
        ? `Desarrolla más: ${n} palabras; lo ideal es 90 a 220.`
        : `Recorta: ${n} palabras; lo ideal es 90 a 220.`;

  // 3. Estructura (15): bloques o escenas separadas (inicio, problema, solución, cierre).
  const blocks = body.split(/\n\s*\n|\n(?=\s*\d+[.)])/).filter((b) => words(b).length > 2).length;
  const structPts = long
    ? Math.min(15, blocks * 3)
    : blocks >= 4
      ? 15
      : blocks === 3
        ? 12
        : blocks === 2
          ? 7
          : n
            ? 3
            : 0;
  const structTip =
    structPts === 15
      ? ''
      : long
        ? 'Separa la apertura, el problema, la prueba, el resultado y el cierre en párrafos.'
        : 'Sepáralo en 4 bloques: gancho, problema, solución, cierre.';

  // 4. Llamado a la acción (15): mejor al final.
  const tail = body.slice(Math.floor(body.length * 0.7));
  const ctaPts = CTA.test(tail) ? 15 : CTA.test(body) ? 8 : 0;
  const ctaTip =
    ctaPts === 15
      ? ''
      : ctaPts
        ? 'Mueve el llamado a la acción al cierre.'
        : 'Termina diciendo qué hacer: escríbeme, comenta, guarda…';

  // 5. Claridad (15): frases cortas y sin muletillas.
  const avg = lines.length ? n / lines.length : 0;
  const fillers = (body.match(FILLER) ?? []).length;
  const clarityPts = !n
    ? 0
    : Math.max(0, (avg <= 16 ? 15 : avg <= 22 ? 11 : avg <= 30 ? 6 : 2) - fillers * 2);
  const clarityTip =
    clarityPts === 15
      ? ''
      : fillers
        ? `Quita muletillas (${fillers}): «básicamente», «o sea», «literalmente»…`
        : `Frases más cortas: van ${Math.round(avg)} palabras de promedio; apunta a 16.`;

  // 6. Trato directo (10): háblale a una persona.
  const you = (body.match(YOU) ?? []).length;
  const youPts = you >= 3 ? 10 : you >= 1 ? 6 : 0;
  const youTip = youPts === 10 ? '' : 'Háblale a una persona: usa «tú», «tu negocio».';

  // 7. Concreto (10): números, montos o ejemplos.
  const concretePts = /\d|S\/|%/.test(body)
    ? 10
    : /(?<!\p{L})(por ejemplo|imagina|como cuando)(?!\p{L})/iu.test(body)
      ? 6
      : 0;
  const concreteTip =
    concretePts === 10 ? '' : 'Aterriza con un dato: un número, un precio, un caso.';

  const criteria: Criterion[] = [
    { id: 'hook', label: 'Gancho', pts: hookPts, max: 20, tip: hookTip },
    {
      id: 'dur',
      label: long ? 'Duración del episodio' : 'Duración',
      pts: durPts,
      max: 15,
      tip: durTip,
    },
    { id: 'struct', label: 'Estructura', pts: structPts, max: 15, tip: structTip },
    { id: 'cta', label: 'Llamado a la acción', pts: ctaPts, max: 15, tip: ctaTip },
    { id: 'clarity', label: 'Claridad', pts: clarityPts, max: 15, tip: clarityTip },
    { id: 'you', label: 'Trato directo', pts: youPts, max: 10, tip: youTip },
    { id: 'concrete', label: 'Concreto', pts: concretePts, max: 10, tip: concreteTip },
  ];
  const sum = criteria.reduce((a, c) => a + c.pts, 0);
  const total = n === 0 ? 0 : Math.max(1, Math.min(100, sum));
  return { total, grade: n === 0 ? 'Vacío' : gradeOf(total), criteria };
}
