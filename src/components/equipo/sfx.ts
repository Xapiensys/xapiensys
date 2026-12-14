/**
 * Sonidos del hub y del reproductor, sintetizados con Web Audio (sin archivos), a −18 dB aprox.
 * Apagados por defecto; la preferencia se guarda en este navegador (tecla S).
 */
const KEY = 'xp_eq_sound';
let ctx: AudioContext | null = null;

export const soundOn = (): boolean => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};

export function toggleSound(): boolean {
  const next = !soundOn();
  try {
    localStorage.setItem(KEY, next ? '1' : '0');
  } catch {
    // sin almacenamiento: queda apagado
  }
  if (next) blip('enter');
  return next;
}

type Kind = 'focus' | 'enter' | 'confirm' | 'back';
const notes: Record<Kind, [number, number, number]> = {
  focus: [1320, 0.04, 0.05],
  enter: [660, 0.12, 0.09],
  confirm: [990, 0.16, 0.08],
  back: [440, 0.08, 0.06],
};

export function blip(kind: Kind): void {
  if (!soundOn()) return;
  try {
    ctx ??= new AudioContext();
    const [freq, dur, vol] = notes[kind];
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'focus' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    if (kind === 'enter') osc.frequency.exponentialRampToValueAtTime(freq * 1.5, t + dur);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // el navegador no permite audio: se ignora
  }
}
