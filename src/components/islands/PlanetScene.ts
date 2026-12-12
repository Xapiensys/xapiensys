/**
 * Planeta del hero: conecta el DOM (tamaño, visibilidad, gestos) con el dibujo WebGL de
 * planetRenderer.ts, que corre en un worker siempre que el navegador lo permita.
 *
 * - Se arrastra con el mouse o el dedo (inercia) y con las flechas del teclado.
 * - El cursor reacciona: el planeta se inclina levemente hacia el puntero.
 * - Posición y tamaño salen de CSS (`--planet-x`, `--planet-y`, `--planet-rw`, `--planet-rh`)
 *   para que el fallback CSS y el WebGL coincidan en cada breakpoint.
 */
import type { PlanetCommand, PlanetStatus } from './planetRenderer';
import type { PlanetWorkerMessage } from './planet.worker';

export interface PlanetLayout {
  /** Centro y radio en px CSS, relativos a la esquina superior izquierda del escenario. */
  cx: number;
  cy: number;
  r: number;
}

/** Lee la geometría del planeta desde las variables CSS del escenario. */
export function readPlanetLayout(stage: HTMLElement): PlanetLayout {
  const css = getComputedStyle(stage);
  const num = (name: string, fallback: number) => {
    const value = Number.parseFloat(css.getPropertyValue(name));
    return Number.isFinite(value) ? value : fallback;
  };
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  return {
    cx: num('--planet-x', 0.8) * w,
    // --planet-yw (fracción del ancho) manda cuando existe: en móvil la altura depende del texto.
    cy: Number.isFinite(num('--planet-yw', Number.NaN))
      ? num('--planet-yw', 0) * w
      : num('--planet-y', 1) * h,
    r: Math.min(num('--planet-rw', 0.52) * w, num('--planet-rh', 0.93) * h),
  };
}

const INTERACTIVE = 'a, button, input, select, textarea, label, [role="button"]';

type Send = (command: PlanetCommand) => void;

/** Dibujo en un worker. Devuelve null, sin tocar el canvas, si el navegador no puede. */
async function startInWorker(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  onStatus: (status: PlanetStatus) => void,
): Promise<Send | null> {
  if (!('transferControlToOffscreen' in canvas) || typeof Worker === 'undefined') return null;
  const worker = new Worker(new URL('./planet.worker.ts', import.meta.url), { type: 'module' });
  signal.addEventListener('abort', () => worker.terminate(), { once: true });
  const supported = await new Promise<boolean>((resolve) => {
    worker.onmessage = ({ data }: MessageEvent<PlanetWorkerMessage>) => {
      if (data === 'ready' || data === 'lost') onStatus(data);
      else resolve(data === 'supported');
    };
    worker.onerror = () => resolve(false);
    signal.addEventListener('abort', () => resolve(false), { once: true });
  });
  if (!supported) {
    worker.terminate();
    return null;
  }
  const offscreen = canvas.transferControlToOffscreen();
  worker.postMessage({ canvas: offscreen }, [offscreen]);
  return (command) => worker.postMessage(command);
}

/** Monta el planeta; hasta que esté listo (o si falla) se ve el disco CSS. */
export async function mountPlanet(
  stage: HTMLElement,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
): Promise<void> {
  const onStatus = (status: PlanetStatus) => {
    if (!signal.aborted) stage.classList.toggle('planet-ready', status === 'ready');
  };
  let send = await startInWorker(canvas, signal, onStatus);
  if (signal.aborted) return;
  if (!send) {
    const { createPlanetRenderer } = await import('./planetRenderer');
    if (signal.aborted) return;
    const local = createPlanetRenderer(canvas, onStatus);
    signal.addEventListener('abort', () => local({ type: 'destroy' }), { once: true });
    send = local;
  }
  connect(stage, canvas, signal, send);
}

/** Traduce tamaño, visibilidad y gestos del escenario a órdenes para el dibujo. */
function connect(
  stage: HTMLElement,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  send: Send,
): void {
  let layout = readPlanetLayout(stage);

  const resize = () => {
    layout = readPlanetLayout(stage);
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    send({
      type: 'size',
      width: Math.max(1, Math.round(stage.clientWidth * dpr)),
      height: Math.max(1, Math.round(stage.clientHeight * dpr)),
      cx: layout.cx * dpr,
      cy: (stage.clientHeight - layout.cy) * dpr,
      r: layout.r * dpr,
    });
  };

  let dragging = false;
  let velocity = 0;
  let lastX = 0;
  let lastY = 0;
  let lastMoveAt = 0;

  const overPlanet = (event: PointerEvent) => {
    const rect = stage.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    return Math.hypot(x - layout.cx, y - layout.cy) <= layout.r * 1.01;
  };

  const onDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if ((event.target as Element | null)?.closest(INTERACTIVE)) return;
    if (!overPlanet(event)) return;
    dragging = true;
    velocity = 0;
    lastX = event.clientX;
    lastY = event.clientY;
    lastMoveAt = performance.now();
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('is-dragging');
    send({ type: 'grab' });
  };
  const onMove = (event: PointerEvent) => {
    if (dragging) {
      const now = performance.now();
      const k = 1.6 / Math.max(240, layout.r);
      const yaw = -(event.clientX - lastX) * k;
      velocity = yaw / (Math.max(1, now - lastMoveAt) / 1000);
      send({ type: 'drag', yaw, pitch: -(event.clientY - lastY) * k * 0.7 });
      lastX = event.clientX;
      lastY = event.clientY;
      lastMoveAt = now;
      return;
    }
    if (event.pointerType !== 'mouse') return;
    stage.classList.toggle(
      'is-over-planet',
      overPlanet(event) && !(event.target as Element | null)?.closest(INTERACTIVE),
    );
    // Parallax sutil: el planeta "mira" hacia el cursor.
    const rect = stage.getBoundingClientRect();
    send({
      type: 'hover',
      yaw: ((event.clientX - rect.left) / rect.width - 0.5) * -0.14,
      pitch: ((event.clientY - rect.top) / rect.height - 0.5) * 0.08,
    });
  };
  const onUp = (event: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    if (performance.now() - lastMoveAt > 80) velocity = 0;
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    stage.classList.remove('is-dragging');
    send({ type: 'release', velocity: Math.max(-3, Math.min(3, velocity)) });
  };
  const onLeaveStage = () => {
    send({ type: 'hover', yaw: 0, pitch: 0 });
    stage.classList.remove('is-over-planet');
  };
  const onKey = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 0.3 : 0.12;
    const turns: Record<string, [yaw: number, pitch: number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step * 0.6],
      ArrowDown: [0, -step * 0.6],
    };
    const turn = turns[event.key];
    if (!turn) return;
    event.preventDefault();
    send({ type: 'turn', yaw: turn[0], pitch: turn[1] });
  };

  stage.addEventListener('pointerdown', onDown, { signal });
  stage.addEventListener('pointermove', onMove, { signal });
  stage.addEventListener('pointerup', onUp, { signal });
  stage.addEventListener('pointercancel', onUp, { signal });
  stage.addEventListener('pointerleave', onLeaveStage, { signal });
  canvas.addEventListener('keydown', onKey, { signal });

  // Los dos observadores avisan una vez al empezar: de ahí sale el primer tamaño.
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  const io = new IntersectionObserver(([entry]) =>
    send({ type: 'visible', value: Boolean(entry?.isIntersecting) }),
  );
  io.observe(stage);
  signal.addEventListener(
    'abort',
    () => {
      resizeObserver.disconnect();
      io.disconnect();
    },
    { once: true },
  );
}
