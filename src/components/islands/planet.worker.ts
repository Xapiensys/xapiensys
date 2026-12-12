/**
 * Planeta del hero fuera del hilo principal: crear el contexto WebGL, subir la textura y dibujar
 * cada cuadro ocurren aquí, así que no frenan la carga, el scroll ni los toques.
 *
 * Al arrancar comprueba que WebGL y requestAnimationFrame existan en el worker (Safari 16 tiene
 * OffscreenCanvas, pero sin WebGL) y lo avisa; recién entonces PlanetScene cede el canvas, porque
 * esa cesión no se puede deshacer.
 */
import { createPlanetRenderer, type PlanetCommand, type PlanetStatus } from './planetRenderer';

export type PlanetWorkerMessage = PlanetStatus | 'supported' | 'unsupported';

const scope = self as unknown as {
  postMessage(message: PlanetWorkerMessage): void;
  onmessage: ((event: MessageEvent<PlanetCommand | { canvas: OffscreenCanvas }>) => void) | null;
  requestAnimationFrame?: unknown;
};

let send: ((command: PlanetCommand) => void) | null = null;

scope.onmessage = ({ data }) => {
  if ('canvas' in data) send = createPlanetRenderer(data.canvas, (s) => scope.postMessage(s));
  else send?.(data);
};

const supported = (): boolean => {
  try {
    if (typeof scope.requestAnimationFrame !== 'function') return false;
    const gl = new OffscreenCanvas(1, 1).getContext('webgl');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
};
scope.postMessage(supported() ? 'supported' : 'unsupported');
